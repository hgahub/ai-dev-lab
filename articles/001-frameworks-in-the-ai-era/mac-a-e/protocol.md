# A–E állapotok egységes technikai mérése a Macen

**v0.1 · 2026. december 16. · Tervezet a futtató elkészítése előtt.** Ez a dokumentum nem tartalmaz új mérési eredményeket. A korábbi [Windows A/B](../SUMMARY.md), [C](../maintenance-pilot/SUMMARY.md), [D/E](../maintenance-pilot/follow-up/SUMMARY.md) és [Mac D](../maintenance-pilot/mac-d/evidence/mac-d-004/SUMMARY.md) megfigyeléseket ismerjük. A kérdéseket, bemeneteket, sorrendet és kizárási szabályokat a Mac-adatok megtekintése előtt kell véglegesíteni. A méréshez nem kell modellhívás.

## 1. Kérdések és döntési szabályok

A Field notes kilenc azonos rekordot megjelenítő, öt egymásra épülő változatát vizsgáljuk. V a natív TypeScript, R a React + TypeScript. Az összehasonlítás egysége az azonos funkciókat ellátó V/R pár egy adott állapotban. A tíz projekt öt párt alkot. Az ismételt build ugyanannak a forrásnak az ismételt megfigyelése.

**Elsődleges kérdés.** Mekkora a két megvalósítás közti különbség az első megnyitáskor letöltött összes HTTP-választörzs tömörített méretében, és hogyan változik ez A-tól E-ig? A felhasználó által elért működő kezdőállapotot tesszük összehasonlíthatóvá. A-ban az adat a JS része, B–E-ben külön kérés. A csak JS-re korlátozott különbség ezért félrevezető lehet az A → B átmenetnél.

**Másodlagos kérdések.** Hogyan változik a kezdeti JS, a teljes alkalmazásforrás és a konfiguráció mérete, a telepített függőségek összetétele és a meleg production build ideje? A feladatok teljesítése összehasonlíthatósági feltétel. A plusz tesztek száma nem bonyolultsági pontszám.

Minden mutatóra közöljük az öt pár mindkét értékét és az előjeles különbséget. A pozitív érték azt jelenti, hogy R értéke nagyobb. Az alábbi szabályok rögzítik a későbbi értelmezést.

- Állapotonkénti eltérés: `G(s) = R(s) − V(s)`. A relatív eltérés `100 × G(s) / V(s)`, kizárólag pozitív nevezővel. A fő ábrán bájt szerepeljen. A kis natív nevező felnagyíthatja a hányadost.
- Növekmény technológiánként: `X(s) − X(s−1)`. Az eltérés változása `G(s) − G(s−1)`. A végpontok különbsége `G(E) − G(A)`. A B–E változást külön is közöljük, mert ott egységes az adatbetöltés.
- A rés akkor szűkült, ha az abszolút nagysága csökkent. „Minden lépésben” csak mind a négy átmenet azonos iránya esetén írható. Az arány csökkenése önmagában nem jelenti az abszolút rés csökkenését. Előjelváltásnál közöljük a szomszédos konkrét állapotokat. Köztes vagy jövőbeli metszéspontot nem becslünk.
- A buildidő külön, blokkpárok alapján elemzendő. Bájtokat, sorokat és időt nem súlyozunk közös pontszámmá. Az itt vizsgált adatokból gazdasági megtérülési pont nem számítható.

## 2. Bemenetek és származás

A források referenciája a `5427a121340aac5f342798561ac55dff1b3a8ad6` Git-commit. A mérési kód és ez a protokoll későbbi, külön rögzített verziót kap. Az útvonalak a cikk könyvtárához viszonyítottak. A táblázatban P = `maintenance-pilot`, F = `maintenance-pilot/follow-up`, X = `vanilla-typescript` vagy `react-typescript`. A „+” a jobb oldali fájlok relatív útvonal szerinti ráírását jelenti friss másolatban.

