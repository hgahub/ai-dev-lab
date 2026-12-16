# 001 · Frozen protocol

Recorded before either baseline build or browser run. Each result stores the SHA-256 of this file.
One implementation per stack, one authoring session. No article or preregistered winner.

## A · Starting task

Build an English, responsive, searchable notebook with the nine synthetic records below in source order.
Use the same HTML semantics, CSS, Vite defaults, strict TypeScript and native controls.
Use React and React DOM with automatic JSX only on the React side. Bundle the data for A.

1. At /, show Field notes, a labelled Search searchbox, Topic combobox (All topics, Sky,
   Water, Land), Reset button, polite status with result count, and a named Notes list.
   Each list item shows its title and topic. All nine initially.
2. Live title substring matching ignores outer whitespace and case. Combine topic by AND.
   "  NiGHt " gives Night clouds and Night tides, then Water gives Night tides.
   Land alone gives Pine trails, Dune trails, Moss atlas.
3. No matches gives an explicit message, count zero and no items. Reset clears both controls,
   restores nine and focuses Search. Tab from Search reaches Topic then Reset. Support native
   keyboard selection and activation. No page exceptions. At 360 px no horizontal overflow.

## B · Same maintenance request for both

Keep A's user-visible requirements. Fetch the same JSON asynchronously from /catalog.json.
Show polite loading feedback, a visible alert and keyboard-accessible Retry on HTTP failure.
Test by holding the first request, returning 503, then allowing the real file. A retry preserves
the filters, restores results and returns focus to Search. Do not add a failure switch to the app.

Restore q and topic on direct load and reload. Unknown topics mean All topics. Update the current
URL on input via replaceState, encode reserved characters, omit defaults, preserve other parameters
and the fragment. Reset also clears filter parameters. No per-keystroke history, routing or persistence
beyond the URL required. No manual screen reader or full WCAG assessment.

## Inputs

```json
[
  {
    "title": "Cloud atlas",
    "topic": "Sky"
  },
  {
    "title": "Tidal pools",
    "topic": "Water"
  },
  {
    "title": "Pine trails",
    "topic": "Land"
  },
  {
    "title": "Night clouds",
    "topic": "Sky"
  },
  {
    "title": "River stones",
    "topic": "Water"
  },
  {
    "title": "Dune trails",
    "topic": "Land"
  },
  {
    "title": "Night tides",
    "topic": "Water"
  },
  {
    "title": "Lunar phases",
    "topic": "Sky"
  },
  {
    "title": "Moss atlas",
    "topic": "Land"
  }
]
```

## Measurement rules

- Take separate source snapshots and JSON results for A and B. Use one host, local npm ci from
  each lock, the same browser, and one external Playwright suite on production builds.
  Exclude lab dependencies. Check typecheck and build separately. Also exercise the published
  local preview command as a reader. Keep failures and exclusions in the run notes.
- For each phase, run npm run build (vite build) once per project to warm up, then six times
  each, sequentially alternating pair order, vanilla first in pair one. Measure elapsed wall
  milliseconds including npm and process startup, default output cleanup and write. Exclude
  install, typecheck and browser. Report all samples and median (mean of central two), no
  outlier removal. Warm filesystem, no forced OS cache flush.
- Serve dist over loopback HTTP with gzip level 6 and no-store. Fresh browser context at /
  without interception, wait for the full initial list and network idle. Record every JS
  response using Resource Timing encodedBodySize (gzip body, **primary**), decodedBodySize
  and transferSize (browser estimate including overhead), check against server body lengths.
  Exclude HTML, styles, async JSON and subsequent interactions. No inference about latency.
- Count installed package locations in npm's node_modules/.package-lock.json, excluding the root,
  absent platform packages and lab. A package marked dev is dev-only, otherwise runtime
  (shared packages count once as runtime). Direct if its root location matches the corresponding
  manifest declaration, transitive otherwise. Count distinct nested copies separately.
- Count nonblank physical lines after LF normalization. Application = HTML, TS/TSX, CSS.
  Configuration = package.json and tsconfig.json. Report by file and category. Exclude fixture,
  generated files, locks, docs and measurement code. Changes in totals are net, not edit effort.
- No cost or speed claim about AI editing without isolated, matched native runs and reliable
  usage data. No paid benchmark. If locally available, use HGA App Review separately on the two
  B source snapshots (generic, strict, no analyzers, no web, no command receipts). Synthetic
  snapshot history and repository hygiene findings are not product or framework comparisons.
