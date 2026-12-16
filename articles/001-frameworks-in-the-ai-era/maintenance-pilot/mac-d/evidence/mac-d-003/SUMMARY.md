# D kísérlet a Macen · v0.2 · 2026. december 16.

**A hat egyszeri kontroll mindegyike átment. A hat iteratív próbából egy sem adott értékelhető megoldást.** A végső tesztelés a gyűjtés lezárása után, a hat elfogadott kimeneten történt. Mindegyiknél sikeres volt a típusellenőrzés, a build és mind a 14 B, 7 C és 4 D ellenőrzéscsoport.

A 12 előírt próbát sorrendben, ismétlés nélkül futtattuk. A teljes CLI-idő 649,431 s. A CLI 767 315 bemeneti tokent jelzett, ebből 622 109 gyorsítótárazott, továbbá 25 644 kimeneti tokent. Ez nem pénzbeli költség. M a Mac egyszeri kontrollja, I az iteratív mód, W a korábbi Windows D. V a natív TypeScript, R a React + TypeScript.

## Mit igazol a kontroll?

Mindkét gépen mindhárom párban kisebb volt a React változtatása, rövidebb a CLI ideje és alacsonyabb a kimeneti tokenszám. A funkcionális siker mindkét változatnál 3/3 mindkét gépen. A táblázatban három sikeres próba mediánjai szerepelnek.

| Minta | CLI (s) | Módosított sor | Fájl | Bemenet | Ebből cache | Kimenet |
|---|---:|---:|---:|---:|---:|---:|
| W-V | 74,610 | 117 | 3 | 16969 | 0 | 3427 |
| M-V | 73,998 | 131 | 3 | 15765 | 0 | 3470 |
| W-R | 61,985 | 89 | 2 | 16911 | 0 | 2859 |
| M-R | 63,104 | 100 | 2 | 15709 | 0 | 2980 |

A Windows-mediánhoz képest a Macen a natív megoldás CLI-ideje 0,612 másodperccel rövidebb, a Reacté 1,119 másodperccel hosszabb volt. A módosított sorok száma rendre 14 és 11 sorral nőtt. A két sorozatot nem párosítottuk egymással. A bemeneti tokenek mediánja is eltér. A platform, a kliensverzió és a szolgáltatás hatása nem választható szét. A Mac a B és C listaválasztását kezdőbetűkkel tesztelte, a Windows nyilakkal. A D teszt változatlan.

### Páros különbségek a Macen, React mínusz natív

| Mutató | 1. blokk | 2. blokk | 3. blokk | Medián |
|---|---:|---:|---:|---:|
| CLI (s) | -7,917 | -11,517 | -10,510 | -10,510 |
| Sor | -31 | -69 | -12 | -31 |
| Kimeneti token | -388 | -584 | -434 | -434 |

A páronkénti különbségek mediánja eltérhet a két külön medián különbségétől. A sorszám hozzáadás és törlés együtt. A 2. blokk natív megoldása változott a legtöbbet, 163 sorral. Mindhárom blokkot megtartottuk. A kis minta, a közös C előzmény, az egyetlen feladat és a teljes fájlokat visszakérő válaszforma korlátozza az általánosítást.

## Mi történt az iteratív próbákban?

Mindkét változat 3/3 tervezett próbája elindult. A protokoll szerint mindkét oldalon 0/3 siker és 3/3 érvénytelen kimenet szerepel. A hat CLI-folyamat 0 kóddal lépett ki. Egyikhez sincs naplózott read, edit vagy dev-check művelet. A fejlesztői próba mind a hat esetben kimaradt. Nincs végső teszteredmény, értelmezhető javítási ciklus vagy első zöld időpont. A CLI-idő a sikertelen próbálkozás időtartama.

Az adapter folyamata legalább egy iteratív futásban elindult. A napló csak a befejezett eszközhívásokat rögzíti. A futtató több hibafajtát egyetlen invalid-output státuszba von össze. A pontos okot a mentett adatokból nem lehet visszaállítani. A közös eszközkapcsolat és a CLI eseményeinek feldolgozása vizsgálandó. A két implementáció iteratív karbantarthatósága nem rangsorolható. Az I–M összevetéshez és a négycellás különbséghez sincs teljes sikeres blokk.

Új sorozat előtt külön integrációs próbában ellenőrizendő, hogy a CLI valóban látja és meg tudja hívni az adaptert. Naplózni kell az inicializálás, eszközlista, hívás és válaszellenőrzés eredményét, valamint a visszautasítás okkódját, nyers események nélkül. A javítás után [külön sorozat](../mac-d-004/SUMMARY.md) indult.

## Egyedi futások

Az azonosító első két száma a blokk és a pozíció. A gondolatjel hiányzó adat. A 12 Mac-próbában nem volt időtúllépés vagy külön infrastruktúrahibának jelölt próbálkozás. A modell kért beállítása gpt-6.3-astra medium volt, a tényleges háttérrevízió nem ellenőrizhető.

| ID | Eredmény | CLI (s) | Sor | Fájl | Bemenet | Ebből cache | Kimenet |
|---|---|---:|---:|---:|---:|---:|---:|
| 1-1-MV | 25/25 | 71,021 | 131 | 3 | 15765 | 0 | 3368 |
| 1-2-IR | érvénytelen kimenet | 49,957 | – | – | 108229 | 99338 | 1531 |
| 1-3-MR | 25/25 | 63,104 | 100 | 2 | 15709 | 0 | 2980 |
| 1-4-IV | érvénytelen kimenet | 36,893 | – | – | 136741 | 128482 | 692 |
| 2-1-IV | érvénytelen kimenet | 34,429 | – | – | 122311 | 113991 | 882 |
| 2-2-MR | 25/25 | 62,481 | 94 | 2 | 15703 | 0 | 2934 |
| 2-3-IR | érvénytelen kimenet | 42,657 | – | – | 107620 | 99101 | 1150 |
| 2-4-MV | 25/25 | 73,998 | 163 | 3 | 15761 | 0 | 3518 |
| 3-1-IR | érvénytelen kimenet | 47,027 | – | – | 92326 | 83526 | 1473 |
| 3-2-MV | 25/25 | 74,512 | 128 | 3 | 15767 | 0 | 3470 |
| 3-3-IV | érvénytelen kimenet | 29,350 | – | – | 105674 | 97671 | 610 |
| 3-4-MR | 25/25 | 64,002 | 116 | 2 | 15709 | 0 | 3036 |
| W-pair1-V | 25/25 | 72,668 | 117 | 3 | 16967 | 0 | 3427 |
| W-pair1-R | 25/25 | 62,806 | 92 | 2 | 16911 | 0 | 2882 |
| W-pair2-R | 25/25 | 61,985 | 89 | 2 | 16909 | 0 | 2859 |
| W-pair2-V | 25/25 | 76,617 | 115 | 3 | 16969 | 0 | 3362 |
| W-pair3-V | 25/25 | 74,610 | 137 | 3 | 16969 | 0 | 3519 |
| W-pair3-R | 25/25 | 58,690 | 87 | 2 | 16911 | 0 | 2763 |

A [részletes JSON](results.json) tartalmazza az egyedi Mac-eredményeket, a sikeres próbák szóródását, a páros különbségeket és a történeti összesítést. Az [előellenőrzés](preflight.json) és a [környezet](environment.json) ugyanebben a könyvtárban található. A Windows-forrás az e020531 commit maintenance-pilot/follow-up/table.json fájljának D része.
