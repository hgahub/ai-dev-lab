"""Private stdio adapter for one I process. No discovery, shell or arbitrary paths."""

import json
import sys
import time
from pathlib import Path

from checks import check
from core import EDIT, digest, inputs, require, sources, validate, write


def tool(name, description, *keys):
    return dict(
        name=name,
        description=description,
        inputSchema=dict(
            type="object",
            properties={k: {"type": "string"} for k in keys},
            required=list(keys),
            additionalProperties=False,
        ),
    )


TOOLS = [
    tool("read", "Read an application file by relative path.", "path"),
    tool(
        "edit", "Replace exactly one literal match; empty old creates a new file.", "path", "old", "new"
    ),
    tool("dev-check", "Check current edits with typecheck, build and a short browser smoke test."),
]


class Project:
    def __init__(self, directory, arm, start):
        self.directory = directory
        self.arm = arm
        self.start = start
        self.original = inputs(arm)

    def trace(self, stage, **fields):
        with (self.directory.parent / "adapter.jsonl").open("a", encoding="utf8") as log:
            print(
                json.dumps(dict(stage=stage, at=round(time.monotonic() - self.start, 3), **fields)),
                file=log,
            )

    def call(self, name, args, entry):
        current = sources(self.directory)
        changes = validate(self.original, current)
        path = args.get("path")
        if name == "read":
            require(path in current, "unknown path")
            return current[path]
        if name == "edit":
            require(EDIT.fullmatch(path), "invalid path")
            old, new = args["old"], args["new"]
            if path in current:
                require(old and current[path].count(old) == 1, "expected one match")
                new = current[path].replace(old, new)
            else:
                require(not old, "new file requires empty old")
            validate(self.original, current | {path: new})
            write(self.directory, {path: new})
            return "edited"
        require(name == "dev-check" and not args, "unknown operation")
        entry["source"] = digest(current)
        result = check(self.arm, changes, "dev", self.start + 300, self.directory.parent / "child.pid")
        entry.update(seconds=result["seconds"], passed=result["pass"], failed=result.get("failed"))
        return "passed" if result["pass"] else result["failed"] + " " + result["reason"][:2000]

    def dispatch(self, msg):
        method = msg["method"]
        params = msg.get("params", {})
        if method == "initialize":
            self.trace("initialize")
            return dict(
                protocolVersion=params["protocolVersion"],
                capabilities={"tools": {}},
                serverInfo={"name": "project", "version": "1.0"},
            )
        if method == "ping":
            return {}
        if method == "tools/list":
            self.trace("tools/list", count=len(TOOLS))
            return dict(tools=TOOLS)
        if method != "tools/call":
            raise KeyError(method)
        name = params["name"]
        entry = dict(
            tool=name if name in [t["name"] for t in TOOLS] else "invalid",
            at=round(time.monotonic() - self.start, 3),
        )
        self.trace("tools/call", tool=entry["tool"])
        try:
            text = self.call(name, params.get("arguments", {}), entry)
            error = False
        except (ValueError, KeyError, TypeError) as exc:
            error = True
            text = "Operation rejected. Check path and exact match."
            codes = {
                "unknown path": "unknown-path",
                "invalid path": "invalid-path",
                "expected one match": "match-count",
                "new file requires empty old": "new-file",
                "invalid change": "invalid-change",
                "unknown operation": "unknown-operation",
                "browser infrastructure failure": "browser-failure",
            }
            entry["reason"] = codes.get(str(exc), "invalid-arguments")
            if entry["reason"] == "browser-failure":
                entry["infra"] = True
        except Exception as exc:
            entry["reason"] = type(exc).__name__
            error = True
            entry["infra"] = True
            text = "Check infrastructure unavailable."
        entry.update(error=error, end=round(time.monotonic() - self.start, 3))
        with (self.directory.parent / "tools.jsonl").open("a") as log:
            print(json.dumps(entry), file=log)
        return dict(content=[dict(type="text", text=text)], isError=error)


if __name__ == "__main__":
    project = Project(Path(sys.argv[1]), sys.argv[2], float(sys.argv[3]))
    project.trace("started")
    for line in sys.stdin:
        request = json.loads(line)
        if "id" not in request:
            continue
        reply = dict(jsonrpc="2.0", id=request["id"])
        try:
            reply["result"] = project.dispatch(request)
        except KeyError:
            reply["error"] = dict(code=-32601, message="Method not found")
        print(json.dumps(reply), flush=True)
