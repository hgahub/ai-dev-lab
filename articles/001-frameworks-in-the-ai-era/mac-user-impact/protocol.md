# Field notes · Mikor tudja a látogató használni a katalógust?

**v0.1 · 2026. december 17. · Előzetes mérési terv.** Még nincs futtató vagy mérési eredmény ehhez a protokollhoz. Az első éles futás előtt a tervet, a megvalósítást, a bemeneteket és a sorrendet verzióval és SHA-256 lenyomattal zároljuk. Az előellenőrzés miatt szükséges változás új verziót kap.

## 1. Mit állíthatunk majd?

A [korábbi Mac-mérésben](../mac-a-e/evidence/mac-a-e-002/article-review.md) az E fő párnál az első megnyitás tömörített választestei 4 683 és 71 255 bájtot tettek ki. A 66 572 bájtos eltérésből önmagában nem következik várakozási idő. Az új kísérlet azt méri, mennyi idő alatt jelenik meg a használható katalógus, és milyen gyorsan kap helyes választ a látogató egy tényleges keresésre.

Ez automatizált, ellenőrzött böngészőkísérlet. A teljesülő feladat közelebb áll a használathoz, mint a csomagméret. Az ember által észlelt sebesség, a feladat megértése, a lemorzsolódás és az éles forgalom eloszlása továbbra is nyitott kérdés. A 10 projekt ugyanannak az alkalmazásnak a változata.

**Elsődleges összevetés.** E1, korlátozott hálózat és 4× CPU-lassítás. A navigációtól az első helyes keresési eredmény megjelenítésének becsült időpontjáig tartó idő páros React − natív különbsége, külön az első és a visszatérő látogatáskor. E a legteljesebb alkalmazás. A terhelt profil tudatosan érzékeny helyzet, gyakoriságáról nincs adatunk. Mindkét látogatást közölni kell, akkor is, ha ellentétes a sorrend.

**Másodlagos kérdések.** Mekkora az eltérés változása visszatéréskor? Mennyi származhat a keresés előtti várakozásból, illetve a bevitel utáni frissítésből? Mi történik gyors hálózaton, lassítás nélkül? Hogyan alakul a kép A–D-ben? A profilok, állapotok és látogatások eredményeiből nem képzünk közös rangsort. Minden idő ms, minden méret bájt. A pozitív különbség hosszabb React-időt vagy több React-bájtot jelent.

## 2. Bemenetek és az összehasonlítás határa

- Az [A–E protokoll](../mac-a-e/protocol.md) első Windows-párjait használjuk. A1V/R, B1V/R, C1V/R, D1V/R, E1V/R. V natív TypeScript, R React + TypeScript. Az alkalmazáskód forrása a `5427a121340aac5f342798561ac55dff1b3a8ad6` commit. A [002 sorozat](../mac-a-e/evidence/mac-a-e-002/records.json) referenciája a `bf494329d5f9a0ed203d3da5edd1416a5d0cbd73` commit.
- Elsőként az archivált bemenet és jelentés offline egyezését ellenőrizzük. A tíz production distet egyszer állítjuk elő vagy a változatlan helyi 002 kimenetből olvassuk. Egyezzen a forrás, a teljes fájllista, minden nyers SHA-256, nyers és gzip-6 méret, a kilenc [katalógusrekord](../protocol.md) és a MIME-típus. Eltérés esetén megállás. A build és a telepítés kívül esik az időmérésen.
- Külön profilokkal előre lefut a korábbi 8/14/21/25/33 funkcionális ellenőrzéscsoport változatonként. Hibás projektet nem helyettesítünk. Az alkalmazásokhoz nem adunk saját ready jelet, előtöltést, mesterséges várakozást, módosított markupot vagy optimalizációt. A pár mindkét tagja azonos külső megfigyelőt kap.
- A-ban a katalógus a JS része. B–E-ben külön kérés, amelynek indulása a JS végrehajtásától is függ. A → B ezért architekturális váltás. A B–E szakaszt külön is közöljük. Az eredmény a konkrét fő útvonalra korlátozódik. Az alternatív C–E megoldások, a Mac D pilot és a Windows gép időadatai nem kerülnek a mintába.

