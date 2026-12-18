# A–E technical benchmark on Mac

The [v0.1 runner](protocol.md) builds ten main projects, twelve alternatives and two deliberately broken negative controls from commit 5427a121340aac5f342798561ac55dff1b3a8ad6. No model calls or Codex sign-in are required.

## Series mac-a-e-002

[Article notes](evidence/mac-a-e-002/article-review.md) · [Results](evidence/mac-a-e-002/SUMMARY.md) · [Chart](evidence/mac-a-e-002/comparison.svg) · [Observations](evidence/mac-a-e-002/records.json) · [Statistics](evidence/mac-a-e-002/summary.json)

All 11 pairs qualified. The warning about incomplete pairs is general. Negative controls are separate. The archive omits host locale and time zone, working directories, installed packages and local logs. Chrome used en-US and UTC.

Run from this directory with Node 22.21.0, Git, tar and the reference commit available locally.

```sh
node verify-evidence.mjs
```

The verifier reconstructs inputs from Git in a temporary directory, checks source and runner hashes, source counts and Windows A/B JS sizes, then regenerates statistics, tables and chart from observations. The article notes are editorial. Checking actual build files and installed dependencies requires the private series in step 3.

## Offline inspection

```sh
node runner.mjs plan
node --test test.mjs
```

These commands use Node built-ins only. Tests create and remove synthetic temporary files. Neither command installs dependencies, builds projects or launches Chrome. IDs combine stage, historical Windows pair number and stack. D2R means the second React D candidate. A and B have only pair 1. X denotes the broken URL control. V means vanilla TypeScript and R means React + TypeScript.

## Reproduction

The following steps execute project code. Use Apple Silicon macOS, Node 22.21.0, npm 11.17.0, stable Chrome, Git, sandbox-exec, tar, the standard Node npm CLI on PATH, registry access or a populated cache and space for 24 projects. Choose a new private directory outside the repo with an existing parent. Preflight can run on battery. Timed runs require AC power and no competing workload.

### 1. Preflight

```sh
SERIES="$HOME/ai-dev-lab-results/mac-a-e-003"
node runner.mjs preflight "$SERIES" --allow-preflight
```

The runner archives the reference, checks Git objects and historical hashes, assembles source maps and runs synthetic tests. It installs dependencies only for lab and the two controls. Both controls must pass type checking and build and fail the Chrome URL test with `lost descending after reload`. Only then does it write ready.json. It stops before the main run.

### 2. Measurement

```sh
node runner.mjs run "$SERIES" --allow-measurement
```

The runner checks preflight hashes, sources and environment. Only power source and energy profile may change before launch. The control environment remains in preflightEnv. The runner compares env against the AC environment before each block. A start marker prevents reuse.

Each main project gets its own installation, type check, warm-up build and cumulative tests. Measurement browsers close for all ten timed blocks. After 100 builds come 30 first loads, builds and checks for 12 alternatives and 36 more loads.

Run sequentially. Infrastructure failures preserve partial data. There is no automatic resume or CLI for the optional separate block replacement. Record why a new series is needed. Never assign replacement durations to failures or timeouts. Omit failed functional pairs from comparisons. Byte mismatches and inconsistent builds prevent final reporting.

### 3. Verify a private run

```sh
node runner.mjs verify "$SERIES"
```

Use the complete series, workspaces and matching runner. Use matching Node and zlib for recompression. Verification checks the Git tree, project files, installed inventory and dist and reconstructs reports without installing, building or launching Chrome.

## Output

- records.json holds environment, source hashes, sequence, samples, packages, tests and requests.
- summary.json holds absolute and relative differences, increments, spread, order effects and sensitivity.
- SUMMARY.md and comparison.svg show historical JS checks, zero-based sizes and paired build differences.
- private.log, failure-*.json and variants/ may hold local diagnostics and divergent artifacts.

Inspect any extract before publication. Synthetic tests alone cannot establish macOS, Chrome and project integration.
