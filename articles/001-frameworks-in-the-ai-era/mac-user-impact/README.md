# Field notes · First-time and returning visitors

All 1,152 scheduled visits completed the [v0.1 task](protocol.md). We restarted session 5 and excluded its 13 interrupted observations. Sessions 1–5 contributed 960 visits on Chrome 159.0.8154.59. Session 6 contributed 192 visits after a separate preflight on 159.0.8154.108. This departs from the single-version design. See the [recovery record](recovery/README.md). No observations from the interrupted visitor series 002 were included.

[Article notes](evidence/mac-user-impact-003/article-review.md) · [Results](evidence/mac-user-impact-003/SUMMARY.md) · [Chart](evidence/mac-user-impact-003/comparison.svg) · [Observations](evidence/mac-user-impact-003/combined.json) · [Statistics](evidence/mac-user-impact-003/summary.json)

## Verify the published extract

Run from this directory with Node 22.21.0. No private folders, browser or package installation are needed.

```sh
node evidence/verify.mjs
```

metrics.origin is milliseconds since each session’s first measured navigation. Absolute timestamps, screenshots, profiles and diagnostic logs are omitted. Within-document timings are unchanged. The verifier checks runner and A–E hashes, both environments, 12 calibrations, order and observations. It regenerates the statistics, tables and chart. Comparing original logs requires private directories. The article notes are editorial.

## Offline inspection

```sh
node runner.mjs plan
node --test test.mjs
```

These use only Node built-ins. Block, session and position indices start at zero. Each cell combines stage and profile. VR runs both vanilla visits before both React visits. RV reverses them. H means first visit, T means return. E–K4 is primary. The 24 blocks cover 288 pairs, 576 profiles and 1,152 navigations plus controls and warm-ups.

## Requirements for a live run

- Use the reference Mac on AC with low power mode disabled, local stable Chrome, Git, tar and matching Node/zlib. Allow several hours including five breaks totaling at least 50 minutes. Keep the lid open and avoid concurrent work.
- Keep the complete [A–E 002 series](../mac-a-e/README.md) at $HOME/ai-dev-lab-results/mac-a-e-002, including archive, lab Playwright Core 1.66.0 installation, workspaces and dist files. Both pinned commits must be available locally. The public extract alone cannot run Chrome trials.
- Preflight and collection verify earlier tools, inputs, reports and outputs. The server uses precompressed copies of ten main projects. No models, installs or rebuilds are needed.
- Allow local Chrome, loopback and writes to a new private directory outside the repo under an existing parent. Bind only to 127.0.0.1. Do not enable Playwright routing in measured contexts.

## Separately authorized steps

### 1. Browser preflight

This starts real Chrome processes, controls and a rehearsal.

```sh
SERIES="$HOME/ai-dev-lab-results/mac-user-impact-004"
caffeinate -i node runner.mjs preflight "$SERIES" --allow-preflight
```

The 002 browser worker runs functional suites. Separate profiles cover network and CPU calibration, positive and no-store controls, incomplete cache logs, inert, incorrect and unstable search, two 500 ms delays, FCP overhead and all twelve cells. Review outcomes and final-state screenshots before collection. The script checks list and focus. Only a full pass creates ready.json. Check upload limits, shared throughput, CPU ratios and cache after restart. Preserve failed logs. Relaxing thresholds requires a new protocol. Use 004 as an example new ID and never reuse 003 directories.

### 2. Collection

```sh
caffeinate -i node runner.mjs run "$SERIES" --allow-measurement
```

The preflight environment, code, protocol and order must match. The started marker prevents reuse. Each of six sessions has warm-up and opening and closing calibration. Block boundaries capture power and load. A brief power change between checks may escape detection. Exclude known interruptions.

Keep task failures. Controller or environment failure stops the runner. The standard CLI has no automatic resume or optional replacement block command. Preserve partial records separately. The exceptional 003 recovery is documented separately.

### 3. Offline verification of a complete standard run

```sh
node runner.mjs verify "$SERIES"
```

Use the matching runner and A–E 002 evidence to check locks, calibration, order, event logs, raw observations and generated results. No browser starts. This cannot retrospectively establish physical network state or screen presentation.

## Outputs and interpretation

- lock.json, preflight.json and ready.json record the environment, hashes, order and controls.
- preflight.jsonl and events.jsonl contain private logs and failure diagnostics.
- block-*.json and session-*.json preserve completed units. records.json holds visits and cache evidence.
- summary.json includes paired points, quartiles, signs, contrasts, failures and sensitivity analyses. SUMMARY.md and comparison.svg show tables and both main E profiles on a shared time scale.

The reporter uses PCG XSL RR 128/64, seed 20261217, stream 1 and 10,000 session resamples. Intervals are descriptive. A separate sensitivity analysis assigns 20,000 ms to failed tasks. The two-frame estimate cannot establish human perception.

Profiles are removed after each pair. Interrupted runs may leave private directories. Never publish complete working folders, logs, images or profiles. Review extracts separately.

## Calibration

The first preflight’s short CPU samples interleaved with long transfers gave a 1.89× ratio on K. Longer continuous computation was more stable in isolation. Each profile now runs three warm-ups and five timed computations of 50 million iterations each before network probes. Verify checksums across profiles. Acceptance remains 3–5×.

For the empty response use Resource Timing responseStart − requestStart minus the unthrottled median. This measures the browser’s request-to-first-byte interval. wallLatency separately includes the full fetch and body read, scheduling and main-thread work. Do not subtract overhead from task times. Individual paired FCP differences also appear in the preflight log.
