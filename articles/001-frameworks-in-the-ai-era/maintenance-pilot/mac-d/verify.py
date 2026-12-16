"""Verify the published records offline without running applications or models."""

from analysis import summarize
from checks import passed
from core import OLD, ROOT, diff, digest, inputs, load, plan, prompt, require, sha, sources, validate


def verify(folder):
    env = load(folder / "environment.json")
    data = load(folder / "results.json")
    preflight = load(folder / "preflight.json")
    require(env["order"] == plan(), "changed plan")
    require(env["inputs"] == load(OLD / "D/manifest.json")["hashes"], "different input manifest")
    actual = {"D/snapshots/" + k: sha(v) for k, v in sources(OLD / "D/snapshots").items()}
    require(env["inputs"] == actual, "snapshot mismatch")
    for arm in "VR":
        before = preflight["before-" + arm]
        result = before["final"]
        require(result["typecheck"] == result["build"] == 0, "negative control build")
        for suite, count in (("B", 14), ("C", 7)):
            require(result[suite]["pass"] and len(result[suite]["checks"]) == count, "negative control")
        require(not result["D"]["pass"] and not before["dev"]["pass"]
                and result["D"]["reason"] == before["dev"]["reason"] == "missing selection", "D control")
        for pair in range(1, 4):
            replay = preflight[f"pair{pair}-{arm}"]
            require(passed(replay["final"]) and replay["dev"]["pass"], "replay failure")

    successful = set()
    for cell, row in zip(plan(), data["rows"], strict=True):
        label = row["id"]
        require(cell.items() <= row.items(), label)
        arm, mode = cell["arm"], cell["mode"]
        original = inputs(arm)
        require(digest(original) == row["inputHash"], label)
        require(sha(prompt(mode, arm)) == env["prompts"][mode + arm] == row["promptHash"], label)
        require(not {"command", "start", "end"} & row.keys(), "private metadata")
        if folder.name == "mac-d-003" and mode == "I":
            require(row["status"] == "invalid-output" and "evaluation" not in row, label)
            continue
        require(row["status"] == "returned" and passed(row["evaluation"]), label)
        files = sources(folder / "runs" / label)
        require(validate(original, original | files) == files, label)
        require(digest(original | files) == row["outputHash"] and diff(original, files) == row["diff"], label)
        if mode == "I":
            tools = row["tools"]
            last = tools["events"][-1]
            require(last["tool"] == "dev-check" and last["passed"] and not tools["unchecked"]
                    and last["source"] == row["outputHash"], label)
        successful.add(label)
    require({p.name for p in (folder / "runs").iterdir()} == successful, "overlay inventory")
    require(data == summarize(data["rows"], load(OLD / "table.json")["rows"]), "summary mismatch")
    print(f"{folder.name}: verified 8 controls/replays, 12 attempts, {len(successful)} passing overlays")


if __name__ == "__main__":
    for series in ("mac-d-003", "mac-d-004"):
        verify(ROOT / "evidence" / series)