| Állapot | Funkció | Elsődleges forrás mindkét oldalon | Kötelező ellenőrzés |
|---|---|---|---|
| A | Beágyazott katalógus, keresés, szűrés | `baseline/X` | [A archívum](../evidence/baseline.json) |
| B | Aszinkron katalógus, URL, hiba és újrapróbálás | `demos/X` | [B archívum](../evidence/maintenance.json) és a [C bemenete](../maintenance-pilot/manifest.json) |
| C | Rendezés és mentett nézetek | `P/snapshots/X + P/runs/pair1/X/files` | Az eredmény egyezzen a [D bemenetével](../maintenance-pilot/follow-up/D/manifest.json) |
| D | Többszörös kijelölés és csoportos csillagozás | `F/D/snapshots/X + F/D/runs/pair1/X/files` | Az eredmény egyezzen az [E bemenetével](../maintenance-pilot/follow-up/E/manifest.json) |
| E | Címszerkesztés, validáció, mentés és visszavonás | `F/E/snapshots/X + F/E/runs/pair1/X/files` | [E eredményei](../maintenance-pilot/follow-up/E/results/) és az egészséges URL-viselkedés |

**Miért ez az útvonal?** Az eredeti Windows-lánc a legelső, mindkét oldalon sikeres párt vitte tovább. Mindhárom esetben ez a pair1. A későbbi Mac D megoldásokból egyik sem volt az archivált E szülője. A fix bemenete szándékosan hibás. Sem azt, sem a javítás utáni kimenetet nem helyettesítjük be E helyére. A fő útvonalat eredménytől függetlenül megtartjuk.

### Kötelező érzékenységi vizsgálat

C, D és E esetén a megfelelő saját fázisbemenetre a Windows pair2 és pair3 fájljait is külön-külön ráírjuk. Ez további 12 projekt. Mindegyikre azonos forrásleltár, csomagleltár, típusellenőrzés, egy production build, funkcionális ellenőrzés és három friss betöltés vonatkozik. A fő mérés időzített blokkjaiba nem kerülnek. A fő sorozat után, C, D, E sorrendben, pair2-nél R–V, pair3-nál V–R sorrendben futnak.

Fázisonként mutassuk meg a három páros méret- és sorkülönbséget, minimumot, maximumot és az előjel egyezését. Ha az irány eltér, a megfigyelést implementációfüggőként jelöljük. Az alternatívák minden fázisban ugyanabból a rögzített szülőből indulnak. A három pár nem alkot három független fejlődési útvonalat. A Mac 003/004 D fájlokból később külön vizsgálható a munkamód szerinti eltérés.

### Forrásellenőrzés

1. A referencia-commit követett fájljait materializáljuk a repón kívül. Ne másoljunk lokális `node_modules`, `dist`, gyorsítótár vagy mérési kimenet könyvtárat. Ne írjunk az archívumba. A relatív fájllista rendezett, a szöveg UTF-8 és LF, a hash SHA-256. A váratlan fájl, útvonalütközés, szimbolikus link, törlés vagy eltérő lenyomat megállítja az összeállítást.
2. Ellenőrizzük a rövidítetlen bemeneti fájllistákat, az eredeti [befagyasztott teszteket](../maintenance-pilot/follow-up/frozen.json), a fázisonkénti manifestet és a párok mentett sikerét. Ahol van overlay-hash, minden ráírt fájlt ellenőrizzünk vele. A C párfájlok eredeti forrása a referencia-commit fája. Az összes összeállított projekt teljes fájllistáját és hash-eit még telepítés előtt rögzítsük.
3. Az [eredeti kilenc rekord](../protocol.md) sorrendjét és mezőit strukturáltan ellenőrizzük. A-ban `src/catalog.json`, máshol `public/catalog.json`. A package.json, a lockfile és a tsconfig egyezőségét technológián belül ellenőrizzük. A V/R közötti JSX-, típus- és React-függőségbeli eltéréseket leltározzuk. Nem optimalizálunk, formázunk vagy szervezünk át kódot.
4. Az előzetesen nem várt eltéréseket külön jegyzőkönyvezzük és azonosítsuk az okukat. Hibás bemenet helyett tilos a következő sikeres párra ugrani. A mérés végén a forrásokat újból ellenőrizzük.

## 3. Környezet és előellenőrzés

A cél az előző [Mac-környezet](../maintenance-pilot/mac-d/evidence/mac-d-004/environment.json). Apple M2 Pro, ARM64, 16 GiB, macOS 27.2.1, Node 22.21.0, npm 11.17.0, Chrome 159.0.8154.59, Playwright Core 1.66.0. Ezek referenciaértékek. Az elérhető tényleges verziókat indulás előtt rögzítjük, a Windows-verziókhoz nem igazítjuk utólag a számokat.

