# A Mac D pilot futtatója

A [protokoll](protocol.md) három blokkja összesen 12 friss CLI-munkamenetet ír elő. A Python-rész csak a standard könyvtárat használja. Az eredeti Windows-archívumot a kód csak olvassa. A parancsok munkakönyvtára ez a könyvtár.

## Mérési archívum

- [Mac 004 – javított futtató](evidence/mac-d-004/SUMMARY.md) · [adatok](evidence/mac-d-004/results.json). Mind a 12 megoldás 25/25 csoportot teljesített. Mind a hat iteratív futás első fejlesztői próbája sikerült, így hibajavítási ciklust nem figyeltünk meg.
- [Mac 003 – első sorozat](evidence/mac-d-003/SUMMARY.md) · [adatok](evidence/mac-d-003/results.json). A hat kontroll sikeres volt. A hat érvénytelen iteratív kimenethez nem tartozik külső teszteredmény.
- [Windows – eredeti D, E és hibajavítás](../follow-up/SUMMARY.md). A Macen a D feladatot vizsgáltuk.

Az első két Mac-előellenőrzés a rendszerbetöltés, majd a nyílbillentyűs listaválasztás eltérését tárta fel. A buildprofil és a [billentyűs adapter](keyboard.mjs) javítása után indult a 003 sorozat. A 004-ben már a lent ismertetett MCP-javítás is szerepel.

Az egyes sorozatokban a `preflight.json` a két negatív kontrollt és a hat visszajátszást tartalmazza. Az `environment.json` az akkori verziókat és lenyomatokat őrzi. A Git-azonosító az akkori alapcommit, a futtató még nem volt követésben. A 003 régi futtatójának csak a lenyomatai maradtak meg. A 004 után a dokumentáció és az archívum ellenőrzése bővült.

A teljes forráshoz másold a [kiinduló projekt](../follow-up/D/snapshots/) megfelelő változatát egy üres munkakönyvtárba, majd másold rá a kiválasztott sorozat `runs/<azonosító>/` tartalmát. A V a vanilla-typescript, az R a react-typescript változat. A nyilvános kivonatból kimaradtak a parancssorok, a helyi útvonalak, az abszolút időbélyegek és a Git-munkakönyvtár állapota. A nyers helyi sorozatkönyvtárat ne tedd közzé.

## Offline ellenőrzés

Ezek a parancsok nem indítják el a Codexet, a Chrome-ot vagy az alkalmazás buildjét.

```sh
python3 -B verify.py
python3 -B -m unittest -v
node --check browser.mjs
python3 -B runner.py plan
```

A verify.py ellenőrzi a bemeneteket, a kimeneti lenyomatokat, a sorszámokat és a mentett teszteredményeket, majd újraszámolja az összesítéseket. Az egységtesztek mesterséges CLI-eseményeket és ideiglenes fájlokat használnak. A folyamatleállítást egy alvó Python-folyamaton, a helyi adapter eszközlistáját közvetlen stdio-kéréssel ellenőrzik. A promptteszt olvassa a befagyasztott forrást. Az éles CLI és a Mac böngészős környezet kompatibilitását ezek a tesztek nem igazolják.

## A mérés előtt

A további lépések a későbbi, engedélyezett méréshez tartoznak. Az előellenőrzés is futtatja a projektet. A runner nem telepít csomagot és nem jelentkeztet be.

