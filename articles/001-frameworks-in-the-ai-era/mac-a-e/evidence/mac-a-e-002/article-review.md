# Field notes · Mit mutat az A–E mérés az első cikkhez?

A Mac A–E 002 sorozatban a React-megoldás a mentett nézetektől kezdve kevesebb alkalmazás- és konfigurációs forrást tartalmazott, miközben az első megnyitáskor nagyjából 67 kB-tal több tömörített válaszadatot igényelt. A két különbség más kérdésre válaszol. A vizsgált tartományban nem mutattunk ki gazdasági megtérülési pontot.

## Elsődleges eredmény

A táblázat az eredeti Windows-fejlesztési lánc első sikeres párjainak új Mac-buildjeit követi. A betöltés oszlopai a gzip 6-tal tömörített HTML, JS, CSS és szükség esetén a katalógus JSON választesteit összegzik. A sorok az alkalmazás és a konfiguráció nem üres fizikai sorai.

| Állapot | Natív B | React B | R − V bájt | Natív sor | React sor | R − V sor |
|---|---:|---:|---:|---:|---:|---:|
| A · statikus katalógus | 1 965 | 69 000 | +67 035 | 172 | 179 | +7 |
| B · aszinkron betöltés és URL | 2 378 | 69 397 | +67 019 | 226 | 226 | 0 |
| C · mentett nézetek | 3 264 | 70 090 | +66 826 | 363 | 330 | −33 |
| D · csoportművelet | 3 961 | 70 655 | +66 694 | 469 | 412 | −57 |
| E · szerkesztés és visszavonás | 4 683 | 71 255 | +66 572 | 601 | 517 | −84 |

A méretarány 35,1-szeresről 15,2-szeresre változott. A natív változat kis kezdőmérete miatt ez látványos, miközben az abszolút rés 0,69%-kal szűkült. A fő útvonalon A és E között a JS-különbség 67 202-ről 67 292 bájtra nőtt. A HTML-különbség további 475 bájttal, a CSS-különbség 78 bájttal a React felé mozdult. A JSON mindkét oldalon azonos. Az egyenleg +90 − 475 − 78 = −463 bájt. A-ban a katalógus a JS része, B–E-ben külön kérés. A B–E szakaszon is csak 447 bájttal szűkült a teljes rés.

Az A és B gzip JS-értékei mind a négy esetben bájtra egyeznek a Windows-adatokkal. A Windows-mérésből a teljes kezdeti válaszméretet nem tudjuk ugyanilyen módon összevetni. A tömörített bájtokból nem becsültünk betöltési időt. A különbség a két konkrét production build között értendő, a React könyvtár önálló méretét nem izoláltuk.

## A forrás és a karbantartás két külön kérdés

E-ben a React-megoldás 84 sorral rövidebb, ami 14,0%. UTF-8-ban 16 685 és 18 830 bájt a két összesített forrás, a különbség 11,4%. Az eltérés iránya tehát kétféle számlálással is fennmarad. A 84 sor a HTML −66, TS/TSX −20, CSS −5 és konfiguráció +7 soros eltéréseiből adódik. A JSX a TSX része. A HTML-különbséget önmagában nem lehet megszüntetett alkalmazáslogikának tekinteni.

A mentett nézetektől kezdve minden vizsgált megoldáspárnál rövidebb a React-forrás konfigurációval együtt. A különbség C-ben 15–33, D-ben 55–74, E-ben 76–84 sor. Az alternatívák az adott fázis közös szülőjéből indultak. A D és E letöltési különbségek tartományai átfednek, ezért a fő útvonal minden lépésén megfigyelt szűkülés nem általános törvény.

Az E állapot rövidebb React-forrása mellett a korábbi Windows E módosítás medián CLI-ideje Reactnél 99,563 s, natívnál 98,404 s volt. Egy végállapot sorszáma, az oda vezető változtatás és az elkészítés ideje három különböző adat. Az itt használt D állapot a Windows D első párja. A későbbi Mac agentikus D próbákat ne ábrázoljuk úgy, mintha azokból származna E.

## Build és függőségek

Az 50 blokkon belüli párból 48-ban tovább tartott a React buildje. Az R − V páros medián rendre +32,12, +30,88, +52,40, +37,35 és +38,92 ms. Mindkét kezdési sorrendben pozitív volt mind az öt medián. Az egyedi eltérések −203,55 és +455,25 ms közé estek. Az npm-indítást magában foglaló meleg build ideje ezen a gépen kis abszolút eltérést mutat, a fejlesztői visszajelzési idő vagy a böngészős futás nem következik belőle.

A natív oldalon 18 fejlesztői és 0 futásidejű, a React oldalon 21 fejlesztői és 3 futásidejű telepített csomaghely szerepelt. A későbbi feladatok tiltották az új függőségeket. Az állandó csomagszám így a kísérleti feltétel ellenőrzése.

## Bizonyíték és hatókör

A hálózati tápon futó Macen mind a 22 projekt átment az állapotának megfelelő 8, 14, 21, 25 vagy 33 ellenőrzéscsoporton. Mind a 100 időzített build sikeres volt, és egyezett a hozzá tartozó bemelegítő builddel. A 66 első betöltés projektenként háromszor ugyanazt a méretet adta. Az offline ellenőrzés egyezést talált a forrás, a kimenet, a naplók és a jelentések között. Nem volt kizárt pár. A generált összefoglaló hiányos párokra vonatkozó mondata általános figyelmeztetés.

Fő korlát a kilenc rekord, az egyetlen alkalmazás, a közös fejlődési útvonal, a rögzített gzip és a friss böngészőkontextus. A következő hasznos ellenőrzés a tényleges felhasználói hatás mérése lenne hideg és visszatérő látogatóval, azonos hálózati és CPU-profilon, előre meghatározott használhatósági eseménnyel.

[Teljes táblázat](SUMMARY.md) · [Ábra](comparison.svg) · [Összesített adatok](summary.json) · [Nyers adatok](records.json)
