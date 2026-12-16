# D a Macen – egyszeri generálás és iteratív fejlesztés

**Mac D, v0.2.** Az eredeti v0.1 előellenőrzésekor a macOS Chrome 159 fej nélküli módban a natív listákon nem váltott opciót az ArrowDown hatására. A v0.2 külön mérési sorozat. A [Mac billentyűkezelése](keyboard.mjs) a B tesztben a két lefelé nyíl helyett a W billentyűvel választja ki a Water opciót. A C tesztben a lefelé nyíl helyett T választja ki az első Title opciót, a Home és lefelé nyíl helyett H hívja vissza a Hiking nézetet. A fókusz, a billentyűs használat és az összes eredményellenőrzés megmarad. A nyílbillentyűk működését a Mac-sorozat nem igazolja. A D teszt változatlan. Az M és I kar ugyanazt a helyi tesztverziót kapja a végső értékeléskor. Az alábbi sorrend és keretek előzetes döntések. A Windows eredményeit a tervezéskor már ismertük.

## 1. Mit lehet megtudni a kísérletből?

A Field notes alkalmazásban több jegyzetet kell kijelölni és egyszerre megcsillagozni. A kiindulópont mindkét változatban a mentett nézeteket már támogató C állapot. A natív TypeScript jele V, a React + TypeScript jele R.

| Kérdés | Összevetés | Értelmezés |
| --- | --- | --- |
| Melyik változat teljesíti gyakrabban a feladatot iteratív munkával azonos időkeretben? | I-R és I-V, blokkon belül | Elsődleges összevetés. Siker esetén a ráfordítást is vizsgáljuk. |
| Mi változik a munkamód váltásával? | I és M ugyanazon a Macen, változatonként | Az eszközök, a visszajelzés, a fájlszerkesztés és a válaszforma együttes hatását vizsgáljuk. |
| Mennyire ismételhető meg a korábbi megfigyelés? | M és a történeti Windows D, azaz W | Leíró összevetés. A platform, a kliens, az időpont és a szolgáltatás változása összefonódhat. |

**M** az eredeti egyszeri generálás helyi kontrollja. **I** egyetlen, eszközökkel dolgozó munkamenet, amelyen belül többször lehet javítani. **W** a [korábban rögzített hat D futás](../follow-up/SUMMARY.md). W és I közvetlen különbségéből nem becsüljük az iteráció hatását.

Az eredmény két konkrét C implementációra, egy feladatra és egy modellbeállításra vonatkozik. A közös előzmény miatt az ismétlések nem független projektek. A három blokk célja a szóródás és a hibamódok feltárása. Ha mindenki átmegy, a sikeresség nem különbözteti meg a változatokat. Ez önmagában nem igazolja az egyenértékűséget.

## 2. Bemenetek és környezet rögzítése

