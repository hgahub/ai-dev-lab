# D on Mac · Series 003 · v0.2 · December 16, 2026

**All six one-shot controls passed. None of the six iterative attempts returned an evaluable solution.** After collection, all six accepted outputs passed type checking, build and the 14 B, seven C and four D groups.

All 12 scheduled attempts ran in order without retries. Total CLI time was 649.431 s. The CLI reported 767,315 input tokens including 622,109 cached, and 25,644 output tokens. These counts do not measure financial cost. M = Mac one-shot, I = iterative, W = Windows D, V = vanilla TypeScript and R = React + TypeScript.

## One-shot controls

React took less time, changed fewer lines and used fewer output tokens in all three pairs on each machine. Both stacks passed 3/3 on both machines. Each row gives medians for three successful attempts.

| Sample | CLI (s) | Changed lines | Files | Input | Cached input | Output |
|---|---:|---:|---:|---:|---:|---:|
| W-V | 74.610 | 117 | 3 | 16969 | 0 | 3427 |
| M-V | 73.998 | 131 | 3 | 15765 | 0 | 3470 |
| W-R | 61.985 | 89 | 2 | 16911 | 0 | 2859 |
| M-R | 63.104 | 100 | 2 | 15709 | 0 | 2980 |

Compared with Windows, Mac CLI medians were 0.612 s lower for vanilla and 1.119 s higher for React. Changed lines increased by 14 and 11 respectively. Input token medians also differed. Runs were not paired across platforms. Platform, client and service effects overlap. B and C used initial letters on Mac and arrow keys on Windows. D was unchanged.

### Paired Mac differences, React minus vanilla

| Metric | Block 1 | Block 2 | Block 3 | Median |
|---|---:|---:|---:|---:|
| CLI (s) | -7.917 | -11.517 | -10.510 | -10.510 |
| Lines | -31 | -69 | -12 | -31 |
| Output tokens | -388 | -584 | -434 | -434 |

The median of differences can differ from the difference of medians. Lines include additions and deletions. The largest change was 163 lines for vanilla in block 2. All blocks remain. The small sample, shared C parent, single task and whole-file response format limit generalization.

## Iterative attempts

Both stacks started 3/3 planned attempts and recorded 0/3 successes and 3/3 invalid outputs. All six CLI processes exited with code 0 without recorded read, edit or dev-check calls. No development checks, external results, repair cycles or time to first pass are available. Durations describe unsuccessful attempts.

The adapter started in at least one attempt. Only completed calls were logged and multiple rejection paths shared the invalid-output status. The records cannot establish each cause. Neither an iterative ranking nor a complete I–M or four-cell comparison is possible.

Before another series, test adapter discovery and invocation separately. Record initialization, listing, invocation, response validation and rejection codes without raw events. A [separate series](../mac-d-004/SUMMARY.md) followed the fix.

## Individual runs

The first two numbers identify block and position. A dash means missing data. No Mac attempt timed out or was separately classified as an infrastructure failure. The requested model was gpt-6.3-astra medium. The backend revision is unknown.

| ID | Outcome | CLI (s) | Lines | Files | Input | Cached input | Output |
|---|---|---:|---:|---:|---:|---:|---:|
| 1-1-MV | 25/25 | 71.021 | 131 | 3 | 15765 | 0 | 3368 |
| 1-2-IR | invalid output | 49.957 | – | – | 108229 | 99338 | 1531 |
| 1-3-MR | 25/25 | 63.104 | 100 | 2 | 15709 | 0 | 2980 |
| 1-4-IV | invalid output | 36.893 | – | – | 136741 | 128482 | 692 |
| 2-1-IV | invalid output | 34.429 | – | – | 122311 | 113991 | 882 |
| 2-2-MR | 25/25 | 62.481 | 94 | 2 | 15703 | 0 | 2934 |
| 2-3-IR | invalid output | 42.657 | – | – | 107620 | 99101 | 1150 |
| 2-4-MV | 25/25 | 73.998 | 163 | 3 | 15761 | 0 | 3518 |
| 3-1-IR | invalid output | 47.027 | – | – | 92326 | 83526 | 1473 |
| 3-2-MV | 25/25 | 74.512 | 128 | 3 | 15767 | 0 | 3470 |
| 3-3-IV | invalid output | 29.350 | – | – | 105674 | 97671 | 610 |
| 3-4-MR | 25/25 | 64.002 | 116 | 2 | 15709 | 0 | 3036 |
| W-pair1-V | 25/25 | 72.668 | 117 | 3 | 16967 | 0 | 3427 |
| W-pair1-R | 25/25 | 62.806 | 92 | 2 | 16911 | 0 | 2882 |
| W-pair2-R | 25/25 | 61.985 | 89 | 2 | 16909 | 0 | 2859 |
| W-pair2-V | 25/25 | 76.617 | 115 | 3 | 16969 | 0 | 3362 |
| W-pair3-V | 25/25 | 74.610 | 137 | 3 | 16969 | 0 | 3519 |
| W-pair3-R | 25/25 | 58.690 | 87 | 2 | 16911 | 0 | 2763 |

[Detailed results](results.json) include individual observations, spreads, paired differences and historical summaries. See [preflight](preflight.json) and [environment](environment.json). Windows D rows come from maintenance-pilot/follow-up/table.json at e020531.