- Rögzítendő a macOS buildje, CPU és magok száma, RAM, Node/V8/zlib, npm, Vite, TypeScript, React, React DOM, Chrome és Playwright tényleges verziója, a nyelv, időzóna, fájlrendszer, energiaüzemmód, böngészőindítási kapcsolók és a futtató hash-e. A sorozat végén és minden időblokk előtt ellenőrizzük a releváns verziókat. Váltáskor az addigi eredmények külön sorozatban maradnak.
- Hálózati tápegység, stabil energiaüzemmód, alvás nélkül. Ne fusson párhuzamos build, modellfeladat, frissítés vagy indexelési munka. Jegyezzük fel a hőterhelésre, memórianyomásra vagy háttérterhelésre vonatkozó elérhető jelzéseket. A hiányzó szenzoradat legyen ismeretlen. CPU-órajel vagy üres OS-cache nem feltételezhető.
- Minden projektnek saját, lockfile alapján előkészített függőségfája legyen az eredeti `npm ci --ignore-scripts --no-audit --no-fund` beállítással. A lab ettől külön települ. A telepítés időtartama nem mért eredmény. Tilos az npm automatikus javítása, csomagfrissítés, globális Vite, közös szülőből feloldott modul vagy eltérő buildkapcsoló. A futtató ellenőrizze a feloldott csomagok helyét.
- Ugyanazon helyi köteten, azonos könyvtármélységben, rövid azonosítókkal dolgozzunk. Minden build azonos környezetben, külső hálózat nélkül, csak a saját projekt, az eszközlánc és a szükséges rendszerkönyvtárak elérésével fusson. A sandbox inicializálása az időmérési határon kívül legyen. A böngésző csak a saját loopback szerverét érhesse el.
- A későbbi előellenőrzés először szintetikus példán vizsgálja a tömörítést, a HTML beszámítását, a külön JSON-kérést, az ismételt kérés kétszeri elszámolását és az eltérő bájtszám szándékos elutasítását. A hibás [fix kontrollok](../maintenance-pilot/follow-up/fix/snapshots/) mindkét oldalon bukjanak el az elvesző rendezés próbáján. A negatív kontroll külön munkaterületet és böngészőprofilt kap. Ha átmegy, a mérési sorozat nem indulhat.

## 4. Funkcionális összehasonlíthatóság

Minden projekten külön `npm run typecheck`, majd `npm run build` szükséges nulla kilépési kóddal. A fő tíz projektnél ez a build a bemelegítés. A kiértékelés a production kimenetet használja. Az eredeti tesztcsomagok új kontextusban, egymástól elkülönítve fussanak. Egy csomag első hibájánál megáll, a többi csomagot külön próbáljuk. A kimaradó csoport „nem futott”.

| Állapot | Kötelező csoportok | Összesen |
|---|---|---:|
| A | A alapviselkedés | 8 |
| B | B, az A elvárásaival együtt | 14 |
| C | B + 7 mentett nézet | 21 |
| D | B + C + 4 kijelölés | 25 |
| E | B + C + D + 5 szerkesztés + 3 egészséges URL-próba | 33 |

Az [A/B teszt](../lab/browser.mjs) A-nál az aszinkron kiegészítés nélkül fut. Az A/B és [C](../maintenance-pilot/views.mjs) modulokhoz azonos [Mac billentyűs adaptert](../maintenance-pilot/mac-d/keyboard.mjs) használunk. A natív listákon a W, T és H billentyűket használja a Windows nyilai helyett. A [D, E és URL](../maintenance-pilot/follow-up/checks.mjs) csomagok változatlanok. Az E állapotban a fix nevű három próbát a hibátlan forráson futtatjuk. A Mac D futtató önmagában nem fedi le az öt állapotot.

A sikerhez a csoportszám és minden alkalmazandó státusz egyezzen. Hibás párra a nyers adat megmarad, funkcionálisan egyenértékű összevetést nem közlünk. A fázisok között növekvő tesztszám nem gyengítheti a korábbi elvárásokat. Az eredmény csak a vizsgált viselkedésekre vonatkozik.

## 5. Kezdeti letöltés