1. A történeti referencia a `e020531a0d26398f3d18862e8440967236a760bd` commit. A [D manifest](../follow-up/D/manifest.json) szerinti [két snapshot](../follow-up/D/snapshots/) a C első sikeres párja. Minden futás új másolatból indul. Tilos korábbi D megoldásból vagy az előző futásból indulni.
2. Ellenőrizni kell a teljes fájllistát és a szövegek SHA-256 értékét az eredeti CRLF → LF szabállyal, továbbá a [befagyasztott állományokat](../follow-up/frozen.json). Az eredeti archívum csak olvasható. A saját futtató, a két pontos prompt, a fejlesztői próba, a kiértékelő és ez a terv külön verziót és hash-jegyzéket kap. A mérés kezdetén rögzítjük a Git-állapotot és a tényleges parancsokat.
3. Cél a Windows-verziók egyeztetése, ahol lehetséges. Node 26.13.1, npm 11.20.0, Python 3.15.2, Chrome 158.0.8127.89, Codex CLI 0.175.0. A Macen engedélyezett eltéréseket még az első modellhívás előtt tételesen fel kell írni. Mind a 12 futás ugyanazt a helyi eszközkészletet használja. Ha közben verzió vált, a sorozat megszakad, a részeredmények külön maradnak.
4. Ugyanaz a ChatGPT-fiók a Mac két módjához, `gpt-6.3-astra`, `medium`, azonos szolgáltatási szint, API-kulcs és modellhelyettesítés nélkül. A kért és a visszaigazolt modellazonosító külön mező. Ha a szolgáltatói revízió nem látható, ismeretlenként szerepel. A modellnév egyezése nem garantál azonos háttérverziót.
5. Rögzítendő a macOS buildje, CPU, architektúra, memória, tápellátás, időzóna, nyelv, böngészőverzió, Playwright-verzió és a lockfile-ok hash-e. A teljes sorozat hálózati tápegységről, azonos hálózaton, párhuzamos build vagy más modellfuttatás nélkül menjen.
6. A [lab](../../lab/package.json) és mindkét demó függőségei az eredeti lockfile-okból, a Macen készüljenek az eredeti `npm ci --ignore-scripts --no-audit --no-fund` beállítással. Ellenőrizni kell, hogy a demók és a megfelelő snapshot csomagfájljai egyeznek. Minden futás külön előtelepített másolatot kap. A fordítási gyorsítótár, a dist, a böngészőprofil és az ideiglenes fájlok nem öröklődhetnek. A rendszer és a szolgáltató gyorsítótára nem feltétlenül üríthető.

## 3. Indítási feltételek a későbbi méréshez

A következő próbák a későbbi mérés előkészítéséhez tartoznak. Modellhívás előtt, elkülönített másolatokon kell végrehajtani őket.

| Próba | Elvárt eredmény |
| --- | --- |
| Két változatlan C alapállapot | Sikeres típusellenőrzés, build, 14 B és 7 C csoport. A D próba mindkét oldalon a hiányzó kijelölésnél áll meg (`missing selection`). |
| Mind a hat archivált Windows D megoldás visszajátszása | Mindegyiknél sikeres típusellenőrzés, build és 25/25 csoport. Az eredeti idő- és tokenadatokat nem írjuk át. |
| Fejlesztői próba | Mindkét C állapotban a kijelölés hiányát jelzi, mind a hat D megoldással sikeres. Nem importálja a végső teszteket. |
| Futtatási és adatgyűjtési próba mesterséges eseményekkel | Az időtúllépés leállítja a teljes folyamatfát. A hibás kimenet, hiányzó tokenadat, ismételt összesítő és több kör helyesen kerül a naplóba. |
| Elkülönítés ellenőrzése | Az agent csak a saját projektet és az engedélyezett eszközöket éri el. A tesztarchívum, korábbi válaszok, másik változat és hitelesítő adatok nem olvashatók. |

Bármely eltérésnél megállunk. Külön ellenőrizendő a Chrome fókusz- és Tab-viselkedése, a fájlelérés és a natív csomagok működése. Az elfogadási feltételeket nem lazítjuk a Mac kedvéért. A környezeti javítást dokumentálni kell, majd az összes indítási próbát megismételni. Ha az eredeti tesztet módosítani kell, az új változat külön protokollt igényel. A sikeres visszajátszás csak az értékelés hordozhatóságát támasztja alá.

## 4. Futási sorrend és keret

Három időblokk, blokkonként négy egymást követő, friss CLI-folyamat. Egy cella egy próbálkozás. Nincs párhuzamosítás, eredményfüggő sorrendváltás vagy korai lezárás jó eredmény miatt.

| Blokk | 1. | 2. | 3. | 4. |
| --- | --- | --- | --- | --- |
| 1 | M-V | I-R | M-R | I-V |
| 2 | I-V | M-R | I-R | M-V |
| 3 | I-R | M-V | I-V | M-R |

Az első két blokk egymás fordítottja. M-ben a V/R sorrend megegyezik a történeti párokéval, I-ben fordított. Mindegyik cella három különböző pozícióba kerül. Három blokkal marad sorrendhatás. A blokkok sorszáma nem párosítja a Windows- és Mac-futásokat.

