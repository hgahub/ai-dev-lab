# Field notes · React + TypeScript

A standalone, synthetic natural history catalog for comparing two implementations of
the same small UI. It is a local teaching demo. No account, service or database is needed.

Use Node 26 and npm 11. In this directory run

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open http://127.0.0.1:4173/ and stop with Ctrl+C. For development run `npm run dev`.
Only run one preview on this port at a time. Serve at the origin root.

Search titles for "night" and choose Water to see Night tides. Reset clears both
filters. Tab moves through the controls. Open [this filtered view](http://127.0.0.1:4173/?q=night&topic=Water)
or reload to restore the current filters. Search text is visible in the URL, so use
synthetic terms. The app fetches the nine records from the same origin at
`/catalog.json` (source `public/catalog.json`). Use Retry if loading fails.

This example lets developers study the maintenance change against the matching
baseline. The external acceptance suite lives in the article's lab directory.