A funkcionális tesztektől külön mérünk. Az [eredeti szerver](../lab/browser.mjs) tömörítési módját megtartjuk, a kérésnaplót minden válaszra kiterjesztjük. A régi `browser.sent` több navigációt fog át, ezért nem használható az első oldal teljes forgalmaként.

1. Lokális HTTP/1.1, `127.0.0.1`, azonos MIME-szabályok, válaszonként külön gzip 6, `Cache-Control: no-store`. Az első dokumentum a `/` útvonalról, query és fragment nélkül érkezik. A szerver csak a saját dist könyvtárából szolgál ki. Nincs Vite dev szerver, útvonal-elfogás, mesterséges késleltetés vagy hibainjektálás a bájtmérés alatt.
2. Azonos headless Chrome, 1280 × 800 CSS-pixel, DPR 1, azonos nyelv és időzóna. Projektenként három betöltés, mindegyik külön friss böngészőkontextusban, üres tárolóval és letiltott service workerrel. Körönként minden projekt egyszer következik az első három buildblokk sorrendjében. Az érzékenységi mintáknál a saját rögzített sorrendjük ismétlődik.
3. Betöltésenként új szervernapló. A kilenc helyesen rendezett rekord és a megfelelő darabszám megjelenése, a dokumentum betöltődése és az utolsó befejezett kérés utáni 1000 ms nyugalom együttesen zárja a megfigyelést. Legfeljebb 30 s. Nincs kattintás, újratöltés vagy további navigáció. Később induló kérésekről nem teszünk állítást.
4. Rögzítsük az összes HTTP-válasz útvonalát, státuszát, típusát, nyers és tömörített törzsének bájtjait, a tömörítetlen tartalom hash-ét és a böngésző méretadatait. A HTML a Navigation Timing bejegyzésből, a többi a Resource Timing bejegyzésekből származik. Egyeztessünk kérésenként a szervernaplóval, ismétlődő URL-nél előfordulásonként. Azonos fájl két letöltése kétszer számít. Beágyazott data URL-hez nincs további HTTP-válasz.
5. **Elsődleges érték** az összes első betöltési válasz `encodedBodySize` összege bájtban, a HTML-t is beleértve. Közöljük a HTML, JS, CSS, JSON és egyéb kategóriákat, a kérésdarabszámot és a `decodedBodySize` összeget is. A-ban a katalógust nem számoljuk kétszer. B–E-ben a külön katalóguskérés kötelező. A JS-részösszeg a régi Windows-mutató megfelelője. A `transferSize` csak külön böngészőbecslés. A HTTP-fejlécek, TCP/TLS és az összes hálózati csomag pontos mérete kívül esik az elsődleges mutatón.
6. Váratlan 4xx/5xx, átirányítás, cache-találat, külső kérés, hiányzó bejegyzés, bájteltérés, oldalhiba vagy hibás kezdőállapot érvénytelen betöltés. A három betöltésben azonos válaszhalmazt és méreteket várunk. Eltérésnél mindhárom naplót megtartjuk, az eltérést kivizsgáljuk. Átlagolással nem fedjük el. Három azonos érték egyetlen ellenőrzött méretadat.

A teljes dist fájlleltárát külön közöljük, a ténylegesen le nem töltött állományokkal együtt. A localhost és a rögzített gzip-beállítás miatt az eredményből nem számítunk valós betöltési időt vagy felhasználói sebességelőnyt.

## 6. Meleg buildidő

A cél egy már telepített projekt önálló, teljes production buildjének falióra szerinti ideje. Az [eredeti mérőprogram](../lab/measure.mjs) hat ismétlését tízre emeljük, így az öt fázis minden pozícióba kétszer kerülhet. A Windows eredményei külön történeti adatsor maradnak.

