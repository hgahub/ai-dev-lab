# Technical benchmark across stages A–E on Mac

**v0.1 · December 16, 2026 · Original design before implementation.** We knew the results of [Windows A/B](../SUMMARY.md), [C](../maintenance-pilot/SUMMARY.md), [D/E](../maintenance-pilot/follow-up/SUMMARY.md) and [Mac D](../maintenance-pilot/mac-d/README.md). Freeze inputs, order, questions and exclusion rules before viewing the new measurements. No model calls.

## 1. Questions and decision rules

Compare each pair of functionally matched versions of Field notes, a nine-record catalog. V is vanilla TypeScript and R is React + TypeScript. Repeated builds observe the same source. The primary endpoint is total compressed HTTP response body bytes for the first working view. A embeds data in JavaScript and B–E request JSON. JS alone can misrepresent A → B.

Secondary measures cover JS, application and configuration size, dependencies and warm production build duration. Passing the applicable tests is a condition for comparison. More checks do not imply proportionally greater complexity.

- Report both absolute values, G(s) = R(s) − V(s) and 100 × G(s) / V(s) for positive denominators. Use bytes on the primary chart. Small denominators magnify ratios.
- Report increments X(s) − X(s−1), gap changes G(s) − G(s−1), G(E) − G(A) and the separate B–E change for consistent data delivery.
- A gap narrows only if its absolute magnitude falls. Require all four transitions for a claim about every step. Report adjacent states at sign changes. Do not extrapolate a crossover.
- Analyze build time in block pairs. Do not combine bytes, lines and time into a score or infer economic break-even.

## 2. Inputs and provenance

Use Git commit 5427a121340aac5f342798561ac55dff1b3a8ad6 for source and tests. Version the new runner separately. Paths are relative to the article. P means maintenance-pilot, F means P/follow-up and X means vanilla-typescript or react-typescript. Plus means overlay by relative path on a fresh copy.

| Stage | Feature | Main source | Required check |
|---|---|---|---|
| A | Embedded search and filtering | baseline/X | [A archive](../evidence/baseline.json) |
| B | Async loading, URL, retry | demos/X | [B archive](../evidence/maintenance.json), [C inputs](../maintenance-pilot/manifest.json) |
| C | Sorting and saved views | P/snapshots/X + P/runs/pair1/X/files | [D inputs](../maintenance-pilot/follow-up/D/manifest.json) |
| D | Selection and bulk starring | F/D/snapshots/X + F/D/runs/pair1/X/files | [E inputs](../maintenance-pilot/follow-up/E/manifest.json) |
| E | Editing, validation, persistence and undo | F/E/snapshots/X + F/E/runs/pair1/X/files | [E results](../maintenance-pilot/follow-up/E/results/) and healthy URL behavior |

Windows advanced the first pair passing on both sides, always pair 1. Keep this path regardless of results. Mac D was never the parent of archived E. Neither the intentionally broken fix input nor the repaired output replaces E.

### Required sensitivity check

Overlay Windows pairs 2 and 3 independently on the appropriate C, D or E parent. Each of the 12 additional projects gets the same inventories, type checking, one production build, functional checks and three fresh loads outside the timed blocks. Run C, D, E after the main series, R–V for pair 2 and V–R for pair 3. Show all three size and line gaps per stage, ranges and sign agreement. Flag directions that depend on the implementation. These siblings share a parent. Analyze Mac D 003/004 separately.

### Source integrity

Materialize tracked files outside the repo. Exclude local dependencies, builds, caches and results. Keep the archive read-only. Sort relative paths, normalize UTF-8 CRLF to LF and hash with SHA-256. Stop on unexpected files, path collisions, links, deletion or digest mismatch. Check full inputs, [frozen tests](../maintenance-pilot/follow-up/frozen.json), phase manifests, archived passes and available overlay hashes. Use the reference Git tree for C overlays. Freeze all assembled files before installing.

Verify the order and fields of the [nine original records](../protocol.md) in src/catalog.json for A and public/catalog.json otherwise. Compare package.json, lockfiles and tsconfig within stacks and inventory JSX, type and React differences across stacks. No refactoring, formatting or optimization. Investigate discrepancies without swapping pairs. Recheck sources at completion.

## 3. Environment and preflight

Target the [previous Mac environment](../maintenance-pilot/mac-d/evidence/mac-d-004/environment.json), Apple M2 Pro, ARM64, 16 GiB, macOS 27.2.1, Node 22.21.0, npm 11.17.0, Chrome 159.0.8154.59 and Playwright Core 1.66.0. Record actual versions before launch, including V8, zlib, Vite, TypeScript, React and React DOM. Record OS build, cores, RAM, locale, time zone, file system, power mode, browser flags and runner hashes. Recheck before each timed block and at completion. Separate series on version changes.

Use AC power, disable low power mode and avoid concurrent work. Log power, load and available thermal readings. Install each project and lab separately using `npm ci --ignore-scripts --no-audit --no-fund`. Exclude installation time. Use short IDs at equal directory depth on one local volume. Restrict offline builds to their own project, tools and required system paths.

Synthetic checks cover compression, HTML inclusion, JSON requests, counting duplicates twice and rejecting bad byte counts. Both [broken URL controls](../maintenance-pilot/follow-up/fix/snapshots/) must fail on lost sort order in isolated workspaces and profiles. A passing negative control blocks collection.

## 4. Functional comparability

Require successful npm run typecheck and npm run build separately. The main build serves as warm-up. Test production output with fresh browser state. Required passing groups are A 8, B 14, C 21 (B + 7), D 25 (C + 4), E 33 (D + 5 editing and 3 healthy URL checks).

