# Mac D · One-shot generation and iterative development

**v0.2.** In v0.1 preflight, headless Chrome 159 on macOS did not change native selections on ArrowDown. This separate series uses a [keyboard adapter](keyboard.mjs). In B, W selects Water instead of two down arrows. In C, T selects the first Title option and H recalls Hiking instead of ArrowDown and Home plus ArrowDown, respectively. Focus, keyboard operation and outcome checks remain. Arrow-key behavior on Mac remains unverified. D is unchanged. Both modes use identical local final tests. We knew the Windows results before fixing this design.

## 1. Questions

Add multi-selection and bulk starring to the two Field notes C implementations with saved views. V means vanilla TypeScript and R means React + TypeScript.

1. Primary comparison within each block: which iterative arm succeeds more often under the same time limit? Compare effort on successes.
2. Compare iterative work (I, one session with tools and possible repairs) with the one-shot control (M) for each stack on Mac. This bundles tools, feedback, editing and response format.
3. Compare M descriptively with [six Windows attempts](../follow-up/SUMMARY.md) (W). Platform, client, time and service effects overlap. W versus I cannot isolate iteration.

Three blocks explore variability and failures on a single task, model configuration and two related C implementations. Repetitions share ancestry. Universal success cannot establish equivalence.

## 2. Inputs and environment

Use commit e020531a0d26398f3d18862e8440967236a760bd. For every run, freshly copy the first successful C pair from the [D snapshots](../follow-up/D/snapshots/) according to the [manifest](../follow-up/D/manifest.json). Never start from a D solution or a prior run. Check the entire file list and SHA-256 after CRLF to LF normalization and validate the [frozen files](../follow-up/frozen.json). Keep archives read-only. Version and hash the runner, exact prompts, development check, evaluator and protocol separately. Record Git state and commands at launch.

Target Windows versions where possible (Node 26.13.1, npm 11.20.0, Python 3.15.2, Chrome 158.0.8127.89, Codex CLI 0.175.0). Document Mac differences before the first call. Stop on any version change across the 12 trials and retain partial results separately. Use the same ChatGPT account and tier, gpt-6.3-astra medium, without API keys or substitution. Record requested and confirmed model separately. An unseen backend revision is unknown even with matching names.

Record macOS build, CPU, architecture, RAM, AC power, time zone, locale, browser, Playwright and lockfile hashes. Use one network without concurrent builds or model runs. Prepare [lab](../../lab/package.json) and both demos from their original lockfiles on Mac using `npm ci --ignore-scripts --no-audit --no-fund`. Verify demo package files against snapshots. Give each run separate preinstalled copies without inherited compiler cache, dist, browser profile or temp files. OS and provider caches may persist.

## 3. Preflight before model calls

Use isolated copies. Stop on any discrepancy.

- Both unchanged C controls must pass type checking, build, 14 B and seven C groups and fail D with missing selection.
- Replay all six Windows D outputs. Require successful type checking, build and 25/25 groups. Preserve historical timing and tokens.
- The independent development check must detect missing selection on both controls and pass all six D outputs.
- Synthetic events must cover process-tree timeout, invalid output, missing usage, duplicate summaries and multiple turns.
- Verify that the agent can only reach its project and approved tools. Keep test archives, earlier outputs, peer code and credentials inaccessible.

Check focus, Tab behavior, file access and native packages. Document environment fixes and rerun every gate. Changing a test requires a separate protocol. Successful replay establishes evaluator portability only.

## 4. Order and budget

| Block | 1. | 2. | 3. | 4. |
| --- | --- | --- | --- | --- |
| 1 | M-V | I-R | M-R | I-V |
| 2 | I-V | M-R | I-R | M-V |
| 3 | I-R | M-V | I-V | M-R |

Run four fresh CLI processes sequentially per block. One attempt per cell. No concurrency, outcome-dependent reordering or early success stop. The first two blocks reverse one another. M follows historical V/R order and I reverses it. Each cell occupies three positions. Residual order effects remain. Block indices do not pair platforms.

Allow 300 s per attempt, at most 60 minutes of CLI time. Time monotonically from just before launch to exit, including provider latency and I development checks. Exclude preparation and external evaluation. As in W, do not cap tokens. Late multi-turn totals could selectively exclude longer runs. Report actual usage. The first normal completion ends the attempt. No budget transfers, advice, manual repairs or replacement sessions. Seal all 12 outputs before evaluating in order. Keep results out of later prompts.

## 5. Model inputs

Use fresh temporary sessions outside the repo. Exclude personal configuration, memory, project instructions, plugins, external apps, other MCP servers, web search and delegation. Only the CLI model connection needs external networking. Workers may only access the local test environment. Verify read isolation independently of write restrictions.

