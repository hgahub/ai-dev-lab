# D on Mac · Series 004 · December 16, 2026

**All 12 solutions passed.** Each stack and mode had three planned, started, evaluable and successful attempts with no retries or exclusions. All passed type checking, production build and the 14 B, seven C and four D groups. Success rates cannot distinguish the stacks.

## What changed with tools?

One-shot generation (M) returned whole changed files. Iterative work (I) allowed targeted edits and development checks. V denotes vanilla TypeScript and R denotes React + TypeScript. I time includes development checks. External evaluation was separate for both modes.

- **React versus vanilla.** Iterative React changed fewer lines in all three blocks, with a paired median of 12 fewer lines. It finished sooner and used fewer output tokens in two blocks. In the third it took 0.578 s longer and used 31 more output tokens. React made ten edits across four files, vanilla eight across three.
- **I versus M.** All six within-stack comparisons favored I for time, changed lines and output tokens. Median paired savings were 33.611 s for vanilla and 23.272 s for React. The React time advantage narrowed in every block.
- **Feedback remains untested.** All six first development checks passed. There were 44 edits, six checks and no separate reads because the model received the source up front. No repair after a failed check occurred. Tool use and response format changed together, so we cannot attribute the speedup to feedback.

## Historical comparison

W denotes Windows D, M3 the [earlier Mac control](../mac-d-003/SUMMARY.md), M and I the new series. Rows show medians of three successful runs. Lines include additions and deletions, including blanks.

| Sample | Passed | CLI (s) | Lines | Files | Input | Cached input | Output |
|---|---|---:|---:|---:|---:|---:|---:|
| W-V | 3/3 | 74.610 | 117 | 3 | 16969 | 0 | 3427 |
| W-R | 3/3 | 61.985 | 89 | 2 | 16911 | 0 | 2859 |
| M3-V | 3/3 | 73.998 | 131 | 3 | 15765 | 0 | 3470 |
| M3-R | 3/3 | 63.104 | 100 | 2 | 15709 | 0 | 2980 |
| M-V | 3/3 | 73.461 | 148 | 3 | 15765 | 0 | 3499 |
| M-R | 3/3 | 59.773 | 87 | 2 | 15707 | 0 | 2800 |
| I-V | 3/3 | 40.438 | 87 | 3 | 67482 | 60727 | 1170 |
| I-R | 3/3 | 35.148 | 79 | 2 | 67025 | 60595 | 975 |

Across all nine one-shot pairs React finished sooner, changed fewer lines and used fewer output tokens. The new vanilla median was 17 lines above M3 and 31 above Windows. React was 13 and two lines below those baselines. We did not pair attempts across series.

The [previous iterative arm](../mac-d-003/SUMMARY.md) returned six invalid outputs without external results. All six passed after the runner fix. Failed durations cannot stand in for successful development time. Windows had no iterative series.

## Paired differences in Mac 004

Subtract the second term from the first. The last three rows measure how the gap changed across modes. We compute medians of paired differences directly.

| Comparison | Metric | Block 1 | Block 2 | Block 3 | Median |
|---|---|---:|---:|---:|---:|
| MR-MV | CLI (s) | -14.650 | -11.599 | -13.688 | -13.688 |
| MR-MV | Lines | -61 | -43 | -51 | -51 |
| MR-MV | Output tokens | -743 | -569 | -699 | -699 |
| IR-IV | CLI (s) | -8.163 | -5.452 | 0.578 | -5.452 |
| IR-IV | Lines | -1 | -19 | -12 | -12 |
| IR-IV | Output tokens | -159 | -243 | 31 | -159 |
| IV-MV | CLI (s) | -29.759 | -34.409 | -33.611 | -33.611 |
| IV-MV | Lines | -67 | -76 | -46 | -67 |
| IV-MV | Output tokens | -2357 | -2409 | -2286 | -2357 |
| IR-MR | CLI (s) | -23.272 | -28.262 | -19.345 | -23.272 |
| IR-MR | Lines | -7 | -52 | -7 | -7 |
| IR-MR | Output tokens | -1773 | -2083 | -1556 | -1773 |
| (IR-IV)-(MR-MV) | CLI (s) | 6.487 | 6.147 | 14.266 | 6.487 |
| (IR-IV)-(MR-MV) | Lines | 60 | 24 | 39 | 39 |
| (IR-IV)-(MR-MV) | Output tokens | 584 | 326 | 730 | 584 |

