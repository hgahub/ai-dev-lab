# Field notes · When can a visitor use the catalog?

**v0.1 · December 17, 2026 · Study design.** Freeze the protocol, implementation, inputs and order with versions and SHA-256 digests before collection. Changes required by preflight receive a new version.

## 1. Scope and questions

The [earlier Mac benchmark](../mac-a-e/evidence/mac-a-e-002/article-review.md) measured first-load compressed bodies of 4,683 and 71,255 bytes for E1. The 66,572-byte difference alone cannot predict waiting time. Measure when a complete catalog becomes available and when a real search produces a correct result.

The automated browser task cannot establish perceived speed, comprehension, abandonment or traffic mix. All ten projects are versions of one app.

**Primary comparison.** E1 on the constrained network with 4× CPU slowdown. Measure paired React minus vanilla time from navigation to the first correct result, separately on first and return visits. E has the most features. This deliberately sensitive profile has unknown prevalence. Report both visits even if rankings reverse.

**Secondary questions.** How does the gap change on return? How much appears before search and after input? What happens on a faster unthrottled profile and across A–D? Do not combine profiles, stages and visits into a single ranking. Positive differences mean more milliseconds or bytes for React.

## 2. Inputs

Use the first Windows pairs A1V/R through E1V/R from the [technical protocol](../mac-a-e/protocol.md). V is vanilla TypeScript and R is React + TypeScript. Application sources come from 5427a121340aac5f342798561ac55dff1b3a8ad6. The [002 reference](../mac-a-e/evidence/mac-a-e-002/records.json) comes from bf494329d5f9a0ed203d3da5edd1416a5d0cbd73.

Verify archived inputs and reports offline. Build ten production outputs once or reuse unchanged local 002 artifacts. Require matching sources, file lists, raw hashes, raw and gzip-6 sizes, [nine records](../protocol.md) and MIME types. Stop on mismatch. Exclude installation and builds from timing.

Run the earlier 8/14/21/25/33 groups per stage on separate profiles. Never substitute failed projects. No custom ready flag, preload, artificial wait, markup change or optimization in the applications. Use the same external observer.

A embeds data in JavaScript. B–E request JSON after JavaScript starts. Report B–E separately because A → B changes architecture. Exclude C–E alternatives, Mac D pilot solutions and Windows durations.

## 3. Visits and HTTP serving

The sampling unit is one V/R pair for a stage and profile within a block. Each stack gets its own previously nonexistent persistent Chrome directory for exactly two launches. Keep server, port, origin, paths, bodies and header rules unchanged within the pair.

| Condition | H · First visit | T · Return visit |
|---|---|---|
| Process | Fresh process and empty profile | Fresh process after clean shutdown, same profile |
| Entry | Direct foreground navigation to / | Same, without query, history or session restore |
| State | Empty application storage | Profile after the first search, no further edits |
| Task | Nine records then search | Same task |

Start timing at navigation. Exclude browser startup. Start with a blank tab and wait one second after control setup. Observe two seconds after the result, close the app tab, leave a blank tab and shut down cleanly. Confirm process exit. Wait five seconds before relaunch and log the actual gap. No reload, back navigation, retained JavaScript, shared connection or BFCache. Require a fresh document, navigate type, pageshow.persisted false and default state. Do not reopen the filtered URL or clear storage. This models a short same-version return. Disk HTTP cache, code cache and other profile effects may coexist.

Serve local HTTP/1.1 at 127.0.0.1 from memory with precompressed gzip-6 bodies. Use one fixed origin for both stacks, serial project selection and normal concurrent requests within each project. Match MIME, Content-Length, CSP and connections. Permit only listed assets. Block external communication at browser and network boundaries. No TLS, DNS delay, CDN, service workers or development server.

| Resource | Policy | H | Expected T |
|---|---|---|---|
| / and B–E catalog.json | no-cache, strong ETag over compressed content | 200 with body | Matching If-None-Match yields 304 without body |
| Content-hashed JS and CSS | public, max-age=31536000, immutable | 200 with body | Local hit without server request |

