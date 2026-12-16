# 001 · Measurement record

Run date 2026-12-16. The same nine records, native controls, CSS and filter logic
were used in each pair. A embeds the catalog. B fetches it and adds URL restoration,
a loading state, a failure alert and keyboard retry. React includes React DOM and
automatic JSX. Neither stack uses a Vite framework plugin.

## Observations

| Phase and stack | Initial JS gzip B | Decoded JS B | Chrome transferSize B | App lines | Config lines | Median build ms | Browser groups |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A Vanilla | 780 | 1,681 | 1,080 | 139 | 33 | 432.50 | 8/8 |
| A React | 67,982 | 219,927 | 68,282 | 139 | 40 | 499.25 | 8/8 |
| B Vanilla | 990 | 2,153 | 1,290 | 193 | 33 | 503.35 | 14/14 |
| B React | 68,215 | 220,444 | 68,515 | 186 | 40 | 558.50 | 14/14 |

For B, the initial React script carried **67,225 additional gzip body bytes**.
The app grew by 54 nonblank lines in Vanilla and 47 in React. Including configuration,
both B projects total 226 lines. These are net source counts, sensitive to formatting.
They do not measure the effort to implement or review a change.

Each load requested one JS file. The primary byte count is the browser's
`encodedBodySize` on a fresh context, matched to the gzip level 6 HTTP response.
Chrome's `transferSize` includes estimated overhead. HTML, CSS and the B JSON request
are outside this JS measure. In the JSON records, `browser.scripts` is the first
navigation and `browser.sent` covers the entire server session, including five later
B navigations. Use `browser.gzipBytes` for the initial payload. A and B have different
data delivery paths, so the change in JS bytes does not describe total traffic.

| Installed package locations, both phases | Runtime direct | Runtime transitive | Dev direct | Dev transitive |
| --- | ---: | ---: | ---: | ---: |
| Vanilla | 0 | 0 | 2 | 16 |
| React | 2 | 1 | 4 | 17 |

React and React DOM bring in scheduler. The additional dev packages are the two
React type packages and csstype. Platform-specific packages reflect this Windows
installation. Each phase JSON includes the exact package lists and file counts.

## Execution

All four standalone projects passed typecheck and every build. The common browser
suite passed the baseline interactions and the B extensions, including a held
request, an injected HTTP 503 and a retry against the real file. [Preview checks](evidence/preview.json)
also opened all four projects using the documented Vite preview command.

| Build ms | Warmup excluded | Six samples in project order |
| --- | ---: | --- |
| A Vanilla | 996.1 | 557.3, 430.4, 416.4, 434.6, 465.0, 410.1 |
| A React | 926.8 | 515.4, 581.9, 446.1, 561.5, 483.1, 459.8 |
| B Vanilla | 938.4 | 544.9, 501.5, 520.4, 487.1, 473.1, 505.2 |
| B React | 1629.3 | 918.0, 554.9, 544.7, 546.0, 562.1, 572.6 |

The runner alternates pair order. Times include npm and process startup. Typecheck
runs separately. The six warm samples overlap within each phase, and the 918 ms B
React sample is retained. One workstation and a small sample do not establish a
general build-speed difference. There is no runtime speed, user latency, full
accessibility, or multi-browser measurement.

**Agent editing cost was not measured.** Both implementations came from one session.
There were no matched isolated runs or reliable per-edit usage figures. No paid
benchmark ran. The [HGA reports](evidence/hga/README.md) cover the B source snapshots
separately. They share the same check statuses, with limited coverage and synthetic history.

## Reproduce from the repository root

The recorded system ran Windows x64 10.0.26300, AMD Ryzen AI 9 HX PRO 470, 24 logical CPUs,
31.3 GiB RAM, Node 26.13.1, npm 11.20.0, Vite 8.4.4, TypeScript 7.0.2, React and
React DOM 19.3.1, playwright-core 1.66.0 and locally installed Chrome 158.0.8127.89.
The runner expects the Chrome stable channel already installed. No browser download
is part of npm ci. Keep loopback port 4173 available for the preview check.

```powershell
Set-Location articles/001-frameworks-in-the-ai-era
node lab/verify.mjs
foreach ($project in 'lab','baseline/vanilla-typescript','baseline/react-typescript','demos/vanilla-typescript','demos/react-typescript') {
  Push-Location $project
  npm.cmd ci --ignore-scripts --no-audit --no-fund
  if ($LASTEXITCODE) { throw "Install failed in $project" }
  Pop-Location
}
Push-Location lab
npm.cmd run measure -- baseline
npm.cmd run measure -- maintenance
Pop-Location
node lab/preview.mjs
node lab/verify.mjs --replay
```

The runner invokes `npm run typecheck` and `npm run build` in each project's directory.
On other platforms use npm in place of npm.cmd. The last check compares the new
non-timing results against the originals and expects the same platform, package tree,
browser behavior and compression. Inspect differences when using another environment.
Reruns write under ignored `.replay/`. Each standalone README gives manual commands.

See the [protocol](protocol.md), [baseline evidence](evidence/baseline.json),
[maintenance evidence](evidence/maintenance.json) and [run notes](evidence/run-notes.json)
for the fixture, exact versions, command exits, order, normalized SHA-256 hashes,
setup limitations, preview startup retry and offline verification correction.
