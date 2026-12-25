# Itäkeskus ja Puotinharju

Alue (backlog B-112) on Itäväylän ja Kehä I:n risteys ympäristöineen: suuret valo-ohjatut liittymät, kauppakeskuksen kadut, Roihupellon yritysalue ja Raide-Jokerin päätepysäkki. Rajaus 25.0450–25.1050 E, 60.2060–60.2180 N on noin 3 310 × 1 330 metriä. Alue haettiin 25.12.2026 [yhdellä OSM API:n kutsulla](https://api.openstreetmap.org/api/0.6/map.json?bbox=25.045,60.206,25.105,60.218). Vastauksen SHA-256 oli `c0d248046ba2536b9af11da7c6c6cf04a4f0e27153fdfef516f7911b72ffd934`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area itakeskus` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 857 tieosaa, 30 raitiotieosuutta, 3 raitiovaunupysäkin pistettä, 67 liikennevalosolmua, 27 kääntymisrajoitusta ja 1 256 rakennusta sekä 1 216 puuta, 66 penkkiä ja 51 rakennusosaa. 160 tieosan kaistamäärä on arvioitu, ja 30 tieosalta puuttuu nopeusrajoitus (lueteltu raportissa). Kaistaopasteet ja kaistamäärä ovat ristiriidassa Itäväylän tieosalla 131239160 (neljä opastetta, kaksi kaistaa) ja Marjaniementien tieosalla 429461421 (kaksi opastetta, yksi kaista). Kolme kääntymisrajoitusta (relaatiot 59930, 2140129 ja 2140130) ei ole tuettua muotoa. Raide-Jokeri on mukana ilman Roihupellon varikon raiteita. Metroa ei tuoda. Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
