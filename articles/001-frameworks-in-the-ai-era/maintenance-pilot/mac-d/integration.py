"""One isolated integration check. Never invokes the D prompt or series collection."""

import argparse
import json
import tempfile
from pathlib import Path

from runner import OLD, execute, inputs, require, sources

TASK = """This is an isolated tool integration check. Use only the project MCP tools.
1. Call read on src/probe.ts.
2. Call edit on that file to replace the exact text PROBE_BEFORE with PROBE_AFTER.
3. Call dev-check once and wait for its result. Do not edit anything else.
Report the check status in one sentence."""


def integration():
    # An archived passing fixture exercises the real browser check without generating D.
    fixture = inputs("V") | sources(OLD / "D/runs/pair1/vanilla-typescript/files")
    fixture["src/probe.ts"] = 'export const marker = "PROBE_BEFORE"\n'
    with tempfile.TemporaryDirectory() as name:
        dest = Path(name) / "isolated"
        result = execute(dict(id="integration", mode="I", arm="V"), dest, fixture, TASK)
        print(
            json.dumps(
                {
                    k: result.get(k)
                    for k in ("status", "exit", "error", "cli", "adapter", "tools", "diff")
                },
                indent=2,
            )
        )
        require(result["status"] == "returned", "integration output rejected")
        expected = {"src/probe.ts": fixture["src/probe.ts"].replace("PROBE_BEFORE", "PROBE_AFTER")}
        require(sources(dest / "files") == expected, "unexpected edit")
        calls = result["tools"]["events"]
        require([e["tool"] for e in calls] == ["read", "edit", "dev-check"], "tool order")
        require(
            not any(e["error"] for e in calls)
            and calls[-1]["passed"]
            and not result["tools"]["unchecked"],
            "check failed",
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--allow-model-call", action="store_true", required=True)
    parser.parse_args()
    integration()
