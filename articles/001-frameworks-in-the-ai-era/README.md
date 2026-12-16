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
- [Mac D results](maintenance-pilot/mac-d/evidence/mac-d-004/SUMMARY.md) and [runner, protocol and offline verification](maintenance-pilot/mac-d/README.md) (Hungarian)
- [Earlier Mac series](maintenance-pilot/mac-d/evidence/mac-d-003/SUMMARY.md) with six invalid iterative outputs retained separately

All 12 solutions in the corrected Mac series passed 25 check groups each.
The iterative runs used targeted edits and passed their first development check.
This comparison cannot isolate the effect of feedback after a failed test.
