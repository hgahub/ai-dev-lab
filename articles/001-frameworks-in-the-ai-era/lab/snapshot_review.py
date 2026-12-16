"""Replay the separate local HGA assessment on exactly the recorded B sources."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SKILL = Path(sys.argv[1]).resolve()
OUTPUT = ROOT / ".replay" / "hga"
OUTPUT.mkdir(parents=True, exist_ok=True)


def judgments(react):
    main = "src/main.tsx" if react else "src/main.ts"

    def ok(check, summary, *refs):
        return dict(check_id=check, status="ok", confidence="high", summary=summary,
                    evidence=[dict(kind="file", path=path, line=line) for path, line in refs])

    return {"checks": [
        ok("architecture.layers_separated", "UI imports the filter model and the browser I/O adapter.",
           (main, 3), ("src/model.ts", 3), ("src/io.ts", 21)),
        ok("functionality.usage_documented", "The README covers purpose, installation and preview.",
           ("README.md", 3), ("README.md", 9)),
        ok("hidden_functions.outbound_endpoints", "Only the documented same-origin catalog is fetched.",
           ("src/io.ts", 22), ("README.md", 22)),
        ok("hidden_functions.undocumented_switches", "Only query and topic affect the view. No privileged route.",
           ("src/io.ts", 3), (main, 1)),
        ok("competitors.positioning", "A teaching example for developers comparing a change with a baseline.",
           ("README.md", 3), ("README.md", 24)),
        ok("performance.hot_paths", "One linear filter over a fixed nine-record fixture.",
           ("src/model.ts", 5), ("public/catalog.json", 1)),
        ok("reliability.error_handling", "HTTP errors throw. A failed fetch exposes an alert and retry action.",
           ("src/io.ts", 23), (main, 17 if react else 40)),
        ok("privacy.personal_data_in_logs", "No application log calls. Query text is visible in the URL.",
           ("src/io.ts", 12), ("README.md", 20), (main, 1)),
        ok("privacy.telemetry_opt_in", "No application telemetry. The only fetch reads static JSON.",
           ("src/io.ts", 22), ("package.json", 5)),
        dict(check_id="support.agent_commands", status="not_assessed",
             reason="No agent instruction file in either standalone snapshot."),
        ok("hidden_costs.paid_services", "No service key or paid service is required.",
           ("src/io.ts", 22), ("README.md", 4)),
        ok("hidden_costs.hosting_requirements", "The README gives the local runtime and serving steps.",
           ("README.md", 6), ("README.md", 16)),
        ok("exit.data_export", "The records are plain JSON and filters are carried in a URL.",
           ("public/catalog.json", 1), ("src/io.ts", 12)),
        ok("exit.vendor_lock_in", "Standard browser APIs and plain TypeScript implement data access and filtering.",
           ("src/io.ts", 22), ("src/model.ts", 3))
    ]}


def review(name, hashes, work):
    repo = work / name
    repo.mkdir()
    for rel, expected in hashes.items():
        dest = repo / rel
        if not dest.resolve().is_relative_to(repo.resolve()):
            raise ValueError(rel)
        content = (ROOT / "demos" / name / rel).read_text(encoding="utf-8").encode()
        if hashlib.sha256(content).hexdigest() != expected:
            raise ValueError(f"Reassess changed source before replay: {rel}")
        dest.parent.mkdir(exist_ok=True, parents=True)
        dest.write_bytes(content)

    def run(*cmd):
        return subprocess.check_output(cmd, cwd=repo, text=True, encoding="utf-8").strip()

    def git(*args):
        return run("git", "-c", "core.autocrlf=false", "-c", "commit.gpgsign=false",
                   "-c", "user.name=Lab snapshot", "-c", "user.email=lab@example.invalid", *args)

    def rev(*args):
        return run(sys.executable, "-B", SKILL / "scripts/review.py", *args)

    # Export an isolated, synthetic one-commit input. Never touch the project index.
    git("init", "--quiet", "--template=")
    git("add", "--", ".")
    git("commit", "-qm", "Synthetic teaching snapshot")
    head = git("rev-parse", "HEAD")
    if git("status", "--porcelain") or set(git("ls-files").splitlines()) != set(hashes):
        raise RuntimeError("Snapshot mismatch")
    scan, agent, report = (work / f"{part}.json" for part in ("scan", "agent", "report"))
    rev("scan", repo, "--strict", "--no-tools", "--language", "en", "--profile", "generic", "-o", scan)
    print(name, rev("commands", repo))
    agent.write_text(json.dumps(judgments(name.startswith("react"))), encoding="utf-8")
    print(rev("assemble", scan, "--agent", agent, "-o", report))
    print(run(sys.executable, "-B", SKILL / "scripts/app_review.py", "validate", report))
    # HGA's publish command only renders local files in this temporary checkout.
    rev("publish", report, "--repo", repo, "--strict", "--scan", scan)
    if git("rev-parse", "HEAD") != head or git("status", "--porcelain") not in ("", "?? .hga/"):
        raise RuntimeError("Snapshot changed")
    for ext in ["json", "html"]:
        [artifact] = (repo / ".hga/app-review").glob("*." + ext)
        shutil.copyfile(artifact, OUTPUT / (name + "." + ext))
    print(run(sys.executable, "-B", SKILL / "scripts/app_review.py", "levels", report))


if __name__ == "__main__":
    os.environ["PYTHONUTF8"] = "1"
    os.environ["GIT_AUTHOR_DATE"] = os.environ["GIT_COMMITTER_DATE"] = "2026-12-16T00:00:00Z"
    inputs = json.loads((ROOT / "evidence/maintenance.json").read_text(encoding="utf-8"))
    for project in ("vanilla-typescript", "react-typescript"):
        with tempfile.TemporaryDirectory(prefix="lab-review-") as tmp:
            review(project, inputs["projects"][project]["sha256"], Path(tmp))
