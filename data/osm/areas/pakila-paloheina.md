# Pakila ja Paloheinä

Backlogin kohta B-129 kattaa Kehä I:n pohjoispuoliset pientaloalueet: Pakila, Paloheinä ja Torpparinmäki sekä Tuusulanväylä niiden itäpuolella. Rajaus on 24.905–24.965 E, 60.249–60.265 N (noin 3 310 × 1 779 metriä). [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.905,60.249,24.965,60.265) haettiin 2026-12-25. Vastauksen SHA-256 oli `459534d09b08381891dd1a8bdf2da41d558a298bc24021471209978c078f9ffd`. Neljä otetta tulevat samasta vastauksesta.

Suorita `node scripts/import-helsinki.mjs --area pakila-paloheina` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 230 tieosaa, 10 liikennevaloa, 42 pysäkkiä, kaksi kääntymisrajoitusta, 2 597 rakennusta, kolme rakennusosaa, 640 puuta, 1 138 polkua ja 51 penkkiä. Tuusulanväylän 19 tieosaa ovat 80 km/h ja 2–4 kaistaa ajosuuntaan. Kaistaristiriitoja ei ole, ja 92 tieosan kaistamäärä on arvioitu. Nopeusrajoitus puuttuu yhdeksältä tieosalta, joista kahdeksan on Tuusulanväylän ramppeja.

**Paloheinän tunneli.** Tunneli ja sen bussikadut on merkitty OSM:ään tyypillä `highway=busway`. Tuonti ottaa mukaan vain autoille avoimet katuluokat, joten tunneli ei ole tieverkossa eikä reitti voi kulkea siitä. Pakilantiestä ja Kuusmiehentiestä puuttuvat siksi pelkät bussiosuudet.

Alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`. Useimpien pientalojen kerrosluku on OSM:ssä. Siltojen korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