Include ETag and cache headers on 304. Unconditional GET always returns 200. Reserve the [old no-store policy](../mac-a-e/browser.mjs) for negative controls. Never disable HTTP cache, intercept requests or randomize URLs. [Playwright routing](https://playwright.dev/docs/api/class-browsercontext#browser-context-route) disables HTTP caching.

Reconcile server logs, browser network events and Navigation/Resource Timing per request. Distinguish 200, 304, confirmed local and unknown. Trust the server for 304 because the browser may merge responses. Local hits require confirmed use, cache evidence and no server request. Zero transferSize alone is insufficient. Report transmitted compressed body bytes separately from browser transfer estimates. A 304 still costs a round trip.

Classify T by history. Keep cache misses in the main analysis. Separately show pairs meeting cache expectations. If at least two T visits in a block show unexpected JS/CSS behavior, repeat cache controls on a separate profile before continuing. On failure mark the block as infrastructure failure. Investigate without selecting fast hits. H always precedes T. A randomized cache experiment would be needed to isolate caching.

## 4. Task clock

Install the same passive observer before app scripts. Use monotonic time relative to performance.timeOrigin with navigation at zero. Never subtract server or Node timestamps from browser timestamps. Buffer events locally. Avoid console streams, video, screenshots and continuous remote polling during timing.

1. **Catalog.** Require a visible focused document. Search must be empty, enabled, editable, in view and clickable at its center. Topic must be at its default. Require all nine titles and topics in original order in Notes and the “9 notes” status. The first row and status must be visible and unobscured with CSS applied. The entire list need not fit. Reject loading and visible errors.
2. **Frame estimate.** Coalesce DOM mutations. Check the candidate in two consecutive requestAnimationFrame callbacks, resetting on loss. Record both times and their separation. Use performance.now() in the second callback as T_list. Apply the same rule to the result. [requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) runs before repaint. This estimates stable renderable state without proving pixel presentation. Avoid per-row work on each mutation.
3. **Input.** Immediately on T_list send one browser-level click at the field center and one lowercase m. No forced focus, fill, assignment, synthetic DOM event, thinking delay, retry or hidden locator wait. Capture trusted pointerdown, keydown and input events, their timestamps and handler starts. Require actual focus.
4. **Success.** Require m, exactly one visible Moss atlas result with Land, and visible “1 note” status. In B–E check q=m at the end. Use the second matching frame as T_result. Treat a reversal or incorrect result in the next two seconds as unstable failure. Exclude that observation window from success time.
5. **Deadlines.** Allow 15,000 ms from navigation for T_list and 20,000 ms for T_result. Lost clicks or characters fail without retry. A 30 s external watchdog protects the controller. A frozen app alone does not establish infrastructure failure.

Primary time T_result includes standardized interaction. T_list alone cannot establish working handlers. Record pointerdown − T_list for controller delay, keydown − pointerdown for focus and dispatch, and T_result − keydown for search response. Collect TTFB, FCP and the last LCP candidate before input with element type and missing counts. Validate event clocks beforehand. Do not subtract overhead or add component medians. Early input may truncate LCP observation. A single scripted search cannot establish [INP](https://web.dev/articles/inp) or a human perception threshold. Typing before the list loads is outside scope.

## 5. Environment and profiles

Use the reference M2 Pro, 16 GiB, AC power and no low-power mode. Freeze macOS, Node, zlib, Playwright Core, stable Chrome, runner and flags. Headless Chrome, 1280 × 800 CSS pixels, DPR 1, en-US, UTC, identical fonts, no extensions. One controller and active tab. Keep the host awake without competing builds or studies. Record load, power, thermal state and frame intervals per block. Unknown thermal state stays unknown.

| Code | Down / up Mbit/s | Target RTT | CPU | Stages |
|---|---|---:|---:|---|
| G1 | 40 / 10 | 20 ms | 1× | A–E |
| K4 | 1.6 / 0.75 | 150 ms | 4× | A–E |
| G4 | 40 / 10 | 20 ms | 4× | E |
| K1 | 1.6 / 0.75 | 150 ms | 1× | E |

These are synthetic profiles. K4 does not represent a physical phone. Only E has a full 2 × 2 design separating CPU from network profile. Bandwidth and RTT change together. A–D cannot separate CPU and network effects.

Configure Chrome DevTools Protocol network and CPU emulation on the blank page before each navigation. Apply the target extra round trip once. Convert decimal Mbit/s to bytes/s by multiplying by 1,000,000 and dividing by eight. Use no packet loss and a shared concurrent transfer budget. Record commands, settings and calibration. No extra server delay. A cache hit must not incur network latency. If emulation fails this requirement, revise the protocol and repeat preflight. Report actual CPU slowdown separately from its setting.

## 6. Preflight and controls

Authorize preflight separately. Exclude all controls and warm-ups from collection. Apply symmetric criteria. Log causes and stop on failed mandatory controls.

1. **Calibration.** Independent synthetic page, five repetitions per profile. On a warm connection the empty response median increase over unthrottled baseline must match target within max(5 ms, 20%). Estimate throughput from the difference between uncompressed 64 and 512 KiB bodies of the same type. Require ±20% individually and for aggregate throughput of two parallel 512 KiB responses from first to last data. Test upload with the same size difference via dedicated POST. For identical warmed main-thread work and checksum require a median 4×/1× ratio between 3 and 5. Isolate calibration profiles.
2. **Positive cache.** Two real launches with unchanged static content and revalidated JSON. Confirm 200 → local and 200 → 304. At equal CPU, the median access time for the same small cached asset must differ by at most 20 ms across G and K in five trials.
3. **Negative cache.** Separate no-store profile. Require full 200 responses again on return. Detect absent reuse and classify incomplete replay logs as unknown.
4. **Negative usability.** An enabled inert search with nine valid rows must reach T_list only. Reject the wrong title despite the right count. Flag a transient correct result that reverts. Never modify measured apps.
5. **Observer bias.** Insert a 500 ms delay before the correct list and separately before the result. Require the corresponding segment median shift within ±50 ms across five pairs. Check driver delay on an immediately ready page. For E1V and E1R on both main profiles, alternate full and minimal observers over five diagnostic pairs. Minimal collects navigation and FCP only. Withhold input through FCP on both. Investigate any absolute median paired FCP shift over 20 ms before proceeding. This does not exclude subsequent DOM observation costs.
6. **Rehearsal.** One pair in all twelve cells with both visits. Inspect visibility, focus and result using separate diagnostic frames. Require expected per-resource cache behavior, first-visit size matching 002 and successful tasks. Do not relax criteria after failures.

## 7. Order and sample size

Six sessions of four blocks. Each of 24 blocks has twelve cells, two stacks and two visits per stack. That gives 288 pairs, 576 profiles and 1,152 scheduled navigations. Primary E–K4 has 24 paired differences per visit. Balance and cost drive sample size. No power claim is possible without prior variability estimates.

1. Index cells 0–11 as A–E G1, A–E K4, E G4, E K1. Add zero-based block b modulo 12 to each element of 0, 1, 11, 2, 10, 3, 9, 4, 8, 5, 7, 6. Repeat after twelve blocks. Each cell occupies each position twice with balanced within-block predecessors.
2. V starts cell c when ((b mod 12) + c + floor(b/12)) is even. Otherwise R starts. Reverse each starting order in cycle two. Complete H then T for one stack before the other. Each stack starts twelve times per cell. Time drift and visit order may overlap.
3. Save and test counts, positions, IDs and orders beforehand. Warm up both E stacks on separate G1 H/T profiles with alternating starting order before each session. Allow ten minutes or more between sessions. Calibrate identically before and after every session. Check environment and power each block. Wait for clean process exit.
4. Stop only for specified failures or completion. No outcome-based stopping, added samples or favorable time selection. Monitor only integrity, controls and progress.

## 8. Failures and omissions

Stop and preserve raw data for confirmed server or controller failure, profile mixing, wrong emulation or hashes, external requests, sleep, power change or proven event loss. After a transient failure the entire affected block may repeat once in original order with fresh profiles. Failed closing calibration invalidates all four session blocks. Repeat failure or changed code or versions requires a new series. Label replacements separately.

Missing, wrong, unstable or late results and app errors remain task failures. No automatic retries. Attempt T after a failed H if clean shutdown is possible and flag the failed predecessor. If impossible report T missing. Keep valid slow samples, load spikes, unusual frames, cache misses and unfavorable outcomes. Report uncertain failures and reconcile original and corrected counts. Incomplete series yield partial results only.

## 9. Analysis

For each cell and visit report scheduled, attempted, valid, successful, failed and missing counts. Distinguish both, V only, R only and neither. Times condition on success. Avoid declaring a winner from a faster selected subset when success rates differ.

- For successful pairs compute ΔH = R_H − V_H and ΔT = R_T − V_T. Show individual points, paired medians, quartiles, range, sign counts and each stack’s median. For complete quartets compute D = ΔT − ΔH. A negative D reduces the signed React gap. Also report absolute gap changes and T − H by stack.
- For E compare profiles within the same block and visit. Examples include network ΔK4 − ΔG4, CPU ΔK4 − ΔK1 and interaction (ΔK4 − ΔG4) − (ΔK1 − ΔG1). Use complete comparisons and show missing counts and every profile.
- Interpolate quantiles at (n−1)p. For both primary medians and D draw six whole sessions with replacement 10,000 times using PCG64 seed 20261217. Keep related observations together. Show descriptive 2.5th and 97.5th percentiles. Six sessions cannot capture long-term drift. With incomplete primary pairs show observations and omissions without intervals. Include session and leave-one-session-out medians.
- In a separate loss analysis assign 20,000 ms per attempted task failure. This penalty is not an observed duration. Do not impute infrastructure omissions. Inspect expected-cache subsets, both starting orders, cycles, drift and controller delay. Flag direction changes.
- Call a primary direction consistent only if all primary pairs succeed, its interval excludes zero and both starting orders and every session omission retain its sign. Otherwise state uncertainty. No significance tests, post hoc equivalence margins or selection among metrics. An interval spanning zero cannot establish equal experience. Interpret small differences alongside frame intervals and controller noise.

## 10. Evidence and article

Keep plans, versions, input and output hashes, header policies, controls and calibrations outside the repo. Record session, block, position, project, profile, visit, predecessor, attempt, status, timestamps, requests, cache evidence, error and exclusion per trial. Regenerate reports offline. Reject missing IDs, duplication, swapped pairs, impossible ordering and hidden deviations.

Exclude profiles, cookies, stored content, absolute paths, machine identifiers and full network logs from publication. Allowlist relative resource names and measurement fields. Delete temporary profiles after checking sealed pair logs. Keep diagnostic images separate.

Plot E–K4 first and return paired gaps with a common zero and millisecond scale, success counts and retransmitted body bytes. Show the fast profile alongside. Include A–E tables, remaining E profiles and sensitivity analyses. Match only first-load bodies to 002. Never add Windows, build and user timings together.

Limit claims to the tested host, profiles, cache policy, observed result and renewed requests. These data cannot isolate React’s own cost, perception or return on investment.

A separate human study would randomly assign volunteers to one unlabeled stack. Have them return on the same device at a fixed interval with balanced comparable searches. Consider unaided correct completion within a deadline as primary. Record time, errors, perceived waiting and attrition separately. Learning and caching can overlap. Use pilot variability and a meaningful effect size for sample planning.
