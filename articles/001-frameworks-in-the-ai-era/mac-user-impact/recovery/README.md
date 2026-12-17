# A 003-as mérés folytatása munkamenethatáron

Ez a v0.1 eredeti futtatójának lezárása után készült, egyszeri eljárás. A leállás okát nem állapítottuk meg egyértelműen. Az utolsó bejegyzés 15:54-kor keletkezett, a gép 16:00-kor alvó állapotba került. Az 5. munkamenetnek nincs zárókalibrációja. A megőrzés és kizárás szabályát a teljesítményadatok értékelése előtt rögzítettük.

- A mac-user-impact-003 eredeti, privát mappája érintetlen marad. A 002-es sorozat adatai nem kerülnek az elemzésbe.
- A négy teljes munkamenetben az elő- és utókalibráció, a blokkok, a nyers események, a sorrend és a zárolás egyezése szükséges. Az eredeti naplóban 768 lezárt és további 13 félbeszakadt munkamenethez tartozó megfigyelés van. A 13 megfigyelést az eredményüktől függetlenül kizárjuk.
- A mac-user-impact-003-continued külön, korábban nem létező mappa. A megőrzött sorok és az új események közötti határt jelölő bejegyzés, a forrásnapló és a folytatóprogram lenyomata visszakereshető. A recovery.json nullától indexeli a blokkokat.
- A 17–24. blokk az eredeti sorrendet követi új profilokkal, az eredeti gép, kód, bemenet és beállítások ellenőrzésével. Mindkét munkamenet saját bemelegítést, nyitó- és zárókalibrációt kap. A két új munkamenet között tíz perc szünet van.
- Az eredeti tervhez képest hosszabb szünet és külön indítás történt. A jelentésben az első négy és az utolsó két munkamenetet külön is össze kell vetni, beleértve a kezdési sorrend hatását. A két időszakban a kezdési sorrend megoszlása eltérhet. A folytatás miatti időhatás és a blokkhelyzet hatása nem választható teljesen szét.

A mac-user-impact könyvtárból a Node 22.21.0 futtatóval a `node recovery/continue.mjs check` offline ellenőrzés. A `caffeinate -i node recovery/continue.mjs --resume-003` éles indítás, kizárólag a 003-as forráshoz. A kész eredményt az eredeti `runner.mjs verify` paranccsal is ellenőrizni kell a folytatás könyvtárán.

## Külön hatodik munkamenet

Az ötödik munkamenet zárókalibrációja után a Chrome 159.0.8154.59-ről 159.0.8154.108-ra frissült. A hatodik munkamenet indítása előtt a környezetellenőrzés leállította az eredeti folytatást. A mac-user-impact-003-continued könyvtár ezért öt kész munkamenetet és az elutasított indítás eseményét tartalmazza.

Az új Chrome-verzió külön teljes előellenőrzést kapott a mac-user-impact-003-continued-s6 könyvtárban. A supplement.mjs a két zárolás között kizárólag ezt a konkrét verzióváltást fogadja el. A hatodik munkamenet a 21–24. blokk eredeti sorrendjét használta, külön kezdő- és zárókalibrációval. Az összevont állomány munkamenetenként rögzíti a Chrome-verziót. A teljes sorozat leíró kiegészítés, eltér az eredeti egységes verziós tervtől.

A mac-user-impact könyvtárból a Node 22.21.0 futtatóval a `node recovery/supplement.mjs check` az első öt munkamenetet, a `node recovery/supplement.mjs verify` az összes megfigyelést és a generált jelentéseket ellenőrzi. Az ellenőrzéshez mindkét privát eredménykönyvtár szükséges. A külön írt article-review.md értékelést a program nem generálja.
