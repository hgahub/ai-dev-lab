"""Build disposable copies. Never run tools in the archive or agent directory."""

import json
import os
import re
import shutil
import signal
import subprocess as sp
import tempfile
import time
from pathlib import Path

from core import ARTICLE, ARMS, ROOT, base, require, write


def run(args, cwd, seconds, env, stdin="", tracker=None):
    if seconds <= 0:
        return None, ""
    until = time.monotonic() + seconds
    with sp.Popen(
        args,
        cwd=cwd,
        env=env,
        stdin=sp.PIPE,
        stdout=sp.PIPE,
        stderr=sp.STDOUT,
        start_new_session=True,
        encoding="utf8",
        errors="replace",
    ) as proc:
        try:
            if tracker:
                tracker.write_text(str(proc.pid))
            output, _ = proc.communicate(stdin, timeout=max(0, until - time.monotonic()))
            return proc.returncode, output
        except sp.TimeoutExpired:
            return None, ""
        finally:
            try:
                os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            proc.wait()
            if tracker:
                tracker.unlink(missing_ok=True)


def build_command(work, script):
    # Vite resolves imports during build. Restrict its file and network access too.
    node = Path(shutil.which("node")).resolve()
    npm = Path(shutil.which("npm")).resolve()
    roots = [
        work,
        node.parent.parent,
        npm.parent.parent,
        Path("/bin"),  # npm run invokes /bin/sh
        Path("/usr"),
        Path("/System"),
        Path("/Library/Apple"),
        Path("/private/etc"),
        Path("/dev"),
    ]
    require(all(len(p.parts) >= 2 and p != Path.home() for p in roots), "unsafe runtime root")
    reads = " ".join("(subpath " + json.dumps(str(p)) + ")" for p in roots)
    policy = (
        "(version 1)(allow default)(deny network*)(deny file-read-data)(deny file-write*)"
        # dyld needs the root directory itself, without recursive access.
        '(allow file-read-data (literal "/"))'
        f"(allow file-read-data {reads})(allow file-write* (subpath {json.dumps(str(work))})"
        ' (literal "/dev/null"))'
    )
    return ["/usr/bin/sandbox-exec", "-p", policy, str(node), str(npm), "run", script]


def passed(report):
    return all(report.get(k) == 0 for k in ("typecheck", "build")) and all(
        report.get(k, {}).get("pass") and len(report[k]["checks"]) == count
        for k, count in [("B", 14), ("C", 7), ("D", 4)]
    )


def check(arm, changes, mode, deadline=None, tracker=None):
    start = time.monotonic()
    dev = mode == "dev"
    end = min(start + 60, deadline or float("inf")) if dev else float("inf")
    report = {}
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp).resolve()
        project = work / "project"
        shutil.copytree(base(arm), project)
        write(project, changes)
        deps = ARTICLE / "demos" / ARMS[arm] / "node_modules"
        shutil.copytree(deps, project / "node_modules", symlinks=True)
        env = dict(
            PATH=os.environ["PATH"],
            HOME=str(work),
            TMPDIR=str(work),
            LANG="en_US.UTF-8",
            npm_config_offline="true",
            npm_config_audit="false",
        )
        for script in ("typecheck", "build"):
            code, out = run(
                build_command(work, script),
                project,
                min(60, end - time.monotonic()),
                env,
                tracker=tracker,
            )
            report[script] = code if code is not None else "timeout"
            if code != 0 and dev:
                report["failed"] = script
                report["reason"] = (
                    re.sub(r"/[^\s:]+/", "<path>/", out)[:2000] if code is not None else "timeout"
                )
                break
        if report.get("build") == 0:
            code, out = run(
                ["node", str(ROOT / "browser.mjs"), mode, str(project / "dist")],
                project,
                min(180, end - time.monotonic()),
                env,
                tracker=tracker,
            )
            if code is None and dev:
                report.update(failed="smoke", reason="timeout")
            else:
                require(code == 0, "browser infrastructure failure")
                report.update(json.loads(out.strip().splitlines()[-1]))
                if dev and not report["smoke"]["pass"]:
                    report.update(failed="smoke", reason=report["smoke"]["reason"])
    report["pass"] = "failed" not in report if dev else passed(report)
    report["seconds"] = round(time.monotonic() - start, 3)
    return report
