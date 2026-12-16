# D, E és célzott hibajavítás · mérési jegyzőkönyv

2026. december 16. A kilenc páros próbában mind a 18 megoldás elsőre teljesítette
a typechecket, a production buildet és az összes alkalmazandó böngészős ellenőrzést.
Nem volt kifutott vagy kézzel javított kimenet. A negatív kontrollok külön szerepelnek.

## Mediánok három futásból

| Feladat | Változat | Siker | CLI idő (s) | Fájl | Hozzáadott és törölt sor együtt | Bemeneti token | Kimeneti token |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| D | Vanilla | 3/3 | 74,610 | 3 | 117 | 16 969 | 3 427 |
| D | React | 3/3 | 61,985 | 2 | 89 | 16 911 | 2 859 |
| E | Vanilla | 3/3 | 98,404 | 3 | 146 | 18 015 | 4 730 |
| E | React | 3/3 | 99,563 | 4 | 140 | 17 819 | 4 800 |
| Javítás | Vanilla | 3/3 | 15,698 | 1 | 2 | 19 189 | 595 |
| Javítás | React | 3/3 | 20,474 | 1 | 2 | 18 790 | 844 |

A [teljes táblázat](table.json) a hat kontrollt, a 18 egyedi futást, a hozzáadott és
törölt sorokat, a gyorsítótárazott tokeneket és a mediánokat is tartalmazza.

## Ellenőrzések és értelmezés

**D – Többszörös kijelölés és csoportos csillagozás.** A két C kontroll teljesítette
a B és C teszteket, a kijelölés hiányát mindkettőn észlelte az új teszt.
Mind a hat kimenet 14 B, 7 C és 4 D csoportot teljesített, összesen 25-öt.
A szűréssel elrejtett kijelöléseket, a rendezést, a mentett nézeteket, az előzményeket
és az újratöltéskor törlődő kijelölést is vizsgáltuk. A React mindhárom párban
rövidebb idővel, kisebb módosítással és kevesebb kimeneti tokennel járt.

**E – Címszerkesztés.** Mindkét kontrollon hiányzott a szerkesztés. A hat megoldás
teljesítette a korábbi 25, az 5 új és a hibabeültetés előtti 3 URL-ellenőrzést.
A teszt ellenőrizte a névütközést, az üres címet, a megszakítást, a tárolási hiba
utáni újrapróbálkozást, a rendezést, a keresést, a csillag megőrzését, az egylépéses
visszavonást és az újratöltést. A React diffje mindhárom párban kisebb volt.
A Vanilla az első két párban, a React a harmadikban volt gyorsabb.
Az E harmadik Vanilla-futásában a CLI 11 136 gyorsítótárazott bemeneti tokent jelzett.
A többi 17 futásban nullát. A mérésben mindegyiket megtartottuk.

**Javítás – Elvesző rendezés.** A hibátlan első E-pár külön másolataiban az
src/io.ts olvasáskor a sort helyett az order paramétert kérte. A modell csak a tünetet
és az elvárt működést kapta meg a hibás forrással. A régi C-teszt negyedik csoportja
és a célzott újratöltési próba mindkét kontrollon hibát jelzett. A B, D és E suite
zöld maradt. Mind a hat javítás 33/33 csoportot teljesített. Kizárólag az src/io.ts
változott, minden esetben egy sor cseréjével. A fájlok tartalma LF-normalizálás után
megegyezett a hibátlan E-változatéval. A teljes visszaküldött fájl hossza a Vanilla
ágon 2 025, Reactnél 2 848 karakter volt. A tokenkülönbséget a válaszformátum és
a fájlméret is befolyásolja. A hibakeresés önálló idejét nem mértük.

## Módszer és korlátok

Az első mindkét oldalon sikeres pár adta a következő fázis bemenetét, mindenhol
az első pár. Az ismétlések az adott fázis azonos forrásából indultak. A három pár
egy-egy megvalósítási útvonalat vizsgál. Egyetlen mesterséges, a felület közös
URL-kezelését érintő hiba alapján a két megközelítés általános javíthatósága nem ítélhető meg.

Codex CLI 0.175.0, GPT-6.3 Astra Medium, ChatGPT-belépés, 300 másodperc karonként.
Mind a 18 friss folyamat kizárólag saját forrást és azonos fázisfeladatot kapott.
A CLI eseményei mindegyiknél egyetlen szöveges választ jeleztek. Nem történt
eszközhívás vagy tesztvisszacsatolás. Az elkülönítés a bemenetre, munkamenetre
és eszközhasználatra vonatkozott. Az idő a CLI indításától a kilépésig tartott,
a külső ellenőrzések idejét kizártuk. A változott fájlokat teljes egészében kellett
visszaadni. A sorszámok fizikai sorok, az üres sorokat is beleértve.
Az egyszeri generálás költségéből nem becsültünk pénzbeli vagy teljes fejlesztési költséget.

Windows x64, Node 26.13.1, npm 11.20.0, Python 3.15.2, Chrome 158.0.8127.89.
A kontrollokat és jelölteket azonos, előtelepített függőségek külön másolataival vizsgáltuk.

[Reprodukció](README.md) · [Protokoll](protocol.md) · [Rögzített hash-ek](frozen.json) ·
[Tesztek](checks.mjs) · [D eredmények](D/results/) · [E eredmények](E/results/) ·
[Javítás eredményei](fix/results/)
