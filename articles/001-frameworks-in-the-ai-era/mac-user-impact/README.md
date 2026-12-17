# Field notes · Hideg és visszatérő látogató

A [v0.1 protokoll](protocol.md) szerint tervezett 1 152 látogatás mindegyikében sikerült a keresés. A 003-as sorozat ötödik munkamenetét újraindítottuk, a félbemaradt 13 megfigyelést kizártuk. Az első öt munkamenet 960 látogatása Chrome 159.0.8154.59 alatt futott. A hatodik 192 látogatásához a frissített Chrome 159.0.8154.108 külön előellenőrzést kapott. Az összevont adatsor eltér az egységes böngészőverzió előírásától. A [folytatás leírása](recovery/README.md) rögzíti az eltéréseket. A megszakadt 002-es látogatói sorozatból nem vettünk át adatot.

[Értékelés](evidence/mac-user-impact-003/article-review.md) · [Táblázatok](evidence/mac-user-impact-003/SUMMARY.md) · [Ábra](evidence/mac-user-impact-003/comparison.svg) · [Megfigyelések](evidence/mac-user-impact-003/combined.json) · [Statisztika](evidence/mac-user-impact-003/summary.json)

## A közzétett kivonat ellenőrzése

A mac-user-impact könyvtárban futtasd a következő parancsot Node 22.21.0-val. Nincs szükség a privát mappákra, böngészőre vagy csomagtelepítésre.

```sh
node evidence/verify.mjs
```

A kivonatban a metrics.origin az adott munkamenet első éles navigációjától eltelt idő ezredmásodpercben. Az abszolút időpontok, a képek, a profilok és a diagnosztikai naplók kimaradtak. A dokumentumon belüli időadatok változatlanok. Az ellenőrző egyezteti a kód és az A–E referencia lenyomatát, a két környezetet, a 12 kalibrációt, a sorrendet és a megfigyeléseket. Újraszámítja az összesítést, a táblázatokat és az ábrát. Az eredeti naplók egyeztetéséhez a privát könyvtárak szükségesek. Az értékelés kézzel írt szöveg.

## Offline használat

Munkakönyvtár az itt látható mac-user-impact könyvtár. A terv és az egységtesztek Node 22.21.0-val, csomagtelepítés, HTTP-szerver és böngésző nélkül használhatók.

```sh
node runner.mjs plan
node --test test.mjs
```

A tervben a blokk, munkamenet és pozíció nullától indul. A cella első betűje az A–E állapot, utána a hálózat és a CPU kódja következik. A VR sorrendben előbb a natív alkalmazás két látogatása fut, majd a React két látogatása. Az RV a fordított sorrend. A H első, a T visszatérő látogatás. Az E–K4 az elsődleges összevetés. A 24 blokk 288 párból, 576 önálló profilból és 1 152 navigációból áll. A kontrollok és a bemelegítések ezen felül értendők.

## Feltételek a későbbi böngészős futáshoz

- A vizsgált Mac, hálózati táp, kikapcsolt energiatakarékosság, helyi stable Chrome, Git, tar és a korábbi Node/zlib környezet. A teljes sorozat több órát igényelhet. A gép legyen ébren, más terheléstől mentes. Az öt munkamenetközi szünet összesen legalább 50 perc.
- Az [A–E 002](../mac-a-e/README.md) teljes helyi könyvtára a `$HOME/ai-dev-lab-results/mac-a-e-002` helyen, az eredeti archívummal, a lab Playwright Core 1.66.0 telepítésével, munkapéldányokkal és dist fájlokkal. A repóban lévő kivonat önmagában nem elegendő a böngészős futtatáshoz. Szükséges a két rögzített Git-commit helyi elérhetősége.
- Az előellenőrzés és az éles futás ellenőrzi a régi futtató, a bemenetek, a korábbi jelentések és a tényleges kimenetek egyezését. A kiszolgálás a tíz fő projekt előre tömörített másolatából történik. A forrás és a régi sorozat változatlan marad.
- A Chrome indításához, visszacsatolási címhez és a repón kívüli íráshoz megfelelő helyi jogosultság kell. A kiszolgáló csak a 127.0.0.1 címen figyel. A mért kontextusban nincs Playwright routing. A helyi eredménykönyvtár privát. Új, még nem létező útvonalat válassz létező szülő alatt.

## Külön engedélyezendő lépések

### 1. Böngészős előellenőrzés

Ez a parancs már valódi Chrome-folyamatokat, kontrollméréseket és próbakört indít.

```sh
SERIES="$HOME/ai-dev-lab-results/mac-user-impact-004"
caffeinate -i node runner.mjs preflight "$SERIES" --allow-preflight
```