## Attempts in execution order

| ID | Checks | CLI (s) | Lines | Files | Input | Cached input | Output |
|---|---|---:|---:|---:|---:|---:|---:|
| 1-1-MV | 25/25 | 73.070 | 148 | 3 | 15761 | 0 | 3491 |
| 1-2-IR | 25/25 | 35.148 | 80 | 2 | 53466 | 47010 | 975 |
| 1-3-MR | 25/25 | 58.420 | 87 | 2 | 15705 | 0 | 2748 |
| 1-4-IV | 25/25 | 43.311 | 81 | 3 | 67423 | 60707 | 1134 |
| 2-1-IV | 25/25 | 40.438 | 87 | 3 | 67482 | 60727 | 1170 |
| 2-2-MR | 25/25 | 63.248 | 120 | 2 | 15707 | 0 | 3010 |
| 2-3-IR | 25/25 | 34.986 | 68 | 2 | 67025 | 60595 | 927 |
| 2-4-MV | 25/25 | 74.847 | 163 | 3 | 15767 | 0 | 3579 |
| 3-1-IR | 25/25 | 40.428 | 79 | 4 | 67474 | 60660 | 1244 |
| 3-2-MV | 25/25 | 73.461 | 137 | 3 | 15765 | 0 | 3499 |
| 3-3-IV | 25/25 | 39.850 | 91 | 3 | 67546 | 60749 | 1213 |
| 3-4-MR | 25/25 | 59.773 | 86 | 2 | 15707 | 0 | 2800 |

The six M attempts took 402.819 s with 94,412 input tokens (zero cached) and 19,127 output tokens. I took 234.161 s with 390,416 input tokens (350,448 cached) and 6,663 output tokens. Total CLI time was 636.980 s. Cached tokens are a subset of input. We did not estimate money spent.

## Iterative adapter log

Times are seconds since CLI launch. First pass refers to the development check. Final tests ran after all 12 outputs were sealed.

| ID | Reads | Edits | Checks | Tool errors | First check | First pass | Repair | Unchanged retries | Final state checked |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 1-2-IR | 0 | 5 | 1 | 0 | 26.175 | 31.257 | 0 | 0 | yes |
| 1-4-IV | 0 | 8 | 1 | 0 | 34.697 | 39.266 | 0 | 0 | yes |
| 2-1-IV | 0 | 8 | 1 | 0 | 30.872 | 35.244 | 0 | 0 | yes |
| 2-3-IR | 0 | 5 | 1 | 0 | 26.072 | 31.747 | 0 | 0 | yes |
| 3-1-IR | 0 | 10 | 1 | 0 | 32.522 | 37.569 | 0 | 0 | yes |
| 3-3-IV | 0 | 8 | 1 | 0 | 30.320 | 36.030 | 0 | 0 | yes |

## Verification and limitations

Both negative controls detected missing selection. All six historical Windows solutions passed both checks. All 18 offline tests passed. We verified preflight hashes, prompts, outputs and evaluations. Only code and documentation hashes changed in the Mac environment record. The runner added explicit approval settings for three local adapter operations and more detailed logging. Order, inputs, v0.2 keyboard adapter and 300 s budget stayed fixed.

Windows used different platform, CLI and browser versions. The Mac used initial letters for B and C select controls. D was unchanged. The requested model was gpt-6.3-astra medium. The provider revision could differ. Three blocks repeat one task on two specific starting projects. Results are descriptive.

[Detailed results and ranges](results.json) · [Environment](environment.json) · [Preflight](preflight.json). Windows D rows come from maintenance-pilot/follow-up/table.json at e020531.
