# Saved views · paired maintenance pilot

16 December 2026. **All six candidates passed the primary endpoint** on their first
external evaluation. Both frozen B controls passed typecheck, build and the same 14
regression groups, then failed the first new group with `missing sort`. Later groups
did not run on the controls. No candidate timed out, required repair or was discarded.

| Pair in execution order | Stack | B groups | New groups | CLI seconds | Files | Lines + / − | Input tokens | Output tokens |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Vanilla | 14/14 | 7/7 | 65.584 | 4 | 179 / 25 | 15,740 | 3,083 |
| 1 | React | 14/14 | 7/7 | 60.402 | 4 | 131 / 18 | 15,841 | 2,843 |
| 2 | React | 14/14 | 7/7 | 61.915 | 4 | 134 / 17 | 15,841 | 2,901 |
| 2 | Vanilla | 14/14 | 7/7 | 64.078 | 4 | 166 / 24 | 15,738 | 2,956 |
| 3 | Vanilla | 14/14 | 7/7 | 65.733 | 5 | 168 / 27 | 15,740 | 3,108 |
| 3 | React | 14/14 | 7/7 | 60.878 | 4 | 141 / 21 | 15,839 | 2,856 |

| Median per stack | CLI seconds | Added plus removed lines | Input tokens | Output tokens |
| --- | ---: | ---: | ---: | ---: |
| Vanilla | 65.584 | 195 | 15,740 | 3,083 |
| React | 60.878 | 151 | 15,841 | 2,856 |

The primary endpoint did not distinguish the stacks. In these three pairs React
returned fewer changed lines and fewer output tokens in less elapsed time each
time. The output format requires entire changed files, so file boundaries affect
the token and timing observations. Three pairs on one small task cannot establish
a general framework advantage.

## What was measured

A Windows sandbox preflight could not provision its runtime service. The alternative
was six independent **one-shot** Codex CLI 0.175.0 processes authenticated with ChatGPT,
GPT-6.3 Astra medium, 300 s per arm, no separate API. Each started in a fresh empty
temporary directory with the same task and schema and only its own B source payload.
The only auxiliary file there was the output schema. Shell tools, apps, plugins and
delegation were disabled. All six CLI event summaries contained only an agent message.
Isolation relied on the supplied context and absence of tool calls. No claim is made
about OS-level read isolation. The model received no tests, peer source or prior results.
Local warm dependencies were available to the independent evaluator only.

Wall time spans CLI launch through exit, including service and startup variability.
It excludes validation and any iterative debugging. Input includes CLI context.
The CLI reported zero cached tokens in every run. Reasoning counts are retained in
each result.json and are not added again. No monetary cost was inferred. Diff counts
use Python SequenceMatcher over physical lines including blank lines, with autojunk off.
A replacement counts as removal and addition. These counts differ in definition from
the earlier nonblank source totals.

The external tests used Chrome 158.0.8127.89 on Windows x64, Node 26.13.1 and npm
11.20.0. They exercised whitespace rejection, save by keyboard, trimmed names,
ascending and descending sorting, persistence, history push, Back and Forward,
URL restoration, overwrite and multiple names. The B suite includes the HTTP 503
and keyboard retry path. These checks cover selected interactions. They do not
establish full accessibility or cover every storage failure, invalid sort or history edge case.

[Reproduction](README.md) · [Frozen protocol](protocol.md) · [Prompt](prompt.md) ·
[Hashes](manifest.json) · [New tests](views.mjs) · [Original tests](../lab/browser.mjs) ·
[Machine-readable results](table.json) · [CLI records and overlays](runs/) ·
[External evaluations](results/)