1. Apple Silicon Mac, Python 3.11+, a protokoll szerinti Node és npm, helyi Chrome, sandbox-exec és ChatGPT-vel hitelesített Codex CLI szükséges. A PATH-on az npm szabványos, Node-dal futtatható CLI-je legyen. A két demóban és a lab könyvtárban külön kell előkészíteni a függőségeket az eredeti lockfile-okkal. A [verziócélokat és a telepítési módot](protocol.md#2-bemenetek-és-környezet-rögzítése) előre rögzítettük.
2. Válassz új, tartós, privát, repón kívüli sorozatkönyvtárat. A további példákban ugyanazt a SERIES változót használd. A környezet, az időzóna, a Git-állapot és a futtató változása megállítja a gyűjtést. A mérés előtt véglegesítsd a kódot és a protokollt.
3. Dokumentáld a fiók egyezését azonosítók nélkül, a szolgáltatási szintet, a hálózatot, a tápellátást, az esetleges verzióeltéréseket és az elkülönítés vizsgálatát. Ezeket a futtató nem tudja önállóan igazolni. A megjegyzések helye az előellenőrzés után a sorozat könyvtárában egy külön notes.md fájl.

### Előellenőrzés modellhívás nélkül

```sh
SERIES="$HOME/ai-dev-lab-results/mac-d-005"
python3 -B runner.py preflight --series "$SERIES"
```

A preflight lekérdezi a helyi bejelentkezési állapotot és verziókat, ellenőrzi a manifesteket, a snapshotokat és a csomagfájlokat. A két negatív kontrollon és mind a hat Windows-megoldáson lefuttatja a végső és a fejlesztői próbát. Az eredmények és az environment.json lenyomata csak teljes siker esetén kerül a ready.json fájlba. Hiba esetén az adott könyvtár megmarad. A javítás után új sorozatazonosítót használj.

### Elszigetelés és az iteratív mód

Az M a korábbi CLI-hívás egykaros változata. I-ben a CLI ugyanúgy csak olvasható módban, shell nélkül indul. A saját projektet egyetlen, helyi, stdio alapú MCP-adapter kezeli. Ez a protokoll külső MCP-kapcsolatokat kizáró szabályának technikai pontosítása. Az adapter új folyamat, nem hálózati szolgáltatás. Három művelete van.

- A `read` csak a bemeneti térkép és az új alkalmazásfájlok tartalmát adja vissza.
- Az `edit` egyetlen pontos szövegegyezést cserél, vagy üres keresőszöveggel új fájlt készít az engedélyezett útvonalakon.
- A `dev-check` tiszta másolatban futtatja a típusellenőrzést, a buildet és a Pine trails próbát. Agenttől származó parancsot nem fogad el. A végső csomagokat csak a külső értékelési mód importálja.

A fejlesztői próbánál a másolás és a gyermekfolyamatok ideje is része az agent időkeretének. A build macOS sandbox-profilt kap, a Playwright-környezet csak helyi HTTP-kéréseket enged tovább. A kód nem virtuális gép. A CLI-be épített további eszközök, globális utasítások, hálózati és fájlhozzáférési korlátok tényleges működését a helyi telepítésen külön ellenőrizni kell. Az izolációs kapcsoló ennek megtörténtét nyugtázza. Ha az adapter nem működik a választott CLI-vel, ne engedélyezz általános shellt helyette.

### Modellhívással járó gyűjtés

A runner.py parancsai közül csak a `collect` és a `resume` indíthat modellhívásokat. Mindkét kapcsoló és a sikeres előellenőrzés szükséges. A collect egymás után az egész sorozatot elindítja.

```sh
python3 -B runner.py collect --series "$SERIES" --allow-model-calls --isolation-reviewed
```

Igazolt infrastruktúrahiba után ugyanebben a parancsban a `collect` helyére `resume` kerül. A már megkezdett cellát sosem generálja újra. A megszakadt cella megmarad, a hiányos eredményt külön jelöli. A visszatérő CLI-hiba után a sorozat szünetel. A 300 másodperces időtúllépés feladathibának számít.

### Külső értékelés és összesítés

Az értékelés előtt tekintsd át a lezárt forrásváltozásokat módosítás nélkül. A kód mind a 12 eredménysort megköveteli. Az evaluate kizárólag érvényes, azonos hash-ű kimeneteket vizsgál. Egy már mentett értékelést nem ír felül. Értékelőhiba után ugyanazzal a paranccsal lehet folytatni. A report hiányos sorozatot is olvas, a JSON-t a standard kimenetre írja.

```sh
python3 -B runner.py evaluate --series "$SERIES"
python3 -B runner.py report --series "$SERIES"
```

Az egyedi sorokban a `returned` a sikeres kimenetátvétel állapota. A funkcionális sikert az `evaluation.pass` jelzi. A `null` hiányzó adat. A `paired` szakasz három pozíciója a három blokkot jelöli. A különbségek csak mindkét oldalon sikeres párokra, a négytagú különbség csak teljesen sikeres blokkokra vonatkozik. A Windows D adatai külön szerepelnek.

Az eredménykönyvtárban forrásváltozások és helyi elérési utak is lehetnek. A futtató nem publikál, és nem ment nyers CLI-eseményfolyamot. A szolgáltató modellrevíziója, a nem közölt tokenmezők és az időtúllépéskor elvesző használati adatok ismeretlenek maradnak.

## Az iteratív kapcsolat ellenőrzése a v0.2 sorozat után

A mac-d-003 sorozat eredményei az eredeti futtatóhoz tartoznak. Az új kód eltérő lenyomata miatt egy következő mérés új könyvtárat és előellenőrzést igényel. A korábbi eredményeket ne írd át.

A Codex CLI 0.177.3 az eredeti beállításokkal a helyi read hívást még a továbbítás előtt elutasította. A nem interaktív exec nem tudott emberi jóváhagyást kérni. A folyamat 0 kóddal zárult. Az explicit approval_policy="never" önmagában szintén elutasította a jóváhagyást igénylő műveletet. A javítás a project adapter read, edit és dev-check műveleteire külön-külön állítja be az approval_mode="approve" értéket. Az enabled_tools ugyanerre a három névre szűkít. A beállítás csak az adott I folyamatra vonatkozik. A shell letiltva marad, a CLI sandbox csak olvasható. A Windows és az M kontroll parancsa változatlan.

### Elkülönített próba

Az alábbi parancs egy valódi Codex-munkamenetet indít. A korábbi sikeres Windows D első natív megoldásának ideiglenes másolatát használja, külön src/probe.ts fájllal. A modell feladata a próbafájl olvasása, egy jelölő cseréje és a dev-check meghívása. A teszt ellenőrzi a sorrendet, a pontos fájlkülönbséget és a végső forrás ellenőrzését. Nem fogad el sorozatkönyvtárat, nem indítja a D feladatot, és nem ír a mérési archívumba.

```sh
python3 -B integration.py --allow-model-call
```

A 2026. december 16-i izolált próbán a CLI és az adapter is sorban egy read, egy edit és egy dev-check műveletet rögzített. A fejlesztői próba sikerült. Csak a próbafájl egy sora változott. Ez a kapcsolat működését ellenőrzi, a D feladat önálló megoldását nem.

### Diagnosztika

- A result.json cli mezője az eseménytípusokat, a hívások állapotát, az osztályozott hibákat és a hibás JSON-sorok számát rögzíti. A nyers válasz, az eszközargumentumok és a hibaüzenetek nem kerülnek bele.
- Az adapter mezőben a started, initialize, tools/list és tools/call események időpontja látszik. A tools.events mező a befejezett műveletek eredményét és az esetleges hibakódot mutatja.
- Az approval-unavailable és approval-denied a CLI jóváhagyási hibáját jelzi. Az adapter-discovery a hiányzó inicializálásra vagy eszközlistára, a no-adapter-calls az üres hívásnaplóra, az incomplete-adapter-call befejezetlen hívásra utal. Ezek infrastruktúrahibaként megállítják a gyűjtést akkor is, ha a CLI 0 kóddal lép ki.
- A v0.2 futtatója több elutasítási okot közös invalid-output állapotba vont össze, és nem tárolta a CLI eszközhibáit. A reprodukált jóváhagyási hiba megmagyarázza az üres adapternaplót, de a hat korábbi kimenet pontos elutasítási ága utólag nem bizonyítható.
