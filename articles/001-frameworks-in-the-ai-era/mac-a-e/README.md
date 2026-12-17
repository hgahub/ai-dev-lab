# A–E technikai mérés a Macen

A [v0.1 protokoll](protocol.md) futtatója a Gitben tárolt forrásokból dolgozik. Az alkalmazásokhoz és a tesztekhez a `5427a121340aac5f342798561ac55dff1b3a8ad6` commitot használja. A tíz fő projekt és tizenkét alternatíva mellett két szándékosan hibás állapot szolgál negatív kontrollként. Nincs modellhívás vagy Codex-bejelentkezés.

## A mac-a-e-002 sorozat

[Értékelés az első cikkhez](evidence/mac-a-e-002/article-review.md) · [Mérési táblázatok](evidence/mac-a-e-002/SUMMARY.md) · [Ábra](evidence/mac-a-e-002/comparison.svg) · [Megfigyelések](evidence/mac-a-e-002/records.json) · [Összesítés](evidence/mac-a-e-002/summary.json)

Mind a 11 pár értékelhető volt. A generált táblázatok végén a hiányos párokra vonatkozó figyelmeztetés általános. A két negatív kontroll külön szerepel. Az archívum a gép nyelvi beállítása és időzónája nélkül őrzi az előellenőrzés és a mérés környezeti adatait. A böngésző rögzített en-US és UTC beállításai megmaradtak. A munkakönyvtárak, telepített csomagok és helyi naplók kimaradtak.

A következő parancs a mac-a-e könyvtárból fut. Node 22.21.0, Git, tar és a fenti commit helyi elérhetősége szükséges.

```sh
node verify-evidence.mjs
```

Az ellenőrző ideiglenes könyvtárban állítja össze a Gitből a bemeneteket. Egyezteti a források és a futtató lenyomatait, a sorleltárt és a Windows A/B JS-méreteket. A mentett megfigyelésekből újraszámítja az összesítést, a táblázatokat és az ábrát. Az értelmezés kézzel írt szöveg. A parancs nem telepít és nem mér. A tényleges buildfájlok és a telepített függőségek ellenőrzéséhez a teljes helyi sorozat szükséges a 3. lépés szerint.

## Kockázatmentes áttekintés

A parancsok munkakönyvtára a `mac-a-e` könyvtár. A terv és az egységtesztek csak a Node beépített moduljait használják. A teszt ideiglenes, szintetikus fájlokat hoz létre és töröl. Ezek a parancsok nem telepítenek, nem fordítanak, és nem indítanak böngészőt.

```sh
node runner.mjs plan
node --test test.mjs
```

A projektazonosító három része a fázis, a korábbi Windows-pár sorszáma és a technológia. Például D2R a második D pár React-változata. A és B esetén az 1 az egyetlen megvalósítást jelöli. X a hibás URL-kezelést tartalmazó kontroll. V a natív TypeScript, R a React + TypeScript.

## Későbbi futtatás

Ezek a lépések már projektkódot futtatnak. A referenciakörnyezet Apple Silicon macOS, Node 22.21.0, npm 11.17.0, helyi stable Chrome. Szükséges a Git-referencia, a macOS sandbox-exec és tar, az npm-regiszter vagy feltöltött gyorsítótár, valamint elegendő hely 24 projekthez. A futtató a PATH-on elérhető npm Node CLI-t használja. Minden munkapéldány a sorozat saját könyvtárában marad. Az előellenőrzés akkumulátorról is futhat. Az éles méréshez hálózati tápellátás és párhuzamos terheléstől mentes környezet szükséges. Az eredménykönyvtár szülője már létezzen, maga a könyvtár legyen új és a repón kívüli.

### 1. Előellenőrzés

```sh
SERIES="$HOME/ai-dev-lab-results/mac-a-e-003"
node runner.mjs preflight "$SERIES" --allow-preflight
```

A program archiválja a referenciát, egyezteti a Git-objektumokat és a történeti lenyomatokat, összeállítja a forrástérképeket és lefuttatja a szintetikus teszteket. Csak a lab és a két negatív kontroll függőségeit telepíti. A két kontrollon tényleges típusellenőrzés, build és Chrome URL-próba fut. A folytatás feltétele a konkrét `lost descending after reload` hiba mindkét változaton. A `ready.json` csak siker esetén készül el. Az előellenőrzés önmagában nem indítja el a sorozatot.

### 2. Egységes mérés

```sh
node runner.mjs run "$SERIES" --allow-measurement
```

A futtató ellenőrzi az előellenőrzés lenyomatát, a forrásokat és a környezetet. A kontrollok és a mérés között csak a tápforrás és az energiaprofil változhat. Az éles indításkor a kontrollkörnyezet a `preflightEnv` mezőbe kerül, az `env` a hálózati tápon rögzített környezetet tartalmazza. A futtató minden időblokk előtt ellenőrzi ennek egyezését. Az indításjelző kizárja ugyanazon sorozat ismételt indítását. A fő projektek külön telepítését a típusellenőrzés, a bemelegítő build és a kumulatív funkcionális tesztek követik. A tíz időzített blokk alatt nincs megnyitott mérőböngésző. A 100 build után következik az első 30 betöltés, majd a 12 alternatíva külön buildje és tesztje, végül a fennmaradó 36 betöltés.

A parancsokat ne futtasd párhuzamosan. Infrastruktúrahiba után a részleges sorozat megmarad. A program nem pótol automatikusan blokkot és nem folytat félbeszakadt sorozatot. Ha új sorozat szükséges, dokumentáld az okot és használj másik könyvtárat. A protokoll szerinti opcionális külön blokkpótlásra nincs CLI-parancs. A sikertelen időzített build vagy időtúllépés nem kap helyettesítő időt. A hibás funkcionális pár kimarad az összehasonlításból. Bizonytalan bájtegyezés vagy eltérő buildkimenet esetén a végleges összesítő nem készül el.

### 3. Visszaellenőrzés

```sh
node runner.mjs verify "$SERIES"
```

A verify nem indít új buildet, telepítést vagy Chrome-ot. Az eredeti munkapéldányok, a teljes sorozatkönyvtár és a méréskor használt futtató szükségesek. Az azonos Node/zlib verzió ajánlott a gzip-méretek újraszámításához. Az ellenőrzés újraolvassa a Git-fát, a projektfájlokat, a függőségleltárat és a dist könyvtárakat, majd a mentett megfigyelésekből újra előállítja és egyezteti a jelentéseket.

## Kimenetek

| Fájl | Tartalom |
|---|---|
| `records.json` | Környezet, forráslenyomatok, sorrend, nyers minták, csomagok, ellenőrzések és kérések |
| `summary.json` | Abszolút és relatív eltérések, növekmények, szóródás, sorrendhatás, érzékenység |
| `SUMMARY.md` | Olvasható táblázatok és a történeti JS-kontroll |
| `comparison.svg` | Közös nulláról induló bájtskála és a blokkon belüli buildidő-különbségek |
| `private.log`, `failure-*.json`, `variants/` | Esetleges helyi diagnosztika és eltérő buildváltozatok |

A teljes sorozatkönyvtár privát. A nyers diagnosztika tartalmazhat gépspecifikus adatot. Közzététel előtt a kivonatot külön ellenőrizni kell. Az offline tesztek nem igazolják a tényleges macOS-folyamatok, a Chrome vagy a történeti projektek együttműködését.
