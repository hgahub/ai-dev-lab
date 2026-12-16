"""Descriptive comparisons only. Keep missing cells and never pair across hosts."""

from statistics import median

METRICS = ("seconds", "output", "changed")


def describe(values):
    data = [v for v in values if v is not None]
    result = dict(values=values, n=len(data))
    if len(data) >= 2:
        result.update(median=median(data), minimum=min(data), maximum=max(data))
    return result


def outcome(row):
    if row["status"] in ("invalid-output", "timeout"):
        return False
    if row["status"] == "returned":
        return row.get("evaluation", {}).get("pass")
    return None


def metrics(row):
    return dict(
        seconds=row.get("seconds"),
        output=(row.get("usage") or {}).get("output_tokens"),
        changed=(
            sum(d["added"] + d["removed"] for d in row.get("diff", {}).values())
            if "diff" in row
            else None
        ),
    )


def summarize(rows, historical):
    cells = {}
    groups = {}
    for key in ("MV", "MR", "IV", "IR"):
        group = [r for r in rows if r["mode"] + r["arm"] == key]
        cells[key] = {r["block"]: r for r in group}
        ok = [r for r in group if outcome(r)]
        groups[key] = dict(
            planned=len(group),
            started=sum(r["status"] != "not-started" for r in group),
            evaluable=sum(outcome(r) is not None for r in group),
            success=len(ok),
            infrastructure=sum(r["status"] in ("infrastructure", "interrupted") for r in group),
            successful={k: describe([metrics(r)[k] for r in ok]) for k in METRICS},
        )
    pairs = {}
    for label, keys in [
        ("MR-MV", ["MR", "MV"]),
        ("IR-IV", ["IR", "IV"]),
        ("IV-MV", ["IV", "MV"]),
        ("IR-MR", ["IR", "MR"]),
        ("(IR-IV)-(MR-MV)", ["IR", "IV", "MR", "MV"]),
    ]:
        differences = {k: [] for k in METRICS}
        outcomes = []
        for block in (1, 2, 3):
            members = [cells[k][block] for k in keys]
            flags = [outcome(r) for r in members]
            outcomes.append(dict(zip(keys, flags)))
            for k in METRICS:
                values = [metrics(r)[k] for r in members]
                delta = None
                if all(flags) and None not in values:
                    delta = round(sum(sign * v for sign, v in zip((1, -1, -1, 1), values)), 3)
                differences[k].append(delta)
        pairs[label] = dict(outcomes=outcomes, **{k: describe(v) for k, v in differences.items()})
    windows = {}
    for arm in ("vanilla", "react"):
        prior = [r for r in historical if r["phase"] == "D" and r["arm"] == arm and r.get("status")]
        windows[arm] = dict(
            success=sum(r["pass"] for r in prior),
            **{k: describe([r.get(k) for r in prior if r["pass"]]) for k in METRICS}
        )
    return dict(rows=rows, groups=groups, paired=pairs, windows=windows)
