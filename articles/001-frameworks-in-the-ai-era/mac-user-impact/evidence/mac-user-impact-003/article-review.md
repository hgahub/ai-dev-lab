# Field notes · When did the extra 66,572 bytes matter?

On the constrained network with 4× CPU slowdown, the first correct result in the most complete nine-record React catalog was ready about 380 ms later on first visits. The gap was about 71 ms on a short return. On the faster network without CPU slowdown it was around 30 ms in both cases. Most of the gap had already appeared by the time the full list was ready.

## What we measured

Time runs from navigation through the full list, a click in Search and typing m to the one stable correct result, Moss atlas. Two consecutive pre-paint frame checks estimate readiness. Browser startup, human thinking time and display hardware response are outside scope. Return visits started a new Chrome process with the previous profile. App versions stayed fixed within each pair.

Stage E times are medians in milliseconds over 24 blocks. The last columns give the median of within-block React minus vanilla differences. This can differ from subtracting the individual medians.

| Profile | First V / R | Return V / R | First Δ | Return Δ |
|---|---:|---:|---:|---:|
| K4 · 1.6 Mbit/s, 150 ms, 4× | 618.55 / 999.55 | 457.35 / 527.70 | +379.50 | +70.85 |
| K1 · 1.6 Mbit/s, 150 ms, 1× | 603.65 / 962.55 | 422.60 / 452.95 | +357.75 | +34.55 |
| G4 · 40 Mbit/s, 20 ms, 4× | 200.60 / 275.55 | 186.35 / 251.45 | +74.35 | +67.35 |
| G1 · 40 Mbit/s, 20 ms, 1× | 170.85 / 201.55 | 143.70 / 169.70 | +28.10 | +29.50 |

## Interpreting the pattern

- E first-load bodies totaled 4,683 and 71,255 bytes. At full throughput the difference alone would take 333 ms at 1.6 Mbit/s or 13 ms at 40 Mbit/s. These are scale checks. Concurrent requests, data fetch timing, decompression and execution prevent simply subtracting them from task times.
- At 4× CPU slowdown, changing networks shifted the gap by a median 293.3 ms on first visits and 1.9 ms on return in block-level contrasts. On return, CPU slowdown increased the gap by 37.2 ms on K and 40.5 ms on G. This is compatible with main-thread work after restart. We cannot apportion it to libraries, JS processing or DOM work without profiling.
- K4 paired gaps at list readiness were +377.85 and +72.30 ms. From keydown to result they were −1.55 and −3.30 ms, smaller than the typical 16.7 ms frame interval. There is little evidence for a search interaction advantage. First-visit FCP favored React by 10 ms in paired comparisons. Looking at first paint alone would suggest the opposite direction for usability.
- The 576 return visits produced 1,152 local hits and 1,056 HTTP 304 responses. No bodies were resent. HTML and, from B onward, JSON still required validation round trips. Zero bytes refers only to response bodies.
- First-visit K4 gaps across A–E were about 361.0, 367.8, 383.8, 380.6 and 379.5 ms. The falling size ratio did not translate into steady convergence. Both medians rose by roughly a network round trip from A to B when the catalog became a separate request. Other features also changed, so the architectural effect needs a separate intervention.

## Restart and browser update

Four sealed sessions contributed 768 observations. We excluded all 13 from the interrupted fifth session. Its replacement and a separately preflighted sixth session contributed 192 each. No visitor series 002 trial is included. All 576 first and 576 return tasks in 24 complete blocks passed with expected cache behavior. Event logs, twelve calibrations, blocks and reports reconciled.

| E–K4 subset | Pairs | First Δ ms | Return Δ ms |
|---|---:|---:|---:|
| Sessions 1–4 | 16 | 378.50 | 63.95 |
| Replacement session 5 | 4 | 380.90 | 75.15 |
| Chrome 159.0.8154.59, sessions 1–5 | 20 | 379.50 | 68.00 |
| Chrome 159.0.8154.108, session 6 | 4 | 378.35 | 91.65 |
| Combined | 24 | 379.50 | 70.85 |

Chrome updated after session 5. All 48 new preflight images matched. Version and time changed together. We cannot attribute the larger return gap in session 6 to the update. A previous-version session already had a 97.4 ms median. Treat combined results as supplementary and descriptive. Report the 20 same-version pairs alongside them.

## Uncertainty and reporting

React took longer in 24/24 first and 23/24 return pairs on E–K4. Individual return gaps ranged from −9.5 to +119.1 ms. With vanilla and React starting, respectively, first medians were 379.0 and 379.5 ms, return medians 74.2 and 55.3 ms. Direction is more stable than magnitude. Median paired change was −306.5 ms. G1 changed by only −2.55 ms and its sign varied with starting order.

Resampling six sessions 10,000 times gave descriptive 2.5th–97.5th percentile ranges of 372.7–380.9 ms on first visits, 58.2–82.8 ms on return and −323.15 to −292.75 ms for the change. Few sessions and browser drift limit generalization to other machines or people.

Show task time together with list readiness. React E previously used 84 fewer nonblank lines. Source length, development effort and visitor waiting time answer different questions. One app cannot establish economic break-even or provide new evidence about AI productivity through browser timings.

Repeat all four E profiles on one fixed browser version as a follow-up. Human perception requires a participant study. Local HTTP/1.1, nine records, short return intervals, simulated network and CPU, fixed visit order and one scripted search limit scope.

[Full table](SUMMARY.md) · [Chart](comparison.svg) · [Statistics](summary.json) · [Observations across both versions](combined.json)