A funkcionális csomagokat a 002 sorozat böngészős munkafolyamata futtatja. Utána külön profilokban történik a hálózat és CPU kalibrációja, a pozitív és no-store kontroll, a hiányos cache-napló ellenőrzése, a hatástalan, hibás és instabil keresés próbája, a két 500 ms-os késleltetés, a megfigyelő FCP-költségének vizsgálata és a 12 cella próbaköre. A mintaképek a találat utáni állapotot mutatják. A lista és fókusz állapotát a szkript ellenőrzi. Az eredményeket és képeket az éles engedélyezés előtt át kell nézni.

A ready.json csak az összes automatikus feltétel teljesülésekor készül el. Az emuláció tényleges feltöltési korlátja, a párhuzamos átviteli keret, a CPU-arány és az újraindítás utáni cache különösen fontos ellenőrzési pont. Sikertelen kontroll után a napló megőrzendő. A feltételek lazítása új protokollt igényel.

A 004 azonosító új előellenőrzéshez szolgáló példa. A 003-as méréshez tartozó könyvtárakat ne használd fel új futáshoz.

### 2. Éles sorozat

```sh
caffeinate -i node runner.mjs run "$SERIES" --allow-measurement
```

Csak az előellenőrzéskor zárolt környezetben, kóddal, protokollal és sorrenddel indul. A started jelző megakadályozza az újraindítást. Mind a hat munkamenet elején bemelegítés és kalibráció, a végén ismételt kalibráció történik. A tápot és a terhelést a blokkhatárokon ellenőrizzük. A rövid, két ellenőrzés közé eső tápváltás észlelése nem garantált. Ismert megszakítás esetén az érintett adatok nem használhatók.

A feladathibák megmaradnak. A vezérlés vagy a környezet hibája megállítja a futást. A futtató nem indít automatikus blokkpótlást, a protokoll opcionális egyszeri pótlásához nincs külön parancs. Félbemaradt sorozatot nem folytat, részleges eredményből nem készít teljes jelentést. Az eredeti naplók megőrzése mellett külön sorozat szükséges.

### 3. Befejezett sorozat offline ellenőrzése

```sh
node runner.mjs verify "$SERIES"
```

Az ellenőrzés a zárolást, a kalibrációkat, a sorrendet, az eseménynaplót, a nyers megfigyeléseket és a jelentések újraszámolhatóságát vizsgálja. Nem indít böngészőt. A jelenlegi kód és a 002 repóbeli adatai szükségesek. Az ellenőrzés nem tudja utólag bizonyítani a tényleges képernyőképet vagy a fizikai hálózat állapotát.

## Kimenetek és értelmezés

| Fájl | Tartalom |
|---|---|
| lock.json, preflight.json, ready.json | Környezet, kódlenyomatok, sorrend és kontrollok |
| preflight.jsonl, events.jsonl | Privát eseménynaplók, sikertelen futásnál diagnosztika |
| block-*.json, session-*.json | Lezárt blokkok és munkamenetek |
| records.json | A teljes éles adatsor a két látogatás és a cache bizonyítékaival |
| summary.json | Páros pontok, kvartilisek, előjelek, profilkontrasztok, hibák és érzékenységi nézetek |
| SUMMARY.md, comparison.svg | Olvasható táblázat és a két fő E profil közös időskálája |

A report.mjs PCG XSL RR 128/64 generátort használ 20261217 maggal, 1-es adatfolyammal, 10 000 munkamenet-szintű újramintázáshoz. Az intervallumok leíró jellegűek. A sikeres párok ideje és a sikertelen próbákra alkalmazott 20 000 ms büntetés külön szerepel. A két képkockás becslés nem igazolja az emberi észlelést.

A Chrome-profilok a pár lezárása után törlődnek. Megszakításkor maradhat privát könyvtár. A teljes sorozatot, naplókat, képeket vagy profilokat ne add a Githez. Közzétételhez külön ellenőrzött kivonat szükséges.

## A kalibráció értelmezése

Az első Mac-előellenőrzésben a hálózati várakozások közé illesztett rövid CPU-próba a K hálózaton 1,89× arányt adott. Az elkülönített diagnosztika során a hosszabb, folyamatos számítás stabilabb volt. A javított futtató profilonként három bemelegítő és öt rögzített, egyenként 50 millió iterációs számítást végez a hálózati próbák előtt. A számítás eredményét minden profilon egyezteti. Az elfogadási tartomány továbbra is 3–5×.

A hálózati késleltetés ellenőrzésére az üres válasz Resource Timing szerinti `responseStart − requestStart` idejét használjuk a lassítás nélküli referencia mediánjával korrigálva. Ez a böngésző által jelentett HTTP-idő a kérés elküldésétől az első válaszbájtig. A `wallLatency` külön rögzíti a teljes fetch és a választest kiolvasásának idejét, benne az ütemezéssel és a főszál munkájával. A két mérőszám nem cserélhető fel. A feladatidőből semmilyen többletet nem vonunk le. A megfigyelő hatását mérő párok egyedi FCP-eltérései az előellenőrzési naplóba is bekerülnek.