- **300 másodperc próbálkozásonként**, ahogy W-ben. A 12 CLI-folyamat összes kerete legfeljebb 60 perc, az előkészítés és a külső értékelés ezen felül történik. Az órát a folyamat indítása előtt indítjuk monoton időforrással, kilépéskor megállítjuk. A szolgáltatói várakozás és I-ben a helyi fejlesztői ellenőrzés beleszámít.
- **Nincs külön tokenplafon.** W-ben sem volt ilyen. A többkörös összesítés késhet, így egy utólagos határ szelektíven kizárhatná a hosszabb futásokat. Azonos időkeret mellett mérjük a tényleges felhasználást. Ez nem azonos tokenszámú kísérlet.
- Az első szabályos CLI-befejezés lezárja a próbát. A fennmaradó idő nem vihető át. Nincs emberi tanács, utólagos javítás vagy új munkamenet. A végső értékelést a 12 kimenet lezárása után, a fenti sorrendben végezzük. Az eredmények addig nem kerülnek vissza az agenthez vagy a következő promptba.

## 5. Pontosan mit kap a modell?

Mindkét mód friss, ideiglenes munkamenetből indul, személyes konfiguráció, memória, projektutasítások, pluginok, külső alkalmazások, MCP-kiszolgálók, webkeresés és további agentek nélkül. Csak a CLI modellkapcsolata igényel külső hálózatot. A munkafolyamatok nem kapnak hálózati hozzáférést a helyi tesztkörnyezeten kívül. A munkakönyvtár legyen a repón kívül. Az írási korlát önmagában nem biztosít olvasási elkülönítést.

**M – változatlan helyi kontroll.** A [történeti futtató](../follow-up/pilot.py) egyetlen karra bontott megfelelőjét használjuk, mert az eredeti két kart indít egymás után. A sorrenden és a kimeneti helyen kívül meg kell őrizni az eredeti promptot, JSON-sémát, parancsbeállításokat, időmérést és validálást. A [D.md](../follow-up/D.md) teljes szövegét az eredeti `\nSource JSON\n` elválasztó és a Python `json.dumps(data)` kimenete követi. A forrásfájlok rendezett, relatív POSIX-útvonalakkal szerepelnek, a README és a lockfile nélkül. Karakterre egyező bemenetet hash-sel ellenőrzünk. Csak olvasás, shell és tesztelés nélkül, egyetlen strukturált válasz a teljes megváltozott fájlokkal.

**I – szerkesztés és visszacsatolás.** Ugyanaz a forrás-JSON és ugyanazok a funkcionális mondatok. A D.md első mondatát megtartjuk, a `Use only the supplied source.` kezdetű részt a `Preserve previous behavior` előtti szóközig az alábbi angol szöveggel helyettesítjük, majd egy szóközzel folytatjuk az eredeti szöveget. A forrás a saját munkakönyvtárban is elérhető. A függőségeket az ellenőrző eszköz biztosítja.

