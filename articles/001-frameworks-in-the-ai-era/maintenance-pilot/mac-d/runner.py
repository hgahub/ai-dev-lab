"""Explicit, non-overwriting phases. No command defaults to running an experiment."""

import argparse
import datetime
import json
import os
import platform
import shutil
import signal
import subprocess as sp
import sys
import tempfile
import time
from pathlib import Path

from core import (
    ARTICLE,
    ARMS,
    LIMIT,
    MODEL,
    OLD,
    ROOT,
    SCHEMA,
    diagnostics,
    Rejection,
    ToolFailure,
    base,
    diff,
    digest,
    inputs,
    load,
    parse,
    plan,
    prompt,
    require,
    save,
    sha,
    sources,
    validate,
    write,
)
from checks import check, run
from analysis import summarize


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def command(*args):
    return sp.check_output(args, cwd=ROOT, text=True, stderr=sp.DEVNULL).strip()


def identity():
    require(sys.platform == "darwin" and platform.machine() == "arm64", "Mac ARM64 required")
    require(not os.getenv("OPENAI_API_KEY") and not os.getenv("CODEX_API_KEY"), "remove API keys")
    auth = sp.run(["codex", "login", "status"], capture_output=True, text=True)
    require(
        auth.returncode == 0 and "using ChatGPT" in auth.stdout + auth.stderr, "ChatGPT login required"
    )
    manifest = load(OLD / "D/manifest.json")
    frozen = load(OLD / "frozen.json")
    require(
        manifest["chosen"] == "pair1"
        and manifest["frozen"]
        == sha((OLD / "frozen.json").read_text())
        == "bfb2961bb424b221dfa0c57b2248cd0503f8b90077ef5e7749f11241fccfa115",
        "frozen manifest",
    )
    require(
        sha((OLD / "D/manifest.json").read_text())
        == "06d007f74b6194a61366de16c94ae12fa48ae4f0db8c8e2204755b6af59da959",
        "D manifest",
    )
    for file, value in frozen.items():
        require(sha((OLD / file).read_text()) == value, "frozen input mismatch " + file)
    actual = {"D/snapshots/" + k: sha(v) for k, v in sources(OLD / "D/snapshots").items()}
    require(actual == manifest["hashes"], "snapshot mismatch")
    locks = {}
    for folder in [ARTICLE / "lab", *(ARTICLE / "demos" / a for a in ARMS.values())]:
        require((folder / "node_modules").is_dir(), "missing dependencies " + folder.name)
        for file in ("package.json", "package-lock.json"):
            value = sha((folder / file).read_text())
            locks[folder.name + "/" + file] = value
            if folder.name != "lab":
                require(
                    value == sha((OLD / "D/snapshots" / folder.name / file).read_text()),
                    "package mismatch",
                )
    return dict(
        host=command("sw_vers"),
        arch=platform.machine(),
        cpu=command("sysctl", "-n", "machdep.cpu.brand_string"),
        memory=command("sysctl", "-n", "hw.memsize"),
        timezone=time.tzname,
        lang=os.getenv("LANG"),
        node=command("node", "--version"),
        npm=command("npm", "--version"),
        python=platform.python_version(),
        codex=command("codex", "--version"),
        chrome=command(
            "/usr/libexec/PlistBuddy",
            "-c",
            "Print :CFBundleShortVersionString",
            "/Applications/Google Chrome.app/Contents/Info.plist",
        ),
        playwright=load(ARTICLE / "lab/node_modules/playwright-core/package.json")["version"],
        git=command("git", "rev-parse", "HEAD"),
        dirty=command("git", "status", "--porcelain"),
        locks=locks,
        model=MODEL,
        effort="medium",
        limit=LIMIT,
        order=plan(),
        prompts={m + a: sha(prompt(m, a)) for m in "MI" for a in ARMS},
        inputs=manifest["hashes"],
        code={p.name: sha(p.read_text()) for p in ROOT.iterdir() if p.suffix in (".py", ".mjs", ".md")},
    )


