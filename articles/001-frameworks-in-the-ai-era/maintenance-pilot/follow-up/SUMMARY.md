# D, E and targeted repair · Windows measurement record

December 16, 2026. All 18 solutions across nine pairs passed type checking, production build and all applicable browser checks on their first evaluation. No timeouts or manual repairs. Negative controls are separate.

## Medians across three runs

| Task | Stack | Passed | CLI time (s) | Files | Added + deleted lines | Input tokens | Output tokens |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| D | Vanilla | 3/3 | 74.610 | 3 | 117 | 16,969 | 3,427 |
| D | React | 3/3 | 61.985 | 2 | 89 | 16,911 | 2,859 |
| E | Vanilla | 3/3 | 98.404 | 3 | 146 | 18,015 | 4,730 |
| E | React | 3/3 | 99.563 | 4 | 140 | 17,819 | 4,800 |
| Repair | Vanilla | 3/3 | 15.698 | 1 | 2 | 19,189 | 595 |
| Repair | React | 3/3 | 20.474 | 1 | 2 | 18,790 | 844 |

The [complete table](table.json) includes six controls, 18 individual attempts, additions, deletions, cached tokens and medians.

## Checks and interpretation

**D · Multiple selection and bulk starring.** Both C controls passed B and C. The new check detected the missing selection feature in both. All six candidates passed 14 B, seven C and four D groups (25 total). Checks included selections hidden by filters, sorting, saved views, history and clearing selection on reload. React took less CLI time, changed fewer lines and used fewer output tokens in all three pairs.

**E · Title editing.** Neither control supported editing. All six solutions passed the previous 25 groups, five new ones and three healthy URL checks before fault injection. Checks covered duplicate and empty titles, cancellation, retry after storage failure, sorting, search, retaining stars, single-step undo and reload. React had a smaller diff in all three pairs. Vanilla finished sooner in pairs 1 and 2, React in pair 3. The CLI reported 11,136 cached input tokens for vanilla E3 and zero in the other 17 attempts. We retained all runs.

**Repair · Lost sort order.** In separate copies of the first healthy E pair, src/io.ts read order instead of sort. The model received the faulty source, symptom and expected behavior. Both controls failed C group 4 and the targeted reload check. B, D and E still passed. All six repairs passed 33/33 groups and replaced a single line in src/io.ts. After LF normalization the files matched the healthy E versions. The complete returned files contained 2,025 characters for vanilla and 2,848 for React. File length and response format affect token counts. We did not isolate diagnosis time.

## Method and limitations

Each stage used the first pair to pass on both sides, always pair 1. Repetitions shared each stage’s starting source. One seeded fault in common URL handling cannot establish general repairability.

Codex CLI 0.175.0, GPT-6.3 Astra Medium, ChatGPT sign-in, 300 seconds per arm. Each fresh process received its own source and the shared stage task. All 18 event logs showed one text response without tools or test feedback. Isolation covered inputs, sessions and tool use. CLI time includes startup through exit and excludes external evaluation. Responses contained entire changed files. Physical additions and deletions include blanks. These measurements do not estimate monetary or total development costs.

Windows x64, Node 26.13.1, npm 11.20.0, Python 3.15.2, Chrome 158.0.8127.89. Controls and candidates used separate copies of identical preinstalled dependencies.

[Reproduction](README.md) · [Protocol](protocol.md) · [Frozen hashes](frozen.json) · [Checks](checks.mjs) · [D results](D/results/) · [E results](E/results/) · [Repair results](fix/results/)