## 3. Látogatások és kiszolgálás

A mintavételi egység egy állapot és profil egy blokkon belüli V/R párja. Mindkét változathoz saját, előzőleg nem létező Chrome-felhasználói könyvtár tartozik. Egy könyvtár pontosan két indítást él meg. A szerver, a port, az origin, az útvonalak, a tartalom és a válaszfejlécek szabályai a két látogatás között azonosak.

| Lépés | Hideg H | Visszatérő T |
|---|---|---|
| Böngésző | Új folyamat és üres tartós profil | Szabályos leállítás után új folyamat ugyanazzal a profillal |
| Belépés | Új előtérbeli lapról közvetlen navigáció a / címre | Ugyanígy, paraméter, előzmény és munkamenet-visszaállítás nélkül |
| Állapot | Nincs korábbi alkalmazásadat | Az első keresés utáni profil, további felhasználói módosítás nélkül |
| Feladat | Kilenc rekord, majd keresés | Kilenc rekord, majd ugyanaz a keresés |

A mérés a navigációnál kezdődik, a böngésző indítását kizárjuk. Indításkor csak üres lap lehet, azonos 1 s nyugalmi idővel a vezérlés felépítése után. Az eredmény után 2 s megfigyelés, majd az alkalmazáslap bezárása, üres lap mellett szabályos böngészőleállítás és a folyamat kilépésének ellenőrzése. A következő indításig 5 s szünet. A tényleges időköz naplózandó. Nincs reload, vissza gomb, élő JS-környezet, közös kapcsolat vagy BFCache. Ellenőrizzük az új dokumentumot, a navigation típust, a pageshow.persisted hamis értékét és az alapállapotot. Az előző keresés URL-jét nem nyitjuk meg. A tárhelyet nem töröljük. A visszatérés rövid időn belüli, azonos verzióra történik. A lemezes HTTP- és kódgyorsítótár, illetve egyéb profilhatások együtt érvényesülhetnek.

**HTTP-szerződés.** Egy helyi HTTP/1.1 szerver a 127.0.0.1 címen. Rögzített, mindkét oldalon azonos origin, soros kiszolgálás projektenként, projekten belül normál párhuzamos kérések. A nyers és előre tömörített tartalom memóriában. Azonos gzip-6, Content-Length, MIME, CSP és kapcsolatkezelés. Külső kommunikáció tiltva a böngésző és a hálózati környezet szintjén. Csak az engedélyezett fájlok érhetők el. Nincs TLS, DNS-késés, CDN, szolgáltatásmunkás vagy fejlesztői szerver.

| Erőforrás | Cache-Control | H várakozás | T várakozás |
|---|---|---|---|
| / és B–E catalog.json | no-cache, erős ETag a tömörített tartalomból | 200 és teljes törzs | If-None-Match esetén egyezésre 304, üres törzs |
| Tartalomazonosítós JS és CSS | public, max-age=31536000, immutable | 200 és teljes törzs | Helyi találat, nincs szerverkérés |

