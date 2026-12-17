# Field notes · Mikor számított a további 66 572 bájt?

**Az első cikkhez javasolt állítás.** A kilenc rekordos katalógus legteljesebb változatában korlátozott hálózaton, négyszeres CPU-lassítás mellett a React-megoldásban az első helyes keresési eredmény hideg indításkor jellemzően 380 ms-mal később vált megjeleníthetővé. Rövid időn belüli visszatéréskor a különbség 71 ms körül alakult. Gyors hálózaton, lassítás nélkül mindkét esetben körülbelül 30 ms volt. A várakozás túlnyomó része már a teljes lista megjelenéséig kialakult.

## Mit mértünk?

A navigációtól a teljes lista megjelenésén, a keresőbe kattintáson és az m leütésén keresztül az egyetlen helyes, stabil Moss atlas találatig eltelt időt. A megjelenítést két egymást követő képkocka előtti ellenőrzéssel becsültük. A böngésző indulása, emberi gondolkodás és a kijelző fizikai válasza nincs benne. A visszatérés új Chrome-folyamatot és a korábbi profilt használta. Az alkalmazás verziója a látogatáspárokon belül azonos volt.

A táblázatban az E állapot 24 blokkjának mediánjai láthatók. Az utolsó két oszlop a blokkon belüli React − natív különbségek mediánja. A különbségek mediánja eltérhet a két külön medián kivonásától. Minden idő ms.

| Profil | Hideg natív / React | Visszatérő natív / React | Hideg Δ | Visszatérő Δ |
|---|---:|---:|---:|---:|
| K4 · 1,6 Mbit/s, 150 ms, 4× | 618,55 / 999,55 | 457,35 / 527,70 | +379,50 | +70,85 |
| K1 · 1,6 Mbit/s, 150 ms, 1× | 603,65 / 962,55 | 422,60 / 452,95 | +357,75 | +34,55 |
| G4 · 40 Mbit/s, 20 ms, 4× | 200,60 / 275,55 | 186,35 / 251,45 | +74,35 | +67,35 |
| G1 · 40 Mbit/s, 20 ms, 1× | 170,85 / 201,55 | 143,70 / 169,70 | +28,10 | +29,50 |

## Mi magyarázhatja a mintázatot?

- E-ben a hideg választestek összege 4 683 és 71 255 bájt. A különbség puszta átvitele 1,6 Mbit/s sebességen elméletileg 333 ms, 40 Mbit/s-on 13 ms. Ez nagyságrendi ellenőrzés. A kérések párhuzamossága, az adatlekérés indulása, a tömörítés feloldása és a kódfuttatás miatt ezt az időt nem lehet egyszerűen kivonni a feladatidőből.
- A 4× CPU mellett hálózatváltással a páros időrés hidegen 293,3 ms-mal, visszatéréskor mindössze 1,9 ms-mal változott a blokkonként képzett kontrasztok mediánja szerint. Visszatéréskor a CPU lassítása a K hálózaton 37,2, a G hálózaton 40,5 ms-mal növelte a rést. Ez összeegyeztethető az újraindítás utáni főszálas munkával. Külön profilozás nélkül nem nevezhető meg az egyes könyvtárak, a JS-feldolgozás vagy a DOM-műveletek részesedése.
- K4-ben a lista megjelenésének páros különbsége hidegen +377,85, visszatéréskor +72,30 ms. A billentyűtől az eredményig tartó szakaszé −1,55 és −3,30 ms. Ezek kisebbek a tipikus 16,7 ms-os képkockaköznél. A keresés közbeni sebességelőnyre nincs erős bizonyíték. A hideg FCP páros különbsége még −10 ms volt, így az első látható tartalom alapján fordított képet kapnánk a használhatóságról.
- A visszatérő 576 látogatásban 1 152 helyi erőforrás-találat és 1 056 HTTP 304 válasz történt. Nem kellett újraküldeni a választesteket, de a HTML és B–E-ben a JSON ellenőrzése hálózati fordulót igényelt. A hőtérkép vagy ábra feliratában a nulla bájtot csak a választestekre szabad érteni.
- A–E sorrendben a hideg K4 időrés 361,0 / 367,8 / 383,8 / 380,6 / 379,5 ms körüli volt. A kezdeti bájtarány erős csökkenéséből nem következett folyamatos időbeli felzárkózás. A → B lépésben mindkét oldalon közel egy hálózati fordulóval nőtt a medián feladatidő. Ekkor került külön kérésbe a katalógus, más funkciók is változtak. A közös architekturális döntés hatását külön beavatkozás nélkül nem lehet izolálni.

