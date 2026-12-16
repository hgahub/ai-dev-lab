# D kísérlet · Mac 004 · 2026. december 16.

**Mind a 12 megoldás sikeres.** Mindkét munkamódban és mindkét implementációban 3 tervezett, 3 elindított, 3 értékelhető és 3 sikeres próba volt, kiesés és ismétlés nélkül. Mindegyik teljesítette a típusellenőrzést, a production buildet és a 14 B, 7 C, 4 D ellenőrzéscsoportot. Az eredményesség így nem különbözteti meg a két változatot.

## Mit változtatott az eszközhasználat?

Az új Mac-sorozatban az egyszeri generálás (M) teljes módosított fájlokat adott vissza. Az iteratív mód (I) célzott szerkesztéseket és fejlesztői ellenőrzést engedett. V a natív TypeScript, R a React + TypeScript. Az I időtartama a fejlesztői ellenőrzést is tartalmazza, a külső értékelés mindkét módban külön történt.

- **React és natív.** Az I módban a React mindhárom blokkban kisebb módosítással járt. A páros különbség mediánja 12 sorral kevesebb. Két blokkban gyorsabb volt, és kevesebb kimeneti tokent használt. A harmadikban 0,578 másodperccel tovább tartott és 31 kimeneti tokennel többet igényelt. Ebben a próbában a React négy fájlt érintett és tíz szerkesztést végzett, a natív három fájlt és nyolc szerkesztést.
- **I és M.** Mind a hat azonos implementáción belüli összevetésben I rövidebb ideig tartott, kevesebb sort módosított és kevesebb kimeneti tokent igényelt. A páros időmegtakarítás mediánja natívnál 33,611 s, Reactnél 23,272 s volt. Mindhárom blokkban szűkült a React időelőnye.
- **A visszajelzés hatása nyitott kérdés.** Mind a hat I próba első fejlesztői ellenőrzése sikerült. Összesen 44 szerkesztés és 6 fejlesztői ellenőrzés történt, külön olvasási hívás nélkül. A modell eleve megkapta a forrást. Egyetlen sikertelen próba utáni javítási ciklust sem figyeltünk meg. A válaszforma és az eszközhasználat együtt változott. A gyorsulást ebből nem lehet a teszt-visszacsatolásnak tulajdonítani.

## Történeti összevetés

W a Windows D, M3 a [korábbi Mac-kontroll](../mac-d-003/SUMMARY.md). M és I az új Mac 004. Minden sor három sikeres próba mediánjait mutatja. A sorok száma a hozzáadások és törlések összege, az üres sorokkal együtt.

| Minta | Siker | CLI (s) | Sor | Fájl | Bemenet | Ebből cache | Kimenet |
|---|---|---:|---:|---:|---:|---:|---:|
| W-V | 3/3 | 74,610 | 117 | 3 | 16969 | 0 | 3427 |
| W-R | 3/3 | 61,985 | 89 | 2 | 16911 | 0 | 2859 |
| M3-V | 3/3 | 73,998 | 131 | 3 | 15765 | 0 | 3470 |
| M3-R | 3/3 | 63,104 | 100 | 2 | 15709 | 0 | 2980 |
| M-V | 3/3 | 73,461 | 148 | 3 | 15765 | 0 | 3499 |
| M-R | 3/3 | 59,773 | 87 | 2 | 15707 | 0 | 2800 |
| I-V | 3/3 | 40,438 | 87 | 3 | 67482 | 60727 | 1170 |
| I-R | 3/3 | 35,148 | 79 | 2 | 67025 | 60595 | 975 |

Az egyszeri kontroll mindhárom sorozatában mind a kilenc páron belül a React volt gyorsabb, kevesebb megváltozott sorral és kimeneti tokennel. A különbség mérete változott. Az új natív medián 17 sorral nagyobb a korábbi Mac és 31 sorral a Windows értékénél. A Reacté rendre 13 és 2 sorral kisebb. A három sorozat futásait időben nem párosítottuk egymással.

A [korábbi Mac iteratív karján](../mac-d-003/SUMMARY.md) 6/6 érvénytelen kimenet volt, külső teszteredmény nélkül. A javítás után 6/6 megoldás ment át. Ez a futtató működőképességét igazolja. A régi sikertelen próbák ideje nem hasonlítható sikeres fejlesztési időhöz. A Windowson nem volt iteratív sorozat.

## Páros különbségek a Mac 004 sorozatban

Az előjel az első tag mínusz második tag szerint értendő. Az utolsó három sor azt mutatja, mennyit változott a React és a natív közötti eltérés a munkamód váltásával. A páronkénti különbségek mediánja eltérhet a külön-külön vett mediánok különbségétől.