A 304 tartalmazza a megfelelő ETag és cache fejléceket. Feltétel nélküli GET-re mindig 200 érkezik. A korábbi [kiszolgáló](../mac-a-e/browser.mjs) no-store szabálya itt csak negatív kontroll. Tilos a HTTP-cache letiltása, a kérések elfogása vagy URL-ek egyedivé tétele. A [Playwright routing](https://playwright.dev/docs/api/class-browsercontext#browser-context-route) kikapcsolja a HTTP-cache-t.

Kérésenként egyeztetjük a szervernaplót, a böngésző hálózati eseményeit és a Navigation/Resource Timing adatokat. Külön jelöljük a 200, 304, igazolt helyi találat és ismeretlen eseteket. A 304-et a szerver dönti el, a böngésző összevont válasza félrevezető lehet. Helyi találathoz kell az erőforrás igazolt felhasználása, cache-jelzés és szerverkérés hiánya. A nulla transferSize önmagában kevés. Összegezzük külön a ténylegesen küldött tömörített törzseket és a böngésző által jelentett átvitelt. A 304 nulla törzse mellett is van hálózati forduló.

**A T besorolás alapja a látogatási előzmény.** A szabályos visszatérést cache-miss esetén is megtartjuk. Az elvárt mintát teljesítő részhalmaz külön érzékenységi nézet. Ha egy blokkban legalább két T látogatásban eltér a várt JS/CSS-minta, a következő blokk előtt külön profilon ismételjük meg a cache-kontrollokat. Sikeres kontrollnál folytatjuk, ellenkező esetben az érintett blokkot infrastruktúrahibásként kezeljük. Az eltérést kivizsgáljuk, nem válogatjuk ki a gyors találatokat. A H–T eltérés a teljes ismételt látogatás hatása, benne a kötött sorrenddel. A gyorsítótár önálló oksági hatásához külön randomizált cache-kísérlet kellene.

## 4. A feladat órája

Azonos, korán telepített, csak megfigyelő szkript minden dokumentumban. Az időalap a dokumentum performance.timeOrigin értékéhez viszonyított monoton idő. A navigáció kezdete 0. A Node és a szerver óráját nem vonjuk ki a böngésző órájából. A megfigyelő eseményeket pufferel, a mérési szakaszban nincs konzolfolyam, videó, képernyőkép vagy folyamatos távoli lekérdezés.

1. **Katalógus.** A dokumentum látható és fókuszban van. A Search mező üres, engedélyezett, szerkeszthető, a látómezőben és középen kattintható. A Topic alapértékű. A Notes lista mind a kilenc címet és témát az eredeti sorrendben tartalmazza, a státusz „9 notes”. Az első sor és a státusz látható, nincs betöltési vagy hibajelzés. A teljes lista egyidejű képernyőre férését nem követeljük meg. A CSS alkalmazását, a tényleges láthatóságot és az eltakarás hiányát is ellenőrizzük.
2. **Képkocka-közelítés.** A DOM-változásokat összevonva figyeljük. A jelölt állapotot két egymást követő requestAnimationFrame callbackben ellenőrizzük. Ha megszűnik, új jelölt kell. A második callbackben mért performance.now() a T_lista. A két időpont és a köztük eltelt idő is megmarad. Ugyanezt alkalmazzuk a keresés eredményére. A [requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) újrarajzolás előtt fut. Ez stabil, megjeleníthető állapot becslése, a tényleges pixel megjelenését nem bizonyítja. A megfigyelő azonos feltételre azonos munkát végezzen, ne minden egyes létrehozott listaelemre.
3. **Bevitel.** A T_lista jelére azonnal egy valódi böngészőszintű egérkattintás a mező közepére, majd egy kisbetűs m billentyűleütés. Nincs programozott fókusz, fill, értékadás, szintetikus DOM-esemény, emberi gondolkodási idő, automatikus ismétlés vagy rejtett locator-várakozás. Naplózzuk a megbízható pointerdown, keydown és input eseményeket capture fázisban, az esemény időbélyegét és a kezelés kezdetét. A mezőnek ténylegesen fókuszt kell kapnia.
4. **Siker.** A kereső értéke m, a lista egyetlen eleme „Moss atlas”, témája „Land”, a státusz „1 note”, a találat és a státusz látható. B–E-ben ellenőrizzük a q=m URL-paramétert is a megfigyelés végén. A második megfelelő képkocka időpontja T_találat. A 2 s utóablakban visszaálló vagy hibás eredmény instabil sikernek minősül, külön hibaként számoljuk. A visszaellenőrzés nem része a sikeridőnek.
5. **Határidők.** T_lista legfeljebb 15 000 ms, T_találat legfeljebb 20 000 ms a navigációtól. A túl korán próbált, elvesző kattintás vagy karakter feladathiba. Nem próbálkozunk újra. A 30 s külső felügyeleti korlát a vezérlés elakadására szolgál. Az alkalmazás lefagyását külön bizonyíték nélkül nem soroljuk infrastruktúrahibához.

| Mutató | Értelmezés |
|---|---|
| T_találat | Elsődleges idő a navigációtól a helyes válaszig, a szabványosított művelettel együtt |
| T_lista | Az első teljes katalógus képkocka-becslése. Önmagában nem bizonyít működő eseménykezelőt |
| pointerdown − T_lista | A vezérlő és a böngésző közti késés diagnosztikája |
| keydown − pointerdown | A fókuszálás és a billentyű elküldésének szakasza |
| T_találat − keydown | A keresés válaszidejének becslése a billentyű eseményidejétől |
| TTFB, FCP, utolsó LCP-jelölt az első bevitel előtt | Kontextus a betöltéshez, külön az elem típusával és a hiányzó értékek számával |

Az eseményidők azonos időalapját előre validáljuk. A főidőből utólag semmit sem vonunk le. A komponenseket mintánként bontjuk fel, a mediánjaikat nem adjuk össze. Az LCP megfigyelési ablakát a korai bevitel lezárhatja. Az egyetlen szkriptelt keresésből nem közlünk [INP-t](https://web.dev/articles/inp), és nem nevezünk meg emberi észlelési küszöböt. A feladat a teljes lista után indul. A betöltés közben gépelő látogató külön kérdés.

## 5. Környezet és profilok

Referencia az előző Apple M2 Pro, 16 GiB, hálózati tápon, energiatakarékosság nélkül. A tényleges macOS-, Node-, zlib-, Playwright Core- és Chrome-verziót, a futtató és a böngésző beállításait az első blokk előtt rögzítjük, végig változatlanul tartjuk. Chrome stable headless, 1280 × 800 CSS-pixel, DPR 1, en-US, UTC, azonos betűkészletek, üres bővítménylista. Egy mérőfolyamat, egyszerre egy aktív lap. Nincs párhuzamos build vagy más mérés. A gép ébren marad. A háttérterhelést, tápellátást, hőállapotot és a képkockaközök eloszlását blokkonként rögzítjük. A hiányzó hőadat ismeretlen érték.

| Kód | Letöltés / feltöltés | Cél RTT | CPU | Állapot |
|---|---|---:|---:|---|
| G1 | 40 / 10 Mbit/s | 20 ms | 1× | A–E |
| K4 | 1,6 / 0,75 Mbit/s | 150 ms | 4× | A–E |
| G4 | 40 / 10 Mbit/s | 20 ms | 4× | E |
| K1 | 1,6 / 0,75 Mbit/s | 150 ms | 1× | E |

A profilok szintetikusak. A K4 sem valódi telefon. E-ben a teljes 2 × 2 elrendezés lehetővé teszi, hogy külön változtassuk a CPU-t és a hálózati profilt. A sávszélesség és az RTT együtt változik. A–D-ben a két tényező hatása nem választható szét.

**Alkalmazás.** A későbbi futtató a Chrome DevTools Protocol hálózati és CPU-emulációját állítja be az üres lapon, navigáció előtt, minden új folyamatban. A hálózati késleltetés célja a táblázat szerinti egy kérés-válasz többlete, egyetlen helyen alkalmazva. Decimális Mbit/s × 1 000 000 / 8 bájt/s, csomagvesztés nélkül. A cél a párhuzamos kérések közös kerete. Naplózzuk a konkrét parancsokat, paramétereket és az elért kalibrációt. A szerver nem ad hozzá további késést. A cache-találatnak nem szabad hálózati késést kapnia. Ha a választott emuláció ezt nem teljesíti, módosított protokoll és új előellenőrzés szükséges. A CPU-szorzó beállítás, tényleges lassulását külön közöljük.

## 6. Előellenőrzés és kontrollok a későbbi futtatáshoz

Az előellenőrzés saját sorozata külön engedélyezendő. Sem az adatait, sem a bemelegítést nem keverjük az éles mintába. A feltételek szimmetrikusak. A hibát az okával együtt rögzítjük. Sikertelen kötelező kontroll esetén nincs éles indítás.

1. **Kalibráló oldal.** Saját egyszerű, az alkalmazástól független oldal minden profilon, öt ismétlés. Egy meleg kapcsolaton üres válasz medián többlete a lassítás nélküli referenciához képest a cél ± max(5 ms, 20%). Azonos típusú, nem tömörített 64 és 512 KiB próbatestek időeltéréséből számolt átviteli sebesség ±20%. Két párhuzamos 512 KiB válasz összesített sebessége is ebben a sávban legyen az első és utolsó adat között. Feltöltéshez ugyanilyen méretkülönbségű POST külön tesztvégponton. Rögzített, bemelegített főszálas számítás medián 4×/1× aránya 3–5 között legyen. Azonos, változatlan munka és ellenőrzőösszeg kell. A kalibráló oldal a mérőprofiloktól elkülönül.
2. **Pozitív cache-kontroll.** Változatlan próbaoldal két valódi indítással, ismert statikus erőforrással és újraérvényesített JSON-nal. Igazolni kell a 200 → helyi találat és a 200 → 304 átmenetet. Ugyanazon kis helyi erőforrás medián elérési ideje azonos CPU mellett K és G között legfeljebb 20 ms-mal térhet el öt próbában.
3. **Negatív cache-kontroll.** Külön profilban minden válasz no-store. A második megnyitáskor is teljes 200 válaszok szükségesek. A kiértékelőnek fel kell ismernie a hiányzó cache-hasznosulást. Egy visszajátszott hiányos naplót ismeretlenként kell jeleznie.
4. **Negatív használhatósági kontroll.** Külön tesztoldal kilenc helyes sorral és engedélyezett, de hatástalan keresővel. T_lista létrejön, T_találat nem. Egy másik változaton rossz cím, helyes darabszám mellett is hibát várunk. A rövid időre helyes, majd visszaálló eredmény instabil. A kontrollok nem módosítják a mért projekteket.
5. **Időmérés torzítása.** Szintetikus oldalon a helyes lista előtt, majd külön a találat előtt beillesztett 500 ms késés a megfelelő részidőben jelenjen meg öt páros próba mediánjában ±50 ms-on belül. A vezérlő késését azonnal kész oldalon is mérjük. E1V/R esetén mindkét fő profilon öt páros, váltott sorrendű diagnosztikai ismétlés teljes és minimális megfigyelővel. A minimális változat csak a navigációt és az FCP-t rögzíti, bevitel nélkül. A teljes változaton is elhalasztjuk a bevitelt az FCP utánig ebben a kontrollban. Ha az FCP medián páros eltolódása bármelyik oldalon meghaladja a 20 ms-ot, előbb fel kell tárni az okot. Ez a próba a későbbi DOM-megfigyelés költségét nem zárja ki.
6. **Teljes próbakör.** Mind a 12 állapot–profil kombinációban egy V/R pár H és T látogatással. Külön diagnosztikai képkockákon ellenőrizzük a tényleges láthatóságot, fókuszt és eredményt. Kérésenként egyezzen a várt cache-viselkedés és a H bájtszám a 002 archívummal. A H és T teljes feladata legyen sikeres. A hibát nem lehet a küszöb utólagos lazításával elfedni.

## 7. Előre rögzített sorrend és mintanagyság

A terv 24 teljes blokk, 6 munkamenetben, munkamenetenként 4 blokk. Minden blokkban 12 cella, cellánként két technológia és két látogatás. Ez **288 V/R pár, 576 önálló böngészőprofil és 1 152 tervezett navigáció**. Az E–K4 elsődleges kérdésre látogatásonként 24 páros különbség jut. A mintaszámot a sorrend kiegyensúlyozása és a futtatási költség határozza meg. Előzetes szórásbecslés hiányában nincs igazolt statisztikai erő egy adott ms-eltérés kimutatására.

1. A cellák indexe 0-tól 11-ig sorrendben A–E G1, A–E K4, E G4, E K1. Az alaplista 0, 1, 11, 2, 10, 3, 9, 4, 8, 5, 7, 6. A nullától számozott b blokkban minden elemhez hozzáadunk b-t modulo 12. A második 12 blokk ugyanazokat a sorokat ismétli. Minden cella minden sorszámra kétszer kerül, az előzményhatás blokkon belül kiegyensúlyozott.
2. A c cellában V kezd, ha ((b mod 12) + c + floor(b/12)) páros, egyébként R. A második ciklusban az azonos helyen fordított a kezdő technológia. Az egyik változat H és T látogatása egymást követi, utána a másiké. Mindkét kezdési irány cellánként 12 alkalom. A H mindig megelőzi T-t, ezért az időbeli sodródás teljesen nem választható le.
3. A sorrendlistát az indulás előtt fájlba írjuk és teszteljük a darabszámokat, pozíciókat, irányokat és azonosítókat. Munkamenetenként azonos bemelegítés külön profillal, mindkét E változatra egy H/T ciklus G1-en, váltott kezdéssel. A munkamenetek között legalább 10 perc szünet. Munkamenetenként az első blokk előtt és az utolsó után azonos kalibráció, minden blokk előtt táp- és környezetellenőrzés. A folyamatok szabályos kilépését meg kell várni.
4. Megállás csak előre rögzített hiba vagy a teljes terv vége miatt. Nincs időeredmény szerinti korai leállítás, plusz minta vagy kedvező napszak kiválasztása. A futás közben csak az épséget, a kontrollokat és a haladást figyeljük.

## 8. Hibák, kizárások és hiányzó adatok

- **Infrastruktúrahiba** a bizonyított vezérlési vagy szerverhiba, profilkeveredés, rossz emuláció, hibás hash, váratlan külső kérés, alvás, tápváltás vagy mérési események igazolt elvesztése. Megállás, nyers adatok megőrzése. Átmeneti hiba esetén az egész érintett blokk egyszer ismételhető eredeti sorrendben, tiszta profilokkal. Sikertelen záró kalibráció az érintett munkamenet mind a négy blokkját érvényteleníti. Ismételt hiba, kód- vagy verzióváltás esetén új sorozat kell. Az eredeti és a pótlás külön azonosítót kap.
- **Feladathiba** a hiányzó, hibás vagy instabil eredmény, az alkalmazáshiba és a határidő túllépése. Ezek az értékelt próbák között maradnak. Nincs automatikus pótlás. Ha H hibás, T akkor is megkísérlendő, ha a profil épen lezárható. Jelöljük a sikertelen előzményt. Ha T lehetetlen, külön hiányzó próbát közlünk, nem állítjuk sikeres visszatérésnek.
- A lassú, de érvényes mintát, nagy terhelést, szokatlan képkockaközt, cache-misst vagy egyik technológia kedvezőtlen eredményét nem szűrjük ki. A bizonytalan hibákat külön közöljük. A korrigált és eredeti esetszámok legyenek visszavezethetők a tervhez. Hiányos sorozatból csak részleges eredmény készül.

## 9. Kiértékelés és közlési szabályok

Minden cellában és látogatástípusban először a tervezett, megkísérelt, érvényes, sikeres, hibás és hiányzó eseteket közöljük, valamint a csak V, csak R, mindkettő és egyik sem sikeres párok számát. Az időeloszlás feltételes a sikerre. Eltérő sikerességnél a gyorsabb sikeres részhalmazból nem hirdetünk győztest.

- Sikeres páronként ΔH = R_H − V_H és ΔT = R_T − V_T. A fő becslés a különbségek mediánja, az egyedi pontokkal, kvartilisekkel, tartománnyal és a pozitív/nulla/negatív párok számával. Külön adjuk meg a két oldal saját mediánját. A négyesekre D = ΔT − ΔH. Negatív D a React előjeles többletének csökkenését jelzi. Az abszolút rés változását külön számoljuk. A technológiánkénti T − H is szerepeljen.
- A másodlagos E-profilkontrasztok azonos blokkon és látogatáson belül készülnek. Hálózati különbség például ΔK4 − ΔG4, CPU-különbség ΔK4 − ΔK1. A kölcsönhatás (ΔK4 − ΔG4) − (ΔK1 − ΔG1). Csak teljes összevetésekből számolunk. Közöljük a hiányzókat és az összes profilt.
- A kvartilis lineáris interpolációjú, indexe (n−1)p. A két elsődleges medián és D bizonytalanságára 10 000 munkamenet-szintű bootstrap ismétlés, rögzített 20261217 maggal, rögzített generátorral (PCG64). Ismétlésenként hat teljes munkamenetet választunk visszatevéssel, az összetartozó sorokat együtt tartjuk. A 2,5 és 97,5 százalékos határok leíró jellegűek. Hat munkamenet kevés, a hosszabb távú géphatást nem fedi le. Hiányos elsődleges párok esetén a teljes esetek pontjait és hiányát mutatjuk intervallum nélkül. Munkamenetenkénti és egy-egy munkamenetet kihagyó mediánok kötelezőek.
- A hibákra külön érzékenységi nézetben minden megkísérelt, de sikertelen feladat 20 000 ms büntetést kap. Ez egy előre választott veszteségfüggvény, nem megfigyelt idő. Az infrastruktúra miatti hiányokat nem töltjük ki. Mutassuk meg külön a szabályos cache-mintát, a két kezdési sorrendet, az első és második ciklust, az időbeli trendet és a vezérlő késését. Ha az irány megfordul, a következtetés feltételes.
- Az elsődleges eltérést csak akkor nevezzük következetes irányúnak, ha minden elsődleges pár sikeres, a leíró intervallum teljesen az egyik oldalon van, és a kezdési irányok, valamint a munkamenet-kihagyások mediánjai ugyanilyen előjelűek. Máskor a bizonytalanságot nevezzük meg. Ez előre választott közlési szabály. Nincs szignifikanciateszt, utólagos egyenértékűségi határ vagy sok mutató közül kiválasztott legjobb eredmény. A nullát átfogó tartományból nem következik azonos élmény. Képkockányi eltérést a mért képkockaköz és a vezérlő zajának fényében közöljünk.

## 10. Bizonyíték és az első cikk

A későbbi eredménykönyvtár a repón kívül legyen. A terv, verziók, bemeneti és kimeneti lenyomatok, fejlécek szabályai, kalibrációk és kontrollok mellé próbánként kerüljön a munkamenet, blokk, pozíció, projekt, profil, H/T, előzmény, kísérletszám, állapot, időbélyegek, kérések, cache-bizonyítékok, hibakód és kizárási ok. A jelentés az adatfájlokból újraszámolható legyen új böngészőindítás nélkül. Az ellenőrző utasítsa el a hiányzó azonosítót, kettős beszámítást, felcserélt párokat, lehetetlen időrendet és a tervtől eltitkolt eltérést.

A Chrome-profilok, cookie-k, tárhelytartalom, abszolút útvonalak, gépazonosítók és teljes hálózati naplók nem publikálhatók a kivonatban. Csak az engedélyezett relatív erőforrásnevek és mérési mezők kerülhetnek bele. A privát ideiglenes profil a lezárt pár naplóinak ellenőrzése után törlendő. A diagnosztikai felvételek külön maradnak.

A cikk fő ábráján az E–K4 hideg és visszatérő páros időeltérései azonos ms-skálán, látható nullával szerepeljenek, mellettük a sikeresség és a ténylegesen újraküldött bájtok. A gyors profil ugyanott kapjon helyet. A–E részletes táblázat, a két kiegészítő E profil és az érzékenységi nézetek a mellékletbe kerüljenek. A 002 bájtadataival csak a hideg választesteket egyeztetjük. Windows-idők, buildidők és felhasználói idők nem összegezhetők.

**A cikkben védhető állítás formája.** „Ezen a gépen, ezzel a hálózati profillal és cache-szabállyal a két megvalósítás között ekkora időeltérést mértünk az első helyes keresési eredményig. Visszatéréskor ennyi erőforrást kellett ismét lekérni.” A React önálló költségére, a felhasználók által érzékelt gyorsaságra vagy üzleti megtérülésre ebből nincs becslés.

**Ha emberi hatást akarunk állítani**, külön, előre tervezett vizsgálat szükséges. Önkéntes résztvevők véletlenszerűen kapjanak egyetlen, technológianév nélküli változatot. Ugyanazon eszközön térjenek vissza, rögzített időközzel, kiegyensúlyozott sorrendű, hasonló nehézségű keresési feladatokkal. Elsődleges eredmény lehet az önálló helyes megoldás aránya adott időn belül. Külön rögzítendő a tényleges feladatidő, hibázás, észlelt várakozás és a vissza nem térők aránya. A tanulás és a cache hatása itt is összekeveredhet. A mintaszámot előzetes pilot és érdemi hatásküszöb alapján kell tervezni. Ez a lépés kívül esik a mostani laborprotokollon.
