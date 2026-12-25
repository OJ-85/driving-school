# Oulunkylä, Maunula ja Patola

Alue (backlog B-121) yhdistää Käpylän suunnan Kehä I:een: Käskynhaltijantie, Siltavoudintie, Mäkitorpantie ja pienet asuinkadut aluerajoituksineen. Raide-Jokeri kulkee alueen läpi. Rajaus 24.935–24.99 E, 60.224–60.236 N on noin 3 037 × 1 334 metriä. Alue haettiin 25.12.2026 yhdellä [OSM API:n kutsulla](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.935,60.224,24.99,60.236). Vastauksen SHA-256 oli `d89c6bfbcd95dc02cd9ea523e1b6c4089eec800fe8c0e9b48152398635894245`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area oulunkyla` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 487 tieosaa, 39 raitiotieosaa, 17 liikennevaloa, 55 pysäkkiä, 8 kääntymisrajoitusta ja 1 901 rakennusta sekä 328 puuta, 1 624 polkua, 80 penkkiä ja 23 rakennusosaa. Raportin mukaan 232 tieosan kaistamäärä on arvioitu. Nopeusrajoitus on kaikilla tieosilla. Täydennystiedosto antaa kahdelle pihakadulle 20 km/h:n rajoituksen, ja yksi asuinkatu (Eerik Pyhän kuja) saa saman kadun rajoituksen siitä. Raide-Jokerin rata ja pysäkit (lähteessä `railway=light_rail`) ovat otteessa raitioteinä ja raitiovaunupysäkkeinä.

Siltojen, alikulkujen ja eritasoliittymien korkeuserot eivät näy (B-78). Ajoharjoituksia alueella ei vielä ole.
