**Kiegészítő elemzés.** Az első öt munkamenet Chrome 159.0.8154.59, a hatodik 159.0.8154.108 alatt futott. Az ötödik munkamenetet újraindítottuk. A teljes adatsor eltér a v0.1 egységes verzióra vonatkozó előírásától.

# Field notes · Hideg és visszatérő látogatások

Idő a helyes keresési eredményig. A mediánok csak a közösen sikeres párokra vonatkoznak. H az első, T a visszatérő látogatás. Az eltérés R − V.

| Cella | Látogatás | Mindkettő / csak V / csak R / egyik sem | V ms | R ms | Páros Δ ms | V bájt | R bájt |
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

## E K4 · Munkamenetenként újramintázott leíró intervallumok

- H 379.50 ms, 372.70 … 380.90 ms (következetes irány)
- T 70.85 ms, 58.20 … 82.80 ms (következetes irány)
- D -306.50 ms, -323.15 … -292.75 ms (következetes irány)

![E páros idők](comparison.svg)

D a visszatérő és a hideg páros eltérés különbsége. Hat munkamenet és egyetlen alkalmazás alapján emberi észlelésre nem következtetünk. A részletes pontokat, kihagyásokat és az érzékenységi nézeteket a summary.json tartalmazza.