**M.** Use a single-arm equivalent of the [historical runner](../follow-up/pilot.py). Preserve prompt, JSON schema, CLI options, timing and validation except order and output location. Append the literal separator `\nSource JSON\n` and Python json.dumps(data) to [D.md](../follow-up/D.md). Sort relative POSIX paths and omit README and lockfile. Verify the exact input hash. Require one structured response with complete changed files, read-only, without shell or tests.

**I.** Keep the same source JSON and functional requirements. Retain the first sentence of D.md, replace the text from “Use only the supplied source.” up to “Preserve previous behavior” with the paragraph below, then insert one space before the remaining text. Provide the project on disk. The check tool provides dependencies.

> Work in the supplied project. Read and edit only your own application files. You may add or modify index.html and flat src/*.ts, src/*.tsx or src/*.css files. Do not delete files, install dependencies, change configuration, access the network, or use other projects. After editing, run dev-check. Use its feedback to fix failures and rerun it while time permits. Stop when it passes or you cannot make further progress. Leave your final changes on disk and report the last check result briefly. Do not return full file contents.

Expose only file reads, permitted edits and isolated dev-check. Verify enforcement before use. Hide final tests, Git history and expected comparisons.

Run a fixed external command on a fresh copy. Stop at the first failure in type checking, production build and a separate browser smoke test. Load the list, select Pine trails, verify “1 selected”, use Star selected and Starred only and expect only Pine trails. Clear selection must show “0 selected”. This excludes hidden selection, history and saved views.

Return success per step or the first failed step with at most 2,000 sanitized diagnostic characters and no advice. Limit each call to the remaining budget or 60 s, whichever is shorter. Save source hash, timing and outcome. Zero repairs are valid. Flag omitted checks without dropping the attempt.

## 6. Final evaluation

Use returned files for M and final disk changes for I. Accept only text matching the [original filename pattern](../follow-up/pilot.py). Reject deletion, rename, symbolic links and configuration or data changes equally. No manual fixes.

Overlay clean C copies. Never reuse iterative builds, caches or checks. Preserve the [external evaluator](../follow-up/evaluate.mjs) logic. Run type checking and build separately with 60 s each. After a successful build run isolated [B](../../lab/browser.mjs), [C](../views.mjs) and [D](../follow-up/checks.mjs) suites. Stop each at first failure and mark remaining groups unrun.

Success requires valid completion within budget, two zero exits, matching output hash and JSON results for exactly 14 + 7 + 4 passing groups. Partial work at timeout fails. First development pass applies only to I. The design cannot time the first full 25-group pass.

## 7. Records and calculations

Record series, block, position, mode, stack, UTC bounds, environment, prompt, input and output hashes, CLI status, exit, timeout, deviations, type check, build, suites and first failure. Separate CLI and evaluation time. For I record time to first check and first pass plus check durations. Subtracting checks does not yield model time.

Record input, cached input, output and available reasoning tokens without double counting subsets. Use the last authoritative session total or sum unique turns once when only turn data exist. Mark incomplete or ambiguous usage missing.

Compare C to final files with Python splitlines() and SequenceMatcher(None, old, new, autojunk=False). Sum additions and deletions including blanks in all unequal spans. A replacement counts twice. New files start empty. Distinguish files actually changed from files returned. Reverted edits disappear from the final diff. Count I calls by tool, checks, repairs (failed check followed by a check on changed source) and unchanged retries separately. These fields do not apply to M.

Whole-file responses affect token counts. Do not infer prices from subscriptions. Archive only allowlisted fields, sanitized errors and source changes. Exclude raw events, secrets, account data and private reasoning.

## 8. Failures and analysis

Wrong code, invalid output, prohibited edits, abandonment and timeouts are task failures. Do not regenerate. Suspend collection for verified outages, quota issues, host shutdown, damaged input or evaluator failure. Preserve evidence and flag uncertain causes. Restore the same environment before continuing unstarted cells only. Only evaluator failure permits retesting an unchanged sealed hash with both logs retained. A failed app check alone does not qualify.

Show all 12 rows. Report planned, started, evaluable, successful and infrastructure losses. Show success against three planned attempts and evaluable counts per cell. Separate both, V only, R only, neither and incomplete pairs. Never impute zero or add favorable replacements.

Report duration and usage for every started attempt by status. A timeout reaches the limit with unknown time to success. Compare effort on mutually successful pairs and disclose exclusions. For time, output tokens and changed lines report R − V within each mode and I − M within each stack. For fully successful blocks explore (I-R − I-V) − (M-R − M-V).

Show observations, paired differences, counts, medians computed directly on differences and ranges. Show a single pair individually. Keep W and M series separate. Flag cache, position, outliers and skipped checks without retrospective filtering. No significance tests or overall ranking. Answer all three questions and list deviations. Changes to method or sample size require a new labeled series.
