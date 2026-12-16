"""Offline unit tests only. No Codex process, browser, project build or replay."""

import json
import os
import sys
import tempfile
import time
import tomllib
import unittest
from pathlib import Path
from unittest.mock import patch

import analysis
import bridge
import checks
import core
import runner

OLD = {"src/a.ts": "one\ntwo\n", "package.json": "{}"}
NEW = {"src/a.ts": "one\nthree\n"}


def fake_events(mode, files=NEW):
    response = json.dumps({"files": [dict(path=k, content=v) for k, v in files.items()]})
    items = [] if mode == "M" else [dict(type="mcp_tool_call", server="project", tool="edit")]
    items.append(dict(type="agent_message", text=response if mode == "M" else "done"))
    events = [dict(type="item.completed", item=i) for i in items]
    events.append(dict(type="turn.completed", usage=dict(input_tokens=42, output_tokens=9)))
    return "\n".join(map(json.dumps, events))


class Offline(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)

    def test_pairing(self):
        rows = [
            dict(**c, status="returned", evaluation={"pass": True}, seconds=n)
            for n, c in enumerate(core.plan())
        ]
        rows[0]["status"] = "timeout"
        rows[3]["status"] = "infrastructure"
        result = analysis.summarize(rows, [])
        self.assertEqual(result["groups"]["MV"]["evaluable"], 3)
        self.assertEqual(result["groups"]["IV"]["evaluable"], 2)
        self.assertEqual(result["paired"]["IR-IV"]["seconds"]["values"], [None, 2, -2])
        self.assertEqual(result["paired"]["IR-IV"]["output"]["n"], 0)
        self.assertEqual(result["paired"]["(IR-IV)-(MR-MV)"]["seconds"]["values"], [None, 4, -4])

    def test_model_gate(self):
        import subprocess

        cmd = [sys.executable, "-B", str(core.ROOT / "runner.py"), "collect", "--series", str(self.root)]
        for flags in ([], ["--allow-model-calls"], ["--isolation-reviewed"]):
            proc = subprocess.run(cmd + flags, capture_output=True, text=True)
            self.assertEqual(proc.returncode, 2)
            self.assertIn("requires --allow-model-calls", proc.stderr)

    def test_schedule(self):
        cells = core.plan()
        self.assertEqual(len({c["id"] for c in cells}), 12)
        for block in (1, 2, 3):
            self.assertEqual(
                {c["mode"] + c["arm"] for c in cells if c["block"] == block}, {"MV", "MR", "IV", "IR"}
            )

    def test_prompt_contract(self):
        for arm in core.ARMS:
            m, i = (core.prompt(mode, arm) for mode in "MI")
            self.assertTrue(m.startswith((core.OLD / "D.md").read_text() + "\nSource JSON\n"))
            self.assertEqual(m[m.index("Preserve previous") :], i[i.index("Preserve previous") :])
            self.assertNotIn("No tools", i)
            self.assertIn("dev-check", i)
            self.assertNotIn("package-lock.json", json.loads(i.split("Source JSON\n")[1]))

    def test_validation(self):
        for path in (
            "../bad",
            "src/../file.ts",
            "src/.env",
            "src/a.ts/other.ts",
            "src/A.ts",
            "package.json",
            "src/a.js",
            "src/sub/test.ts",
        ):
            with self.assertRaises(ValueError):
                core.validate(OLD, OLD | {path: "bad"})
        with self.assertRaises(ValueError):
            core.validate(OLD, {})
        with self.assertRaises(ValueError):
            core.overlay([dict(path="index.html", content="a")] * 2)
        with self.assertRaises(ValueError):
            core.validate(OLD, OLD | {"index.html": "https://example.com"})
        (self.root / "link").symlink_to(self.root)
        with self.assertRaises(ValueError):
            core.sources(self.root)

    def test_diff(self):
        self.assertEqual(core.diff(OLD, NEW), {"src/a.ts": dict(added=1, removed=1)})
        self.assertEqual(core.diff({}, {"src/b.ts": "\n\nx"})["src/b.ts"]["added"], 3)

    def test_tokens(self):
        def event(i, n):
            return dict(type="turn.completed", turn_id=i, usage={"output_tokens": n})

        a, b = event("1", 3), event("2", 7)
        self.assertEqual(core.usage([a, b, b])["output_tokens"], 10)
        self.assertIsNone(core.usage([a, b])["input_tokens"])
        self.assertIsNone(core.usage([event(None, 1), event(None, 2)]))
        total = dict(type="thread.token_usage.updated", usage={"output_tokens": 19})
        self.assertEqual(core.usage([a, b, total, total])["output_tokens"], 19)
        self.assertIsNone(core.usage([]))

    def test_bad_output(self):
        with self.assertRaises(ValueError):
            core.parse(fake_events("I"), "M", {})
        with self.assertRaises(ValueError):
            core.parse('{"type":"turn.failed"}', "I", {})
        with self.assertRaises(ValueError):
            core.parse(fake_events("M", {"../../test.ts": "bad"}), "M", {})

    @patch("bridge.inputs", return_value=OLD)
    @patch("bridge.check", return_value=dict(seconds=1, **{"pass": True}))
    def test_bridge(self, check, _):
        app = self.root / "app"
        core.write(app, OLD)
        project = bridge.Project(app, "V", time.monotonic())

        def call(name, **args):
            return project.dispatch(dict(method="tools/call", params=dict(name=name, arguments=args)))

        self.assertTrue(call("read", path="../secret")["isError"])
        self.assertTrue(call("shell")["isError"])
        self.assertTrue(call("edit", path="package.json", old="{}", new="bad")["isError"])
        self.assertFalse(call("edit", path="src/a.ts", old="two", new="three")["isError"])
        self.assertFalse(call("dev-check")["isError"])
        self.assertEqual(check.call_args.args[1], NEW)

    def test_stdio_adapter(self):
        import subprocess

        args = runner.arguments(core.plan()[1], self.root, 0)
        config = next(a for a in args if a.startswith("mcp_servers.project="))
        params = json.JSONDecoder().raw_decode(config.split("args=", 1)[1])[0]
        msg = json.dumps(dict(id=1, jsonrpc="2.0", method="tools/list"))
        proc = subprocess.run(
            [sys.executable, *params], input=msg + "\n", text=True, capture_output=True, check=True
        )
        self.assertEqual(
            [t["name"] for t in json.loads(proc.stdout)["result"]["tools"]], ["read", "edit", "dev-check"]
        )

    def test_project_approvals_only(self):
        args = runner.arguments(core.plan()[1], self.root, 0)
        cfg = tomllib.loads(next(a for a in args if a.startswith("mcp_servers.project=")))["mcp_servers"][
            "project"
        ]
        self.assertEqual(
            cfg["tools"], {k: {"approval_mode": "approve"} for k in ("read", "edit", "dev-check")}
        )
        self.assertEqual(set(cfg["tools"]), set(cfg["enabled_tools"]))
        self.assertIn('approval_policy="never"', args)
        self.assertIn("read-only", args)
        self.assertNotIn("--trust", args)
        self.assertFalse(any("mcp_servers" in a for a in runner.arguments(core.plan()[0], self.root, 0)))

    def test_approval_failure_stops_collection(self):
        for i, (message, reason) in enumerate(
            [
                (
                    "MCP tool call cancelled: interactive approval is unavailable in exec mode",
                    "approval-unavailable",
                ),
                ("MCP tool call requires approval, but approval policy is never", "approval-denied"),
            ]
        ):
            failure = dict(
                type="item.completed",
                item=dict(
                    type="mcp_tool_call",
                    server="project",
                    tool="read",
                    status="failed",
                    error={"message": message + " PRIVATE"},
                    arguments={"path": "PRIVATE"},
                ),
            )
            raw = json.dumps(failure) + "\n" + fake_events("M")
            with patch("runner.run", return_value=(0, raw)):
                r = runner.execute(core.plan()[1], self.root / str(i), OLD, "PRIVATE")
            self.assertEqual((r["status"], r["error"]), ("infrastructure", reason))
            self.assertNotIn("PRIVATE", json.dumps(r))
            self.assertEqual(r["cli"]["calls"][0]["reason"], reason)
            self.assertEqual(r["usage"]["input_tokens"], 42)

    def test_missing_handshake(self):
        with patch("runner.run", return_value=(0, fake_events("I"))):
            r = runner.execute(core.plan()[1], self.root / "case", OLD, "task")
        self.assertEqual(r["error"], "adapter-discovery")

    def test_completion(self):
        report = dict(typecheck=0, build=0)
        for k, n in zip("BCD", (14, 7, 4)):
            report[k] = {"pass": True, "checks": [1] * n}
        self.assertTrue(checks.passed(report))
        report["C"]["checks"].pop()
        self.assertFalse(checks.passed(report))

    @patch("runner.inputs", return_value=OLD)
    @patch("runner.prompt", return_value="synthetic task")
    @patch("runner.run")
    def test_generation(self, run, *_):
        def respond(args, cwd, *rest):
            mode = "M" if "--output-schema" in args else "I"
            if mode == "I":
                core.write(cwd, NEW)
                (cwd.parent / "tools.jsonl").write_text(json.dumps(dict(tool="edit", error=False)))
                (cwd.parent / "adapter.jsonl").write_text(
                    "\n".join(
                        json.dumps(dict(stage=stage))
                        for stage in ("initialize", "tools/list", "tools/call")
                    )
                )
            return 0, fake_events(mode)

        run.side_effect = respond
        for cell in core.plan()[:2]:
            record = runner.generate(cell, self.root / cell["id"])
            self.assertEqual(record["status"], "returned")
            self.assertEqual(record["outputHash"], core.digest(OLD | NEW))
            self.assertNotIn("synthetic task", json.dumps(record))
        run.side_effect = None
        run.return_value = None, ""
        self.assertEqual(runner.generate(core.plan()[0], self.root / "timeout")["status"], "timeout")

    @patch("runner.ready")
    @patch("runner.generate", return_value={"status": "returned"})
    def test_resume(self, generate, _):
        (self.root / core.plan()[0]["id"]).mkdir()
        with self.assertRaises(ValueError):
            runner.collect(self.root, False)
        runner.collect(self.root, True)
        self.assertEqual(generate.call_count, 11)
        self.assertEqual(runner.report(self.root)[0]["status"], "interrupted")

    def test_timeout(self):
        # A local Python dummy only, no project executables.
        code, _ = checks.run(
            [sys.executable, "-c", "import time; time.sleep(10)"], self.root, 0.1, os.environ
        )
        self.assertIsNone(code)

    def test_repair_counts(self):
        events = [
            dict(tool="dev-check", source=s, at=i, end=i + 1, passed=i == 2)
            for i, s in enumerate(("a", "a", "b"))
        ]
        row = runner.summarize_tools(events, "b")
        self.assertEqual((row["repairs"], row["unchanged"], row["firstGreen"]), (1, 1, 3))


if __name__ == "__main__":
    unittest.main()
