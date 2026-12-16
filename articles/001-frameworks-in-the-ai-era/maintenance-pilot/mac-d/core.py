"""Pure plan, prompt, event and source handling for the Mac D pilot."""

import hashlib
import json
import re
import unicodedata
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OLD = ROOT.parent / "follow-up"
ARTICLE = ROOT.parents[1]
ARMS = {"V": "vanilla-typescript", "R": "react-typescript"}
ORDER = ("MV IR MR IV", "IV MR IR MV", "IR MV IV MR")
MODEL = "gpt-6.3-astra"
LIMIT = 300
EDIT = re.compile(r"index\.html|src/[\w-]+\.(?:ts|tsx|css)")
DENY = re.compile(r"https?://|\beval\(|sendBeacon|WebSocket|XMLHttpRequest")
SCHEMA = dict(
    type="object",
    additionalProperties=False,
    required=["files"],
    properties=dict(
        files=dict(
            type="array",
            items=dict(
                type="object",
                additionalProperties=False,
                required=["path", "content"],
                properties=dict(path=dict(type="string"), content=dict(type="string")),
            ),
        )
    ),
)
COUNTERS = (
    "input_tokens",
    "cached_input_tokens",
    "cache_write_input_tokens",
    "output_tokens",
    "reasoning_output_tokens",
)


class Rejection(ValueError):
    """A fixed diagnostic label, never user or model text."""


def require(ok, message):
    if not ok:
        raise Rejection(message)


def load(path):
    return json.loads(path.read_text(encoding="utf8"))