def preflight(folder):
    folder.mkdir(parents=True, exist_ok=False)
    save(folder / "environment.json", identity())
    for arm, project in ARMS.items():
        for pair in ("before", "pair1", "pair2", "pair3"):
            original = load(OLD / "D/results" / f"{pair}-{project}.json")
            changes = {}
            if pair != "before":
                prefix = f"D/runs/{pair}/{project}/files/"
                changes = sources(OLD / prefix)
                require(
                    {prefix + k: sha(v) for k, v in changes.items()} == original["overlay"],
                    "archive mismatch",
                )
                validate(inputs(arm), inputs(arm) | changes)
            final = check(arm, changes, "final")
            dev = check(arm, changes, "dev")
            save(folder / f"{pair}-{arm}.json", dict(final=final, dev=dev))
            if pair == "before":
                require(
                    final["typecheck"] == final["build"] == 0
                    and final["B"]["pass"]
                    and final["C"]["pass"]
                    and len(final["B"]["checks"]) == 14
                    and len(final["C"]["checks"]) == 7
                    and not final["D"]["pass"]
                    and final["D"]["reason"] == "missing selection"
                    and dev.get("reason") == "missing selection",
                    "negative control",
                )
            else:
                require(final["pass"] and dev["pass"], "archive replay")
    require(
        digest(identity()) == digest(load(folder / "environment.json")), "preflight environment changed"
    )
    save(folder / "ready.json", {p.name: sha(p.read_text()) for p in folder.glob("*.json")})


def arguments(cell, temp, start):
    args = [
        "codex",
        "-a",
        "never",
        "exec",
        "--ephemeral",
        "--ignore-user-config",
        "--skip-git-repo-check",
        "-m",
        MODEL,
        "-c",
        'model_reasoning_effort="medium"',
        "-s",
        "read-only",
        "--disable",
        "shell_tool",
        "--disable",
        "apps",
        "--disable",
        "plugins",
        "--disable",
        "multi_agent",
        "--json",
    ]
    if cell["mode"] == "M":
        return args + ["--output-schema", str(temp / "schema.json"), "-"]
    # The only MCP server is a local child, with fixed tools and no shell.
    params = ["-E", "-s", "-B", str(ROOT / "bridge.py"), str(temp / "app"), cell["arm"], str(start)]
    config = (
        "mcp_servers.project={command="
        + json.dumps(sys.executable)
        + ",args="
        + json.dumps(params)
        + ',enabled_tools=["read","edit","dev-check"]'
        + ',tools={read={approval_mode="approve"},edit={approval_mode="approve"},dev-check={approval_mode="approve"}}'
        + ",required=true,tool_timeout_sec=65,env={PATH="
        + json.dumps(os.environ["PATH"])
        + "}}"
    )
    return args + ["-c", config, "-c", 'approval_policy="never"', "-c", 'web_search="disabled"', "-"]


def summarize_tools(entries, source):
    checks = [e for e in entries if e["tool"] == "dev-check"]
    return dict(
        events=entries,
        counts={k: sum(e["tool"] == k for e in entries) for k in ("read", "edit", "dev-check")},
        firstCheck=checks[0]["at"] if checks else None,
        firstGreen=next((e["end"] for e in checks if e.get("passed")), None),
        unchecked=not checks or checks[-1].get("source") != source,
        repairs=sum(
            not a.get("passed") and a.get("source") != b.get("source") for a, b in zip(checks, checks[1:])
        ),
        unchanged=sum(a.get("source") == b.get("source") for a, b in zip(checks, checks[1:])),
    )


def generate(cell, dest):
    return execute(cell, dest, inputs(cell["arm"]), prompt(cell["mode"], cell["arm"]))