| Összevetés | Mutató | 1. blokk | 2. blokk | 3. blokk | Medián |
|---|---|---:|---:|---:|---:|
| MR-MV | CLI (s) | -14,650 | -11,599 | -13,688 | -13,688 |
| MR-MV | Sor | -61 | -43 | -51 | -51 |
| MR-MV | Kimeneti token | -743 | -569 | -699 | -699 |
| IR-IV | CLI (s) | -8,163 | -5,452 | 0,578 | -5,452 |
| IR-IV | Sor | -1 | -19 | -12 | -12 |
| IR-IV | Kimeneti token | -159 | -243 | 31 | -159 |
| IV-MV | CLI (s) | -29,759 | -34,409 | -33,611 | -33,611 |
| IV-MV | Sor | -67 | -76 | -46 | -67 |
| IV-MV | Kimeneti token | -2357 | -2409 | -2286 | -2357 |
| IR-MR | CLI (s) | -23,272 | -28,262 | -19,345 | -23,272 |
| IR-MR | Sor | -7 | -52 | -7 | -7 |
| IR-MR | Kimeneti token | -1773 | -2083 | -1556 | -1773 |
| (IR-IV)-(MR-MV) | CLI (s) | 6,487 | 6,147 | 14,266 | 6,487 |
| (IR-IV)-(MR-MV) | Sor | 60 | 24 | 39 | 39 |
| (IR-IV)-(MR-MV) | Kimeneti token | 584 | 326 | 730 | 584 |

## Az új próbák a futás sorrendjében

| ID | Teszt | CLI (s) | Sor | Fájl | Bemenet | Ebből cache | Kimenet |
|---|---|---:|---:|---:|---:|---:|---:|
| 1-1-MV | 25/25 | 73,070 | 148 | 3 | 15761 | 0 | 3491 |
| 1-2-IR | 25/25 | 35,148 | 80 | 2 | 53466 | 47010 | 975 |
| 1-3-MR | 25/25 | 58,420 | 87 | 2 | 15705 | 0 | 2748 |
| 1-4-IV | 25/25 | 43,311 | 81 | 3 | 67423 | 60707 | 1134 |
| 2-1-IV | 25/25 | 40,438 | 87 | 3 | 67482 | 60727 | 1170 |
| 2-2-MR | 25/25 | 63,248 | 120 | 2 | 15707 | 0 | 3010 |
| 2-3-IR | 25/25 | 34,986 | 68 | 2 | 67025 | 60595 | 927 |
| 2-4-MV | 25/25 | 74,847 | 163 | 3 | 15767 | 0 | 3579 |
| 3-1-IR | 25/25 | 40,428 | 79 | 4 | 67474 | 60660 | 1244 |
| 3-2-MV | 25/25 | 73,461 | 137 | 3 | 15765 | 0 | 3499 |
| 3-3-IV | 25/25 | 39,850 | 91 | 3 | 67546 | 60749 | 1213 |
| 3-4-MR | 25/25 | 59,773 | 86 | 2 | 15707 | 0 | 2800 |

A hat M próba összesen 402,819 s alatt 94 412 bemeneti, ebből 0 gyorsítótárazott, és 19 127 kimeneti tokent jelzett. I esetén 234,161 s, 390 416 bemeneti, ebből 350 448 gyorsítótárazott, és 6 663 kimeneti token szerepel. Az összes CLI-idő 636,980 s. A gyorsítótárazott tokenek a bemenet részei. Ezekből az adatokból nem becsültünk pénzbeli költséget.

## Az iteratív adapter naplója

Az idők a CLI indításától számított másodpercek. Az első siker a fejlesztői próbára vonatkozik. A végső teszteket csak a 12 kimenet lezárása után futtattuk.

| ID | Olvasás | Szerkesztés | Próba | Eszközhiba | Első próba | Első siker | Javítás | Változatlan ismétlés | Végállapot ellenőrizve |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 1-2-IR | 0 | 5 | 1 | 0 | 26,175 | 31,257 | 0 | 0 | igen |
| 1-4-IV | 0 | 8 | 1 | 0 | 34,697 | 39,266 | 0 | 0 | igen |
| 2-1-IV | 0 | 8 | 1 | 0 | 30,872 | 35,244 | 0 | 0 | igen |
| 2-3-IR | 0 | 5 | 1 | 0 | 26,072 | 31,747 | 0 | 0 | igen |
| 3-1-IR | 0 | 10 | 1 | 0 | 32,522 | 37,569 | 0 | 0 | igen |
| 3-3-IV | 0 | 8 | 1 | 0 | 30,320 | 36,030 | 0 | 0 | igen |

## Ellenőrizhetőség és korlátok

A két negatív kontroll a várt hiányzó kijelölést jelezte, a hat történeti Windows-megoldás átment mindkét próbán. A 18 offline teszt is sikeres. Az előellenőrzési lenyomatokat, a promptokat, a kimeneteket és az értékeléseket újra ellenőriztük. A korábbi Mac környezetjegyzékéhez képest csak a kód és dokumentáció lenyomatai változtak. A project adapter három helyi műveletére külön jóváhagyási beállítás és részletesebb naplózás került a futtatóba. A mérési sorrend, a bemenetek, a v0.2 billentyűs adapter és a 300 s keret megmaradt.

A Windows más platformot, CLI- és böngészőverziót használt. A Mac a B és C listaválasztást kezdőbetűkkel tesztelte. A D teszt változatlan. A kért modell gpt-6.3-astra medium, a szolgáltatói revízió azonossága nem igazolt. A három blokk egyetlen feladat és két konkrét kiinduló kódbázis ismétlése. A különbségeket leíró eredményként kezeljük.

[Részletes eredmények és tartományok](results.json) · [Környezet](environment.json) · [Előellenőrzések](preflight.json). A Windows-adatok az e020531 commit maintenance-pilot/follow-up/table.json fájljának D sorai.