def save(path, data):
    with path.open("x", encoding="utf8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()


def digest(values):
    return sha(json.dumps(values, sort_keys=True))


def plan():
    return [
        dict(id=f"{b}-{p}-{cell}", block=b, position=p, mode=cell[0], arm=cell[1])
        for b, row in enumerate(ORDER, 1)
        for p, cell in enumerate(row.split(), 1)
    ]


def sources(folder):
    result = {}
    for path in sorted(folder.rglob("*")):
        require(not path.is_symlink(), "symlink")
        if path.is_file():
            require(path.stat().st_nlink == 1, "linked file")
            result[path.relative_to(folder).as_posix()] = path.read_text(encoding="utf8")
    return result


def base(arm):
    return OLD / "D/snapshots" / ARMS[arm]


def inputs(arm):
    return {k: v for k, v in sources(base(arm)).items() if k not in ("README.md", "package-lock.json")}


def prompt(mode, arm):
    task = (OLD / "D.md").read_text(encoding="utf8")
    if mode == "I":
        instructions = next(
            line[2:]
            for line in (ROOT / "protocol.md").read_text().splitlines()
            if line.startswith("> Work in the supplied project.")
        )
        task = (
            task[: task.index("Use only the supplied")]
            + instructions
            + " "
            + task[task.index("Preserve previous") :]
        )
    return task + "\nSource JSON\n" + json.dumps(inputs(arm))


def validate(old, new):
    require(old.keys() <= new.keys(), "deleted file")
    require(len({unicodedata.normalize("NFD", k.casefold()) for k in new}) == len(new), "case collision")
    changed = {}
    for name, value in new.items():
        if old.get(name) == value:
            continue
        require(
            EDIT.fullmatch(name) and isinstance(value, str) and not DENY.search(value),
            "invalid change",
        )
        value.encode("utf8")
        changed[name] = value
    return changed


def overlay(items):
    require(isinstance(items, list), "files must be a list")
    result = {}
    for item in items:
        require(isinstance(item, dict) and set(item) == {"path", "content"}, "file schema")
        name = item["path"]
        require(EDIT.fullmatch(name) and name not in result, "invalid output path")
        result[name] = item["content"]
    return result


def write(folder, files):
    for name, value in files.items():
        target = folder / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(value, encoding="utf8", newline="")


def diff(old, changes):
    stats = {}
    for name, value in changes.items():
        ops = SequenceMatcher(None, old.get(name, "").splitlines(), value.splitlines(), autojunk=False)
        edits = [op for op in ops.get_opcodes() if op[0] != "equal"]
        stats[name] = dict(
            added=sum(d - c for _, a, b, c, d in edits), removed=sum(b - a for _, a, b, c, d in edits)
        )
    return stats


def usage(events):
    # exec emits turn.completed. Never add cumulative and per-turn records together.
    turns = {}
    total = None
    for e in events:
        if e.get("type") == "thread.token_usage.updated":
            total = e.get("usage")
        elif e.get("type") == "turn.completed":
            key = e.get("turn_id") or e.get("turnId")
            if turns and (not key or None in turns):
                return None
            if key in turns and turns[key] != e.get("usage"):
                return None
            turns[key] = e.get("usage")
    rows = [total] if total else list(turns.values())
    if not rows or not all(isinstance(r, dict) for r in rows):
        return None
    return {
        k: sum(r[k] for r in rows) if all(type(r.get(k)) is int and r[k] >= 0 for r in rows) else None
        for k in COUNTERS
    }


class ToolFailure(RuntimeError):
    """CLI or adapter failure that must pause collection."""


def diagnostics(raw, record):
    # Persist only allowlisted metadata. CLI stderr shares the stream with JSON.
    events = []
    diag = record["cli"] = dict(items=[], calls=[], malformed=0)
    for line in raw.splitlines():
        if not line.startswith("{"):
            continue
        try:
            event = json.loads(line)
            if not isinstance(event, dict):
                raise ValueError()
        except ValueError:
            diag["malformed"] += 1
            continue
        events.append(event)
        if event.get("type") != "item.completed":
            continue
        item = event.get("item") or {}
        kind = item.get("type")
        diag["items"].append(
            kind
            if kind
            in (
                "reasoning",
                "agent_message",
                "command_execution",
                "mcp_tool_call",
                "file_change",
                "web_search",
                "tool_search",
                "todo_list",
                "error",
            )
            else "other"
        )
        if kind != "mcp_tool_call":
            continue
        name = item.get("tool")
        known = item.get("server") == "project" and name in ("read", "edit", "dev-check")
        status = item.get("status")
        call = dict(
            tool=name if known else "other",
            status=status if status in ("completed", "failed") else "unknown",
        )
        if item.get("error") or status == "failed":
            error = str(item.get("error")).lower()
            call["reason"] = (
                "approval-unavailable"
                if "interactive approval is unavailable" in error
                else (
                    "approval-denied"
                    if "requires approval" in error
                    else "timeout" if "timed out" in error else "tool-failed"
                )
            )
        diag["calls"].append(call)
    record["usage"] = usage(events)
    return events


def parse(raw, mode, record):
    events = diagnostics(raw, record) if isinstance(raw, str) else raw
    if mode == "I":
        for call in record["cli"]["calls"]:
            if call.get("reason") in ("approval-unavailable", "approval-denied", "timeout"):
                raise ToolFailure(call["reason"])
    require(not record["cli"]["malformed"], "malformed-event")
    models = {e["model"] for e in events if isinstance(e.get("model"), str)}
    if models and models != {MODEL}:
        raise RuntimeError("unexpected model")
    record["reportedModel"] = MODEL if models else None
    require(
        any(e.get("type") == "turn.completed" for e in events)
        and not any(e.get("type") == "turn.failed" for e in events),
        "incomplete",
    )
    items = [e["item"] for e in events if e.get("type") == "item.completed"]
    messages = [i["text"] for i in items if i["type"] == "agent_message"]
    require(messages, "no final message")
    for item in items:
        if item["type"] in ("agent_message", "reasoning"):
            continue
        require(
            mode == "I"
            and item["type"] == "mcp_tool_call"
            and item.get("server") == "project"
            and item.get("tool") in ("read", "edit", "dev-check"),
            "unexpected tool",
        )
    if mode == "M":
        require(len(messages) == 1, "multiple responses")
        response = json.loads(messages[0])
        require(isinstance(response, dict) and set(response) == {"files"}, "response schema")
        return overlay(response["files"])