def execute(cell, dest, old, request):
    dest.mkdir()
    arm, mode = cell["arm"], cell["mode"]
    record = dict(
        **cell, inputHash=digest(old), promptHash=sha(request), usage=None, status="infrastructure"
    )
    save(dest / "started.json", dict(**cell, utc=now()))
    with tempfile.TemporaryDirectory() as name:
        temp = Path(name).resolve()
        app = temp / "app"
        app.mkdir()
        if mode == "M":
            (temp / "schema.json").write_text(json.dumps(SCHEMA))
        else:
            write(app, old)
        env = {
            k: os.environ[k]
            for k in ("HOME", "PATH", "LANG", "TMPDIR", "CODEX_HOME", "USER")
            if k in os.environ
        }
        start = time.monotonic()
        args = arguments(cell, temp, start)
        record.update(start=now(), command=[a.replace(str(temp), "<temp>") for a in args])
        try:
            code, raw = run(args, app, LIMIT, env, request)
        finally:
            child = temp / "child.pid"
            if child.exists() and child.stat().st_size:
                try:
                    os.killpg(int(child.read_text()), signal.SIGKILL)
                except (ProcessLookupError, FileNotFoundError):
                    pass
        record.update(seconds=round(time.monotonic() - start, 3), end=now(), exit=code)
        events = diagnostics(raw, record)
        log = temp / "tools.jsonl"
        entries = [json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []
        if mode == "I":
            record["tools"] = summarize_tools(entries, digest(sources(app)))
            trace = temp / "adapter.jsonl"
            record["adapter"] = (
                [json.loads(line) for line in trace.read_text().splitlines()] if trace.exists() else []
            )
        if code is None and mode == "I":
            record["partialHash"] = digest(sources(app))
        if any(e.get("infra") for e in entries):
            record["error"] = "development-check"
        elif code is None:
            record["status"] = "timeout"
        elif code != 0:
            record["error"] = "cli-error"
        else:
            try:
                files = parse(events, mode, record)
                if mode == "I":
                    stages = [event["stage"] for event in record["adapter"]]
                    if "initialize" not in stages or "tools/list" not in stages:
                        raise ToolFailure("adapter-discovery")
                    if not entries:
                        raise ToolFailure("no-adapter-calls")
                    if stages.count("tools/call") != len(entries):
                        raise ToolFailure("incomplete-adapter-call")
                if mode == "M":
                    record["returnedFiles"] = len(files)
                    new = old | files
                else:
                    new = sources(app)
                changes = validate(old, new)
                write(dest / "files", changes)
                record.update(status="returned", diff=diff(old, changes), outputHash=digest(new))
            except ToolFailure as exc:
                record["error"] = str(exc)
            except RuntimeError:
                record["error"] = "model-mismatch"
            except (ValueError, TypeError, KeyError, IndexError, AttributeError) as exc:
                record["error"] = str(exc) if isinstance(exc, Rejection) else type(exc).__name__
                record["status"] = "invalid-output"
        save(dest / "result.json", record)
    return record


def ready(folder):
    hashes = load(folder / "ready.json")
    require(
        len(hashes) == 9 and all(sha((folder / k).read_text()) == v for k, v in hashes.items()),
        "preflight changed",
    )
    require(digest(identity()) == digest(load(folder / "environment.json")), "environment changed")


def collect(folder, resume):
    for cell in plan():
        dest = folder / cell["id"]
        if dest.exists():
            require(resume, "existing attempt")
            if not (dest / "result.json").exists():
                save(dest / "result.json", dict(**cell, status="interrupted"))
            continue
        ready(folder)
        result = generate(cell, dest)
        require(result["status"] != "infrastructure", "infrastructure failure, paused")


def evaluate(folder):
    ready(folder)
    records = [load(folder / c["id"] / "result.json") for c in plan()]
    for cell, row in zip(plan(), records):
        require(all(row[k] == v for k, v in cell.items()), "wrong cell")
        if row["status"] != "returned":
            continue
        dest = folder / cell["id"]
        arm = cell["arm"]
        old = inputs(arm)
        new = old | sources(dest / "files")
        require(digest(new) == row["outputHash"], "changed result")
        if not (dest / "evaluation.json").exists():
            try:
                evaluation = check(arm, validate(old, new), "final")
            except Exception as exc:
                save(
                    dest / f"evaluation-error-{time.time_ns()}.json",
                    dict(utc=now(), error=type(exc).__name__, outputHash=row["outputHash"]),
                )
                raise
            save(dest / "evaluation.json", evaluation)


def report(folder):
    rows = []
    for cell in plan():
        dest = folder / cell["id"]
        row = dict(**cell, status="not-started")
        if (dest / "result.json").exists():
            row.update(load(dest / "result.json"))
        elif dest.exists():
            row["status"] = "interrupted"
        if (dest / "evaluation.json").exists():
            row["evaluation"] = load(dest / "evaluation.json")
        rows.append(row)
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "action", choices=["plan", "preflight", "collect", "resume", "evaluate", "report"]
    )
    parser.add_argument("--series", type=Path)
    parser.add_argument("--allow-model-calls", action="store_true")
    parser.add_argument("--isolation-reviewed", action="store_true")
    args = parser.parse_args()
    if args.action == "plan":
        print(json.dumps(plan(), indent=2))
        sys.exit()
    if not args.series:
        parser.error("--series required")
    os.umask(0o077)
    path = args.series.resolve()
    require(
        not path.is_relative_to(ARTICLE.parents[1]), "use an output directory outside this repository"
    )
    if args.action != "preflight":
        require(path.is_dir(), "missing series")
    if args.action == "preflight":
        preflight(path)
    elif args.action in ("collect", "resume"):
        if not (args.allow_model_calls and args.isolation_reviewed):
            parser.error("requires --allow-model-calls and --isolation-reviewed")
        import fcntl

        with (path / "series.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            collect(path, args.action == "resume")
    elif args.action == "evaluate":
        evaluate(path)
    else:
        print(json.dumps(summarize(report(path), load(OLD / "table.json")["rows"]), indent=2))
