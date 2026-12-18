**Supplementary analysis.** Sessions 1–5 used Chrome 159.0.8154.59 and session 6 used 159.0.8154.108. We restarted session 5. The combined series departs from the single-version requirement in v0.1.

# Field notes · First-time and returning visitors

Time to the first correct search result. Medians include pairs where both tasks succeeded. H = first visit, T = return visit. Differences are R − V (React minus vanilla TypeScript).

| Cell | Visit | Both / V only / R only / neither | V ms | R ms | Paired Δ ms | V bytes | R bytes |
|---|---|---|---|---|---|---|---|
| EK4 | H | 24 / 0 / 0 / 0 | 618.55 | 999.55 | 379.50 | 4683.00 | 71255.00 |
| EK4 | T | 24 / 0 / 0 / 0 | 457.35 | 527.70 | 70.85 | 0.00 | 0.00 |
| EG1 | H | 24 / 0 / 0 / 0 | 170.85 | 201.55 | 28.10 | 4683.00 | 71255.00 |
| EG1 | T | 24 / 0 / 0 / 0 | 143.70 | 169.70 | 29.50 | 0.00 | 0.00 |
| AG1 | H | 24 / 0 / 0 / 0 | 138.60 | 163.15 | 20.05 | 1965.00 | 69000.00 |
| AG1 | T | 24 / 0 / 0 / 0 | 106.55 | 137.10 | 25.35 | 0.00 | 0.00 |
| BG1 | H | 24 / 0 / 0 / 0 | 173.25 | 203.80 | 33.55 | 2378.00 | 69397.00 |
| BG1 | T | 24 / 0 / 0 / 0 | 147.15 | 174.50 | 23.40 | 0.00 | 0.00 |
| CG1 | H | 24 / 0 / 0 / 0 | 171.00 | 201.45 | 27.35 | 3264.00 | 70090.00 |
| CG1 | T | 24 / 0 / 0 / 0 | 146.15 | 173.75 | 27.85 | 0.00 | 0.00 |
| DG1 | H | 24 / 0 / 0 / 0 | 171.90 | 195.10 | 23.15 | 3961.00 | 70655.00 |
| DG1 | T | 24 / 0 / 0 / 0 | 141.55 | 171.10 | 31.45 | 0.00 | 0.00 |
| AK4 | H | 24 / 0 / 0 / 0 | 449.00 | 809.15 | 360.95 | 1965.00 | 69000.00 |
| AK4 | T | 24 / 0 / 0 / 0 | 288.90 | 345.50 | 58.45 | 0.00 | 0.00 |
| BK4 | H | 24 / 0 / 0 / 0 | 615.95 | 987.10 | 367.75 | 2378.00 | 69397.00 |
| BK4 | T | 24 / 0 / 0 / 0 | 459.15 | 522.20 | 65.00 | 0.00 | 0.00 |
| CK4 | H | 24 / 0 / 0 / 0 | 616.50 | 998.60 | 383.80 | 3264.00 | 70090.00 |
| CK4 | T | 24 / 0 / 0 / 0 | 455.85 | 528.05 | 69.85 | 0.00 | 0.00 |
| DK4 | H | 24 / 0 / 0 / 0 | 618.50 | 997.75 | 380.55 | 3961.00 | 70655.00 |
| DK4 | T | 24 / 0 / 0 / 0 | 453.60 | 527.95 | 80.45 | 0.00 | 0.00 |
| EG4 | H | 24 / 0 / 0 / 0 | 200.60 | 275.55 | 74.35 | 4683.00 | 71255.00 |
| EG4 | T | 24 / 0 / 0 / 0 | 186.35 | 251.45 | 67.35 | 0.00 | 0.00 |
| EK1 | H | 24 / 0 / 0 / 0 | 603.65 | 962.55 | 357.75 | 4683.00 | 71255.00 |
| EK1 | T | 24 / 0 / 0 / 0 | 422.60 | 452.95 | 34.55 | 0.00 | 0.00 |

## E K4 · Descriptive intervals from resampling sessions

- H 379.50 ms, 372.70 … 380.90 ms (consistent direction)
- T 70.85 ms, 58.20 … 82.80 ms (consistent direction)
- D -306.50 ms, -323.15 … -292.75 ms (consistent direction)

![Paired times for E](comparison.svg)

D is the return-visit gap minus the first-visit gap within each block. Six sessions on one app cannot establish what people perceive. See [detailed results](summary.json) for observations, omissions and sensitivity checks.
