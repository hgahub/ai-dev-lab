# HGA App Review · separate local observation

| Maintenance snapshot | Interactive report | Records |
| --- | --- | --- |
| Vanilla | [HTML](vanilla-typescript.html) | [JSON](vanilla-typescript.json) |
| React | [HTML](react-typescript.html) | [JSON](react-typescript.json) |

HGA 1.5.0 ran in generic, strict, English, no-tools mode on each B demo.
Both reports passed validation and had the same check statuses. Each has 43 records,
32 of 41 scored checks assessed (22 passed, 10 failed), plus two informational checks.
The generic catalog covers independent repositories. Interpret its observations in that context.

| Dimension | Both reports | Assessed / applicable |
| --- | --- | ---: |
| Architecture | Partial | 3/4 |
| Security | Needs attention | 4/6 |
| Functionality | Needs attention | 2/4 |
| Hidden functions | OK | 4/4 |
| Competitors | OK | 1/1 |
| Performance | Needs attention | 2/4 |
| Reliability | Needs attention | 3/3 |
| Privacy | OK | 3/3 |
| Support | Needs attention | 5/6 |
| Hidden costs | Partial | 2/3 |
| Exit | Needs attention | 3/3 |

**Context for the findings.** The one high-severity failure in each snapshot is
the absence of a license. The owner would need to choose one before redistribution
under a specified license. No critical check failed. The external test and benchmark
harness lives outside each snapshot. A standalone distribution could include those
checks and wire them into CI. Both lack an exact runtime pin, a security policy,
contributor guidance, a changelog and agent instructions. Those belong at the
appropriate project scope if the demos become maintained releases. Each synthetic
history has one author by construction. Real maintainer coverage cannot be inferred.

The application review did not run build/test commands, benchmarks or market searches.
It detected the build command in each package. Actual build and browser evidence lives
in the parent directory. The optional inventory, secret and vulnerability analyzers
were deliberately skipped. Installed dependency licenses were unavailable in source-only
snapshots. No agent file was available to compare commands. The review gives no
security assurance. Agent judgments include source references and may vary by reviewer.

## Replay the local assessment

From the experiment directory, with Python 3, Git and an existing copy of the
[HGA plugin](https://github.com/hgahub/hga-plugins), pass the path to its
`plugins/hga/skills/app-review` directory. The recorded versions and tool file hashes
are in [run-notes.json](../run-notes.json). For the sibling checkout layout use

```powershell
py -3 -B lab/snapshot_review.py ../../../hga-plugins/plugins/hga/skills/app-review
```

The [helper](../../lab/snapshot_review.py) checks the source hashes against the saved
B inputs, exports LF-normalized files to disposable Git repositories and creates
one artificial commit in each with a fixed identity and date. The report IDs are
those temporary commits. The lab repository has no such commits. The helper reuses
the recorded manual assessments, runs the plugin's scan, commands listing, assemble,
validate, local report writer and levels steps, verifies each checkout and saves only
HTML and JSON under `.replay/hga/`. No remote, account or profile setup is involved.
Timestamps and snapshot fingerprints may differ. These local reports are unsigned.
