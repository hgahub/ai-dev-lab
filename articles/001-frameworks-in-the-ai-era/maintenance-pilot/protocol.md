# Saved views pilot

Frozen before evaluating B. Verify LF-normalized SHA-256 against manifest.json before each run.
The two snapshots are copies of B matched to the original maintenance.json hashes.
The original lab/browser.mjs is imported unchanged. views.mjs contains the seven new
groups. On B require 14 regression groups and a missing sort control failure.

Use one fresh ephemeral local Codex exec per arm, ChatGPT login only, GPT-6.3 Astra
medium, no tools or edits in the agent process, 300 s per arm including startup.
Use an empty temporary working directory and send identical prompt.md plus the
arm's own application files as JSON. No tests, peer files, prior turns or feedback.
The CLI is read-only with shell, plugins, apps and delegation disabled. Reject tool
activity. Return changed files as structured text. This measures a single generation,
excluding validation. Warm installed dependencies are used only by the external evaluator.
Never repair a candidate. Record CLI usage if emitted, including cached input separately.
Keep all attempts, including errors. Run Vanilla then React, reverse for pair 2,
then original order for pair 3 if capacity is confirmed. No result-based retries.

Primary endpoint per arm is typecheck, build, all 14 old groups and all seven new groups.
Record wall time and line diff against the frozen snapshot as secondary observations.
Independent local copies under ignored .replay are built using copied warm dependencies.
All controls use English names. A group failure stops that suite. No aggregate ranking.