> Work in the supplied project. Read and edit only your own application files. You may add or modify index.html and flat src/*.ts, src/*.tsx or src/*.css files. Do not delete files, install dependencies, change configuration, access the network, or use other projects. After editing, run dev-check. Use its feedback to fix failures and rerun it while time permits. Stop when it passes or you cannot make further progress. Leave your final changes on disk and report the last check result briefly. Do not return full file contents.

Az I futtató csak fájlolvasást, engedélyezett szerkesztést és az elkülönített `dev-check` műveletet kínálja. A megvalósítás előtt igazolni kell, hogy ezek a korlátok ténylegesen érvényesülnek. A modell nem kapja meg a végső teszteket, a Git-előzményt vagy az összehasonlítás kívánt eredményét.

**A tervezett dev-check** változtathatatlan külső parancs. Az aktuális forrás másolatán sorrendben típusellenőrzést, production buildet és egy külön, rövid böngészős próbát futtat. Az első hibánál megáll. A böngésző friss állapotban betölti a listát, kijelöli a „Pine trails” jegyzetet, ellenőrzi az „1 selected” feliratot, majd a „Star selected” és „Starred only” használata után csak ezt a jegyzetet várja. Végül a „Clear selection” után „0 selected” látható. Nincs rejtett kijelölés, előzmény vagy mentett nézet teszt ebben a próbában.

A válasz lépésenként sikerjelzés vagy az első hibás lépés neve és legfeljebb 2000 karakter diagnosztika, gépspecifikus útvonalak nélkül. Nincs megoldási javaslat. A parancs időkorlátja a fennmaradó idő, legfeljebb 60 másodperc. Minden hívásnál mentendő a forrás hash-e, az idő és az eredmény. A sikeres első próbát elfogadjuk. A javítási ciklusok száma lehet nulla. A kihagyott ellenőrzést protokolleltérésként jelöljük és az eredményt megtartjuk.

## 6. Végső értékelés

1. A lezárt kimenet M-ben a visszaküldött fájlok, I-ben a lemezen maradt forrásváltozások. Csak az [eredeti fájlnévminta](../follow-up/pilot.py) szerinti szövegfájl fogadható el. Törlés, átnevezés, szimbolikus link, konfiguráció- vagy adatváltozás érvénytelen kimenet. Azonos biztonsági ellenőrzést alkalmazunk mindkét karon, kézi javítás nélkül.
2. A végső fájlokat tiszta C másolatra helyezzük. Az I során készült build, gyorsítótár vagy teszteredmény nem használható fel. A [külső értékelő](../follow-up/evaluate.mjs) logikáját megőrizve külön fut a típusellenőrzés és a build, parancsonként 60 másodperces határral. Sikeres build esetén a [B](../../lab/browser.mjs), [C](../views.mjs) és [D](../follow-up/checks.mjs) tesztek egymástól elkülönítve futnak. Egy csomag az első hibánál áll meg. A további csoportok állapota „nem futott”.
3. **Elsődleges siker** csak a határidőn belül szabályosan befejezett, érvényes kimenet, két nulla kilépési kód és mindhárom sikeres csomag esetén áll fenn, pontosan 14 + 7 + 4 csoporttal. Az értékelő folyamat kilépési kódja önmagában nem elég. A JSON-jelentést és a kimeneti hash-t is vizsgálni kell.
4. Az időtúllépéskor maradt részleges I munkát külön jelöljük, nem minősül sikernek. A fejlesztői próba első zöld időpontja kizárólag I-re vonatkozik. A végső 25 csoport első sikerének időpontja ebből a tervből nem állapítható meg.

## 7. Naplózás és számítás

Minden tervezett cella előre azonosítót kap. A táblázat akkor is tartalmazza a sort, ha a futás kimarad. A protokoll és eredmények külön könyvtárba kerülnek, a történeti állományok változatlanok maradnak.

| Adat | Szabály |
| --- | --- |
| Azonosítás | Sorozat, blokk, pozíció, mód, változat, UTC-kezdés és -vég, környezet-, prompt-, bemenet- és kimenethash. |
| Kimenetel | CLI-státusz, kilépési kód, időtúllépés, protokolleltérés, típusellenőrzés, build, csomagonkénti állapot és első hiba. |
| Idő | Teljes CLI-idő és külön a külső értékelés ideje. I-ben külön az első fejlesztői próbáig és az első sikeres próbáig eltelt idő, valamint a próbák időtartama. A teljes időből kivont tesztidőt nem nevezzük modellidőnek. |
| Tokenek | Bemeneti, gyorsítótárazott bemeneti, kimeneti és ha elérhető, következtetési token. A részhalmazokat nem adjuk újra a teljes értékhez. Munkamenet-összesítőből az utolsó hiteles összeg, kizárólag körönkénti adatoknál egyedi körönként egyszeri összegzés. Ismeretlen jelentés vagy hiányos eseménysor esetén hiányzó adat. |
| Változás | C → végső forrás, fájlonként Python `splitlines()` és `SequenceMatcher(None, old, new, autojunk=False)`. Az összes nem egyenlő szakasz törölt és hozzáadott sorainak összege, üres sorokkal. Egy sor cseréje két sor. Az új fájl üresből indul. Külön számoljuk a ténylegesen változott és a visszaküldött fájlokat. |
| Iteráció | I-ben eszközhívások típusonként, fejlesztői próbák és javítási ciklusok. Egy ciklus egy hibás próba után módosított forrással megismételt próba. Változtatás nélküli ismétlés külön mező. M-ben ezek nem alkalmazhatók. |

A forrásváltozás a végállapot mérete. Az I-ben átírt, majd visszavont sorok nem láthatók benne. A teljes fájlokat visszaadó M és a fájlokat szerkesztő I tokenkülönbsége a válaszformátumot is tükrözi. Előfizetésből pénzbeli költséget nem számolunk. A napló csak engedélyezett mezőket, megtisztított hibákat és forrásváltozásokat tartalmazhat. Nyers eseményfolyam, titok, fiókadat vagy belső gondolatmenet nem archiválható.

## 8. Hibák, megszakítások és kiértékelés

- **Feladathiba** a hibás kód, érvénytelen válasz, tiltott fájlmódosítás, modell általi feladás vagy a 300 másodperces keret túllépése. Az elsődleges mutatóban sikertelen próbálkozás. Nincs újragenerálás.
- **Infrastruktúrahiba** az igazolt szolgáltatáskiesés, kvótahiba, gépleállás, sérült bemenet vagy értékelőhiba. A futást megőrizzük és a sorozatot felfüggesztjük. Bizonytalan okot külön jelölünk. Azonos környezet helyreállítása után csak az el nem kezdett cellák folytathatók. Értékelőhiba esetén kizárólag az azonos hash-ű lezárt megoldás külső ellenőrzése ismételhető, mindkét napló megőrzésével. Egy sikertelen alkalmazásteszt önmagában nem értékelőhiba.
- **Hiányzó adatok** esetén külön közöljük a tervezett, elindított, értékelhető, sikeres és infrastruktúra miatt kiesett futások számát. A hiányzó értéket nem helyettesítjük nullával. Hiányos blokkban csak a rendelkezésre álló párok értékelhetők. A sorozatot nem egészítjük ki utólag kedvezőbb megfigyelésekkel.

A jelentés először mind a 12 sort és a négy cella sikerarányát mutassa a tervezett három próbára, mellette az értékelhető próbák nevezőjével. Blokkonként külön tüntessük fel, hogy mindkét változat, csak V, csak R vagy egyik sem teljesített. A hiányos pár külön kategória.

A teljes CLI-időt és tokenfelhasználást minden megkezdett próbára közöljük státusszal együtt. Az időtúllépésnél a 300 másodperc elért határ, a sikerhez szükséges idő ismeretlen. Az elsődleges ráfordítási összevetéshez csak a mindkét oldalon sikeres párokat használjuk. Az így keletkező szelekciót a kiesett párok számával együtt jelezzük.

- A CLI-idő, kimeneti token és változott sorok páros különbsége blokkonként **R − V**, külön M-ben és I-ben. Negatív értéknél R mért értéke kisebb. A munkamód különbsége **I − M**, külön V-re és R-re.
- A négy sikeres cellát tartalmazó blokkokban feltáró jelleggel közölhető az **(I-R − I-V) − (M-R − M-V)** különbség. Ez megmutatja, mennyit változott a két implementáció közötti eltérés a munkamód váltásakor.
- Minden egyedi érték, páros különbség, elemszám, medián és minimum–maximum szerepeljen. A páros különbségek mediánját közvetlenül számoljuk. Egyetlen párnál csak az egyedi értéket közöljük. W és M esetén külön sorozatonkénti értékeket és mediánokat adunk meg, mesterséges párosítás nélkül.
- Külön jelöljük a gyorsítótárazott bemenetet, a futási pozíciót, a szélsőértékeket és a fejlesztői próba kihagyását. Ezek alapján utólag nem szűrünk. Nincs szignifikanciateszt, összesített győztes vagy általános keretrendszer-rangsor.

A végső beszámoló külön válaszoljon a három kutatási kérdésre, és sorolja fel a tervtől való eltéréseket. A módszer vagy a mintaszám későbbi módosítása új, külön jelölt sorozatot igényel.