Run [A/B](../lab/browser.mjs) without the async extension for A. Use the same [Mac keyboard adapter](../maintenance-pilot/mac-d/keyboard.mjs) for A/B and [C](../maintenance-pilot/views.mjs), selecting by W, T and H instead of arrows. Keep [D, E and URL tests](../maintenance-pilot/follow-up/checks.mjs) unchanged. Run fix checks on healthy E. Check suite statuses and counts. Keep failed observations but exclude those pairs from matched comparisons. Retain earlier requirements as features grow.

## 5. Initial payload

Extend the [original server](../lab/browser.mjs) to log all responses independently of functional tests. Historical browser.sent spans multiple navigations.

1. Serve only the project dist over local HTTP/1.1 at 127.0.0.1 with consistent MIME types, individual gzip level 6 and Cache-Control no-store. Start at / without query or fragment.
2. Use identical headless Chrome, 1280 × 800 CSS pixels, DPR 1, fixed locale and time zone. Three rounds with empty independent contexts and service workers blocked. Follow the first three build block orders for main projects and repeat the alternative order.
3. Start a fresh log per load. Require document load, all nine rows in order, correct count and 1,000 ms of quiet after the last completed request, within 30 s. No clicks, reloads or extra navigations. Later requests are outside scope.
4. Save path, status, type, raw and compressed body lengths and raw hash. Match the document via Navigation Timing and resources via Resource Timing. Match every occurrence, including duplicates.
5. Sum encodedBodySize including HTML. Report HTML, JS, CSS, JSON, other, request count, decodedBodySize and transferSize separately. Transfer estimates include overhead.
6. Reject unexpected errors, redirects, cache hits, external requests, missing entries, byte discrepancies, page errors and invalid starting states. Require identical response sets and sizes across three loads. Investigate differences before reporting.

List all dist files including unrequested assets. Local gzip sizes cannot estimate real load times.

## 6. Warm builds

Extend the [original six samples](../lab/measure.mjs) to ten so every stage occupies every position twice. Install and type-check all main projects before timing. Warm each once in first-block order, recording time separately. Close test browsers before timing. Let Vite clean dist normally. No manual deletion, OS cache flushing, development servers, watchers or parallel work.

Use the same Node process and monotonic clock around each fresh Node + npm CLI run build child through exit, with identical output handling. Include startup and dist writes. Exclude hashing, logging, installation, type checking and browser tests. Keep each V/R pair adjacent. The last five blocks reverse the first five stage and stack orders.

| Block | 1. | 2. | 3. | 4. | 5. | Within pair |
|---|---|---|---|---|---|---|
| 1 | A | B | E | C | D | V–R |
| 2 | B | C | A | D | E | R–V |
| 3 | C | D | B | E | A | V–R |
| 4 | D | E | C | A | B | R–V |
| 5 | E | A | D | B | C | V–R |
| 6 | D | C | E | B | A | R–V |
| 7 | E | D | A | C | B | V–R |
| 8 | A | E | B | D | C | R–V |
| 9 | B | A | C | E | D | V–R |
| 10 | C | B | D | A | E | R–V |

Each stack leads five times per stage. Every directed transition occurs twice within blocks. Thermal and cache effects can remain. Compare every raw dist SHA-256 by path with warm-up. Preserve divergent variants and flag nondeterminism. Withhold a representative size until resolved.

Show all samples, medians, extrema and median absolute deviations. Per stage show the median of ten paired R − V differences, signs and results by starting stack. Flag reversals.

## 7. Source and dependencies

Count nonblank physical lines after LF normalization and trimming, including comments. Report index.html, TS/TSX and CSS separately. Apply the same rule to package.json and tsconfig.json. Show application totals with and without configuration and normalized UTF-8 bytes. Exclude catalog data, locks, README files, generated output, external tests and lab. Resolve unknown types before counting.

Inventory installed locations from node_modules/.package-lock.json packages. Exclude the root, lab and uninstalled platform packages. Count shared locations once and nested copies separately. Use dev flags and root declaration paths for development/runtime and direct/transitive classification. Report relative path, name, version and distinct name/version combinations.

Net size changes differ from pilot additions plus deletions including blanks. C–E prohibited dependency changes, making a stable inventory an expected control. Package counts do not measure executed modules or security.

## 8. Failure handling and traceability

Predeclare all samples in a new private directory with ID, stage, arm, parent pair, block, position, order, status and failure category even for missing observations. Allow 60 s each for type checking and building, 180 s per suite without extending internal limits. Terminate the process group on timeout and mark it without inventing a duration.

Keep application failures and slow samples. Suspend on sleep, crashes, version drift or logging interruption. Flag uncertainty. Start a separate series after environment or runner changes. A confirmed interrupted block may be replaced once in full under identical restored conditions with a separate ID and both logs. Only original complete blocks enter the main comparison. Show replacements separately for sensitivity.

Report planned and actual denominators and lost pairs. Timing needs two successful builds in the same block. Incomplete stages cannot establish a full trend. Recompute tables offline from file lists, hashes, schedule, execution order, tests, per-request bytes and raw times. Remove private diagnostics before publication.

## 9. Article outputs

Report provenance, test outcomes and exclusions for all projects. Plot five paired payloads by content type on a common zero-based scale. Tabulate small values, requests, gaps and increments. Compare historical Windows JS only. Show source and dependency inventories, variation across C–E siblings and paired build points without pooling platforms. Stages are categorical. One small app, related code, one Mac, one browser channel and fixed compression cannot determine interaction latency, memory, accessibility, human effort or AI cost.

Planned totals are ten main projects, ten warm-ups, 100 timed builds, twelve alternative builds, 22 functional evaluations and 66 separate first loads. Synthetic and negative controls are additional.
