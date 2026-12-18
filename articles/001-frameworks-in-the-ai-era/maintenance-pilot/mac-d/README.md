# Mac D pilot runner

Use the [v0.2 protocol](protocol.md) to compare one-shot and iterative changes for bulk selection and starring.

## Archive

- [Mac 004, corrected runner](evidence/mac-d-004/SUMMARY.md) · [Data](evidence/mac-d-004/results.json). All 12 outputs passed 25/25 groups. All six iterative attempts passed the first development check.
- [Mac 003, initial series](evidence/mac-d-003/SUMMARY.md) · [Data](evidence/mac-d-003/results.json). Six controls passed. Six invalid iterative outputs have no external test results.
- [Windows D, E and repair](../follow-up/SUMMARY.md). Only D was repeated on Mac.

The first two preflights exposed system loading and arrow-key selection issues. The build profile and [keyboard adapter](keyboard.mjs) changed before collection. Each preflight.json covers two negative controls and six replays. Each environment.json records historical versions and hashes. The runner was untracked at the recorded base commit. Only hashes remain for the 003 runner. Documentation and archive checks evolved after 004.

To reconstruct a candidate, copy the corresponding [starting project](../follow-up/D/snapshots/) to an empty directory and overlay the contents of `runs/<run-id>/` from that series. V is vanilla-typescript, R is react-typescript. Public records omit command lines, local paths, absolute timestamps and Git working tree status. Keep private directories out of Git.

## Offline verification

```sh
python3 -B verify.py
python3 -B -m unittest -v
node --check browser.mjs
python3 -B runner.py plan
```

These commands do not start Codex, Chrome or an application build. The verifier checks inputs, output digests, line counts and saved tests and recomputes summaries. Unit tests use synthetic events.

## Preparing an authorized run

Use an Apple Silicon Mac, Python 3.11+, the [target toolchain](protocol.md#2-inputs-and-environment), local Chrome, sandbox-exec, a Node-compatible npm CLI on PATH and Codex CLI authenticated through ChatGPT. Install dependencies separately in both demos and lab from their lockfiles. The runner neither installs packages nor signs in.

Use a new private directory outside the repo. Keep SERIES, environment, time zone, Git state and runner stable. Record account continuity without identifiers, service tier, network, power, version deviations and isolation review separately.

### Preflight without model calls

```sh
SERIES="$HOME/ai-dev-lab-results/mac-d-005"
python3 -B runner.py preflight --series "$SERIES"
```

This runs project code. It checks login status, versions, manifests, snapshots and package files. Both controls and all six Windows solutions receive development and final checks. Only a complete pass writes ready.json with results and the environment.json hash. Keep failures and use a new ID after a fix.

### Isolation

M runs a single arm of the historical command. I also starts read-only with no shell. A local stdio MCP adapter exposes three operations on its own project.

- read returns supplied files and newly created application files.
- edit replaces one unique exact match or creates a permitted file with an empty search string.
- dev-check runs type checking, build and the Pine trails smoke test in a clean copy. It accepts no agent commands. Final suites remain external.

Copying and child processes consume the time budget. Builds use a macOS sandbox profile and Playwright allows local HTTP only. Check actual CLI tools, global instructions, network access and file access on the installation before acknowledging isolation. Do not substitute a general shell if the adapter fails.

### Collection with model calls

```sh
python3 -B runner.py collect --series "$SERIES" --allow-model-calls --isolation-reviewed
```

Only collect and resume in runner.py can call the model. Both switches and successful preflight are required. Collection runs in sequence. After confirmed infrastructure failure, substitute resume for collect. Started cells are never regenerated. Interrupted cells remain incomplete. Recurring CLI failures suspend collection. The 300 s deadline counts as a task failure.

### External evaluation

Inspect the sealed source changes without editing them. All 12 rows must exist. Only valid outputs with matching hashes are evaluated.

```sh
python3 -B runner.py evaluate --series "$SERIES"
python3 -B runner.py report --series "$SERIES"
```

The returned status confirms receipt. Functional success is evaluation.pass. Null means missing. Paired entries correspond to three blocks. Keep source changes and local paths private. The runner does not publish or save the raw CLI stream. Treat unreported provider details as unknown.

## Adapter diagnosis after series 003

Use a fresh directory and preflight for the corrected runner. CLI 0.177.3 rejected read before dispatch because noninteractive exec could not request approval. It still exited 0. Setting approval_policy="never" alone also rejected the operation. The fix sets approval_mode="approve" individually for project read, edit and dev-check and limits enabled_tools to those names for I only. The shell remains disabled and the CLI sandbox read-only. Windows and M are unchanged.

### Isolated integration check

```sh
python3 -B integration.py --allow-model-call
```

This starts a real Codex session on a temporary copy of the first successful vanilla Windows D solution with a separate src/probe.ts. On December 16, 2026 both logs showed read, edit and dev-check in order. Only one probe line changed and the check passed. This tests connectivity, not independent task completion.

### Diagnostics

The cli field in result.json records event types, call status, classified errors and malformed JSON counts. It excludes raw replies, tool arguments and error text. Adapter events include started, initialize, tools/list and tools/call timestamps. tools.events records completed operations and error codes.

The runner stops on approval-unavailable, approval-denied, adapter-discovery (missing initialization or listing), no-adapter-calls or incomplete-adapter-call even with exit code 0. The earlier runner combined multiple rejection paths into invalid-output and lacked CLI tool error details. The reproduced approval failure explains an empty adapter log but cannot establish the exact historical path for every attempt.
