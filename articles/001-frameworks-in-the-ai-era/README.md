# 001 · When Is a Framework Still Worth It in the AI Era?

This directory contains an experiment with a nine-record notebook. Search for
`night`, select Water and reset. Phase B adds shareable filters, loading feedback
and recovery from a failed request.

| Phase | Vanilla TypeScript | React TypeScript | Measurement |
| --- | --- | --- | --- |
| A · bundled data | [Run A](baseline/vanilla-typescript/README.md) | [Run A](baseline/react-typescript/README.md) | [Baseline JSON](evidence/baseline.json) |
| B · async and URL state | [Run B](demos/vanilla-typescript/README.md) | [Run B](demos/react-typescript/README.md) | [Maintenance JSON](evidence/maintenance.json) |

Each cell links to an independent project with its own lockfile. No source imports
cross project boundaries. Use the README in the selected directory for interactive use.

- [Frozen requirements, fixture and counting rules](protocol.md)
- [Measured results and reproduction commands](SUMMARY.md)
- [External browser checks](lab/browser.mjs) and [measurement runner](lab/measure.mjs)
- [Reader preview results](evidence/preview.json) and [run notes](evidence/run-notes.json)
- [Separate local HGA assessment](evidence/hga/README.md)

From this directory, `node lab/verify.mjs` checks the saved input hashes, recorded
build exits and medians, JS byte counts and preview results without installing dependencies.
Use the reproduction commands for a live run.

## Follow-up experiments

- [Saved views](maintenance-pilot/SUMMARY.md) and [Windows maintenance and repair](maintenance-pilot/follow-up/SUMMARY.md)
- [Mac D results](maintenance-pilot/mac-d/evidence/mac-d-004/SUMMARY.md) and [runner, protocol and offline verification](maintenance-pilot/mac-d/README.md)
- [Earlier Mac series](maintenance-pilot/mac-d/evidence/mac-d-003/SUMMARY.md) with six invalid iterative outputs retained separately

All 12 solutions in the corrected Mac series passed 25 check groups each.
The iterative runs used targeted edits and passed their first development check.
This comparison cannot isolate the effect of feedback after a failed test.

## A–E technical benchmark on Mac

The [v0.1 runner](mac-a-e/README.md) rebuilt the archived Windows implementations on one Mac.
No model generated new solutions. All 10 primary and 12 alternative projects passed their
stage-specific checks. Both negative controls exposed the seeded URL regression.
The series includes 100 timed builds and 66 first loads.

On the primary path, the extra gzipped response body bytes for React fell from 67,035 at A
to 66,572 at E. The ratio fell much faster because the native version started small.
At E the React project contained 517 nonblank application and configuration lines versus
601 for native TypeScript. These figures do not establish user-perceived speed, developer
effort or an economic break-even point. The variants share earlier code.

[Results](mac-a-e/evidence/mac-a-e-002/SUMMARY.md) · [Chart](mac-a-e/evidence/mac-a-e-002/comparison.svg) · [Interpretation and limitations](mac-a-e/evidence/mac-a-e-002/article-review.md)

## First-time and returning visitors on Mac

All 1,152 scheduled visits completed the same task from navigation to the first correct search result.
In stage E, with a 1.6 Mbit/s downlink, 150 ms target RTT and 4× CPU slowdown, the median paired
React minus native gap was 379.5 ms on first visits and 70.85 ms on return visits.
On the faster profile without CPU throttling, the gaps were 28.1 and 29.5 ms.
Most of the difference arose before typing. The task measures browser behavior under controlled conditions.
It cannot establish how much delay people notice.

We excluded 13 observations from an interrupted session and repeated that session in full.
Chrome updated before the sixth session, which passed a separate preflight.
The first five sessions on the same Chrome version yielded gaps of 379.5 and 68.0 ms on the constrained E profile.
Treat the combined results as descriptive. See the [recovery record](mac-user-impact/recovery/README.md).

[Results](mac-user-impact/evidence/mac-user-impact-003/SUMMARY.md) · [Chart](mac-user-impact/evidence/mac-user-impact-003/comparison.svg) · [Interpretation](mac-user-impact/evidence/mac-user-impact-003/article-review.md) · [Protocol, runner and verification](mac-user-impact/README.md)

## Verifying the English edition

The English edition retains the original JSON measurements and hashes. The
[translation manifest](archive-hashes.json) pairs SHA-256 digests of the original
files at commit `3b3baa7650f78b376d2ab337f479ba141119b8f2` with the reviewed
English versions. Archived runner checks require an exact match to the listed
English file before comparing its historical digest. The public verifiers also
regenerate the English tables and charts from the recorded observations.

From this directory, run `node mac-a-e/verify-evidence.mjs` and
`node mac-user-impact/evidence/verify.mjs`. For the original private recovery
procedures, use the measurement commit and its private series directories.
New runs record the current runner hashes.
