# Field notes · What the A–E benchmark tells us

From saved views onward, React used less application and configuration source while delivering about 67 kB more compressed data on first load. These metrics answer different questions. We found no economic break-even point.

## Main results

We rebuilt the first successful pairs in the historical Windows chain on Mac. Sizes sum HTML, JS, CSS and any catalog JSON bodies compressed with gzip level 6. Lines count nonblank physical application and configuration lines.

| Stage | Vanilla B | React B | R − V bytes | Vanilla lines | React lines | R − V lines |
|---|---:|---:|---:|---:|---:|---:|
| A · Static catalog | 1,965 | 69,000 | +67,035 | 172 | 179 | +7 |
| B · Async loading and URL | 2,378 | 69,397 | +67,019 | 226 | 226 | 0 |
| C · Saved views | 3,264 | 70,090 | +66,826 | 363 | 330 | −33 |
| D · Bulk actions | 3,961 | 70,655 | +66,694 | 469 | 412 | −57 |
| E · Editing and undo | 4,683 | 71,255 | +66,572 | 601 | 517 | −84 |

The size ratio fell from 35.1× to 15.2× because vanilla started small. The absolute gap narrowed by only 0.69%. The JS gap grew from 67,202 to 67,292 bytes. HTML and CSS shifted by 475 and 78 bytes in React’s favor. JSON was identical within pairs. The net change was +90 − 475 − 78 = −463 bytes. A embeds data in JS. With separate JSON throughout B–E, the gap narrowed by 447 bytes.

All four A/B gzip JS values matched Windows exactly. The Windows archive lacks comparable whole-load figures. We compared two production builds without isolating the React library or inferring load time from bytes.

## Source and maintenance

React E was 84 lines shorter (14.0%). It used 16,685 versus 18,830 UTF-8 bytes (11.4% less). The line difference includes −66 HTML, −20 TS/TSX, −5 CSS and +7 configuration. JSX appears in TSX, so fewer HTML lines do not establish that application logic disappeared.

All C–E pairs favored React on total source lines. Differences ranged from 15–33 in C, 55–74 in D and 76–84 in E. Alternatives share a parent within each stage. D and E payload gap ranges overlap, so the main path’s stepwise narrowing need not generalize.

Despite the smaller E source, Windows median CLI time was 99.563 s for React and 98.404 s for vanilla. Final size, change size and elapsed effort are distinct. E descends from the first Windows D pair. The later Mac agent runs did not produce its parent.

## Builds and dependencies

React took longer in 48 of 50 within-block pairs. Paired R − V medians were +32.12, +30.88, +52.40, +37.35 and +38.92 ms. All five medians remained positive in both starting orders. Individual differences ranged from −203.55 to +455.25 ms. These small warm-build gaps include npm startup on one machine. They do not predict developer feedback or browser latency.

Vanilla had 18 development and zero runtime package locations. React had 21 and three. Later tasks prohibited adding dependencies, making stability a control.

## Evidence and limits

On AC power all 22 projects passed the applicable 8, 14, 21, 25 or 33 groups. All 100 timed builds matched warm-up. Across 66 loads every project reproduced its size three times. Offline verification reconciled sources, artifacts, logs and reports. No pair was excluded. The summary warning about missing pairs is general.

Scope is limited to nine records, one app, related versions, fixed compression and fresh contexts. The [visitor study](../../../mac-user-impact/README.md) follows up with first and return visits under matched CPU and network profiles.

[Full tables](SUMMARY.md) · [Chart](comparison.svg) · [Statistics](summary.json) · [Observations](records.json)