- A tíz fő projekt telepítését és típusellenőrzését fejezzük be előre. Projektenként egyszer építsünk időzítésen kívül, az első blokk sorrendjében. A bemelegítő build idejét külön tároljuk. A funkcionális próbák után zárjuk le a böngészőt és a szervereket. Ezután tíz blokkban egymás után végezzük a 100 időzített buildet. A hálózati méretellenőrzés ezek után következik.
- A kezdeti dist tartalmát a Vite saját alapértelmezett takarítása kezeli. Két futás között nincs kézi törlés vagy kényszerített OS-cache-ürítés. Minden build új npm-folyamat. Ne legyen fejlesztői szerver, watcher, párhuzamos fordítás, típusellenőrzés vagy külön böngésző a mért időben.
- Az azonos Node-folyamat monotón órával mérjen közvetlenül a Node + npm CLI `run build` gyermekfolyamat indításától a kilépéséig, azonos kimenetkezeléssel. A folyamatindítás és a dist írása beleszámít. A hash-elés, napló mentése és környezetvizsgálat nem. Ezredmásodpercben a nyers értékeket mentsük, csak közléskor kerekítsünk.
- A sorrend rögzített, kiegyensúlyozott. A szomszédos V/R párokat nem szakítjuk meg más projekttel. Az utolsó öt blokk az első öt fázissorrendjének tükörképe, fordított technológiai sorrenddel. A táblázat utolsó oszlopa az adott blokk mind az öt párjára érvényes.

| Blokk | 1. | 2. | 3. | 4. | 5. | Páron belül |
|---|---|---|---|---|---|---|
| 1 | A | B | E | C | D | V–R |
| 2 | B | C | A | D | E | R–V |
| 3 | C | D | B | E | A | V–R |
| 4 | D | E | C | A | B | R–V |
| 5 | E | A | D | B | C | V–R |
| 6 | D | C | E | B | A | R–V |
| 7 | E | D | A | C | B | V–R |
| 8 | A | E | B | D | C | R–V |
| 9 | B | A | C | E | D | V–R |
| 10 | C | B | D | A | E | R–V |

Minden fázisban ötször V, ötször R kezd. A szomszédos fázisok minden irányított párosa kétszer fordul elő blokkon belül. Ez nem szünteti meg a hőmérséklet vagy az OS-cache minden hatását.

Minden build után a dist útvonalankénti, nyers fájlbájtokra számított SHA-256 jegyzékét vessük össze a bemelegítő buildével. Így a funkcionális próba és a bájtmérés bizonyíthatóan azonos kimenetre vonatkozhat. Eltérés esetén jelöljük a nem determinisztikus kimenetet és tartsuk meg a különböző változatokat. Az azonosság tisztázásáig a projekt ne kapjon egyetlen reprezentatív méretértéket.

**Közlés.** Projektenként az összes minta, medián, minimum, maximum és medián abszolút eltérés szerepeljen. Páros mutató minden fázisban a tíz blokkon belüli `R_ms − V_ms` mediánja, az előjelek száma és a két kezdési sorrend szerinti bontás. Páros elemszámnál a medián a két középső érték átlaga. Az önálló mediánok különbsége eltérhet a páros mediántól. Ha a két kezdési sorrendben ellentétes az irány, ezt kiemeljük. Nincs kiugróérték-törlés, szignifikanciateszt vagy más gépre kivetített sebességállítás.

## 7. Forrásméret és függőségek

| Mutató | Egységes szabály |
|---|---|
| Alkalmazáskód | Az index.html, az alkalmazás TS/TSX- és CSS-fájljainak nem üres fizikai sorai, fájlonként. LF-normalizálás után a trim eredménye legyen nem üres. A komment beleszámít. Külön HTML, TS/TSX és CSS részösszeg. |
| Konfiguráció | package.json és tsconfig.json ugyanezzel a szabállyal. Az alkalmazáskódot önállóan és konfigurációval együtt is közöljük. |
| Kontrollmutató | Ugyanezen fájlok UTF-8 bájtjai LF-normalizálás után. A katalógus, lockfile, README, generált állományok, külső tesztek és lab mindkét forrásmutatóból kimaradnak. Ismeretlen fájltípusnál kötelező a besorolás tisztázása. |
| Függőségek | Az npm által telepített helyek a node_modules/.package-lock.json packages mezőjéből. A gyökér, a lab és a nem telepített platformcsomagok nélkül. A dev jelölés fejlesztői, minden más futásidejű, a megosztott elem egyszer számít. Közvetlen, ha gyökérszintű útvonala megfelel a megfelelő manifest-deklarációnak. A külön telepített beágyazott példányokat külön számoljuk. |
| Közlendő leltár | Közvetlen és tranzitív, futásidejű és fejlesztői bontás, relatív hely, név és verzió. Az azonos név–verzió párok egyedi száma kiegészítő adat. |