## A megszakítás és a böngészőfrissítés

Az első négy lezárt munkamenet 768 megfigyelése maradt meg. A félbemaradt ötödik munkamenet 13 megfigyelését teljes egészében kizártuk. Az új ötödik munkamenet 192, a külön előellenőrzött hatodik további 192 navigációt adott. Az előző 002-es sorozat egyetlen próbája sem került ide. A 24 teljes blokkban 576 hideg és 576 visszatérő feladat sikerült, a várt cache-mintától egyik sem tért el. Az eseménynaplók, a 12 kalibráció, a blokkok és a jelentések egyeztek.

| E–K4 részhalmaz | Párok | Hideg Δ ms | Visszatérő Δ ms |
|---|---:|---:|---:|
| Első négy munkamenet | 16 | 378,50 | 63,95 |
| Új ötödik | 4 | 380,90 | 75,15 |
| Azonos Chrome 159.0.8154.59, első öt | 20 | 379,50 | 68,00 |
| Chrome 159.0.8154.108, hatodik | 4 | 378,35 | 91,65 |
| Összesen | 24 | 379,50 | 70,85 |

Az ötödik lezárása után a Chrome frissült. Az új verzión mind a 48 előellenőrzési kép egyezett. A böngészőverzió és az időszak együtt változott, így a hatodik munkamenet magasabb visszatérési különbségét nem tulajdoníthatjuk a frissítésnek. A régi verzióban is előfordult 97,4 ms-os munkamenet-medián. A teljes adatsor kiegészítő, leíró összevetés. A cikkben az azonos verziójú 20 párt a teljes eredmény mellett kell szerepeltetni.

## Bizonytalanság és közlés

E–K4-ben hidegen 24/24, visszatéréskor 23/24 párban volt hosszabb a React feladatideje. A visszatérő egyedi különbségek −9,5 és +119,1 ms közé estek. A natív, illetve React kezdés szerinti medián hidegen 379,0 és 379,5 ms, visszatéréskor 74,2 és 55,3 ms. Az előjel stabilabb, mint a pontos mérték. A blokkonként párosított résváltozás mediánja −306,5 ms. G1-en ugyanez csak −2,55 ms, és az indítási sorrend szerint az előjele is változik.

A hat munkamenetből képzett 10 000 újramintázás leíró 2,5–97,5 százalékos tartománya E–K4-ben hidegen 372,7–380,9 ms, visszatéréskor 58,2–82,8 ms, a rés változására −323,15 és −292,75 ms közötti. A kevés munkamenet és a verzióváltás miatt ezekből nem következik hasonló pontosság más gépekre vagy valódi felhasználókra.

Az első cikkben a teljes feladatidőt és a lista elkészülését érdemes együtt bemutatni. A korábbi E mérésben a React-forrás 84 nem üres sorral rövidebb volt. A forráshossz, a fejlesztői ráfordítás és a látogató várakozása külön kérdés. Ebből az egy alkalmazásból nem számolható gazdasági megtérülési pont, és az AI fejlesztési teljesítményéről ez a böngészőkísérlet nem szolgáltat új adatot.

A legerősebb következő kontroll az E négy profiljának megismétlése egyetlen rögzített böngészőverzióval. Emberi észlelésre külön résztvevős vizsgálat kell. A helyi HTTP/1.1, a kilenc rekord, a rövid visszatérés, az emulált hálózat és CPU, a mindig hideg-első sorrend és az egyetlen szkriptelt keresés mind korlátozzák az általánosítást.

[Teljes táblázat](SUMMARY.md) · [Ábra](comparison.svg) · [Részletes statisztika](summary.json) · [Két verzió megfigyelései](combined.json)