A forrásváltozás két végállapot nettó különbsége. A korábbi AI-pilot hozzáadott és törölt, üres sorokat is tartalmazó diffje más mennyiség. Az azonos sorszám nem azonos munkaráfordítás. A függőségek cseréjét a C–E feladatok tiltották, ezért a változatlan leltár várható kontroll. A telepített csomagszám nem a böngészőben ténylegesen futó modulok száma, és nem biztonsági minősítés.

## 8. Hibakezelés és nyomon követhetőség

- A futtató külön, új sorozatkönyvtárba dolgozzon. Előre hozzon létre tervet minden mintával. Azonosító, fázis, változat, szülőpár, blokk, pozíció, kezdési sorrend, státusz és hibakategória akkor is legyen, ha a minta kimaradt. A helyi részletes diagnosztika maradjon privát.
- A típusellenőrzés és a build határa külön-külön 60 s, a funkcionális csomagoké egyenként 180 s. A teszt belső határait nem hosszabbítjuk. A határidő túllépésekor a teljes folyamatcsoportot le kell állítani. A timeout jobb oldalon cenzorált megfigyelés, nem pontos időérték.
- Az alkalmazás hibáját és a valódi lassú mintát megtartjuk. Nincs eredmény alapján indított ismétlés. Gépaltatás, folyamatösszeomlás, verzióváltás vagy megszakadt naplózás esetén a futás szünetel. Bizonytalan okot külön jelöljünk. Ha a környezet vagy a mérőkód megváltozik, új sorozat indul, a régi megmarad. Egy igazoltan megszakadt blokk helyreállított azonos környezetben egyszer egészében pótolható, külön azonosítóval. Mindkét naplót közölni kell, a fő összevetésben csak az eredeti teljes blokkok szerepelnek, a pótlás külön érzékenységi eredmény.
- Hiányos sorozatnál a tervezett és tényleges nevezőket, valamint a kieső párokat külön közöljük. Páros időhöz két sikeres build kell ugyanabban a blokkban. Hiányos vagy hibás állapot esetén nem állítunk teljes A–E trendet. Hibás elsődleges mérés miatt nem választunk utólag kedvezőbb másodlagos mutatót.
- Az offline ellenőrző olvassa vissza a fájllistákat, hash-eket, a tervet és a tényleges sorrendet, a tesztcsoportokat, a kérésenkénti bájtegyezést és a nyers időket. Az összes táblázatot ezekből számolja újra. A publikálható kivonatban csak relatív útvonalak és engedélyezett mezők szerepeljenek, személyes vagy hitelesítési adat, teljes környezeti változólista és nyers parancssor nélkül.

## 9. A cikkhez készülő eredmények

1. **Funkcionális és származási táblázat.** A tíz fő projekt és a tizenkét alternatíva, pontos szülőpár, teszteredmény, eltérés és kizárás.
2. **Kezdeti válaszméret.** Öt pár egymás melletti oszlop, nulláról induló bájtskálán, tartalomtípusonként bontva. Külön táblázat a kis értékekhez, kérésszámhoz, R−V különbséghez és állapotok közti növekményhez. A Windows A/B JS-megfigyelésekhez csak az új JS-részösszeget hasonlítsuk. Eltérés esetén előbb a nyers dist fájlokat, a tömörítést és a verziókat vizsgáljuk.
3. **Forrás és függőségek.** Kód, konfiguráció, együtt számolt méret és leltár. C–E mellett látszódjon a három megvalósítás szóródása. A fázistengely kategóriákat jelöl, nem egyenletes léptékű komplexitást.
4. **Buildidő.** Minden blokkpár pontjai és előjeles különbségei. A Windows és Mac mintákból ne képezzünk közös eloszlást.
5. **Korlátok.** Egy kilencrekordos alkalmazás, közös eredetű kód, egy Mac, egy böngészőcsatorna, egy tömörítési beállítás. A betöltési idő, interakciós késleltetés, memória, hozzáférhetőség, emberi karbantartási munka és AI-költség külön vizsgálatot igényel. A keretrendszer általános értékéről ez a sorozat önmagában nem dönt.

**Tervezett fő darabszámok.** 10 fő projekt, 10 bemelegítés, 100 időzített build, 12 további változat egy-egy külön builddel, 22 funkcionális ellenőrzéssor és 66 elkülönített első betöltés. A szintetikus és hibás bemenetes előellenőrzések ezen felül értendők. Új AI-generálás nincs a tervben.
