# Vuosaaren satama

Alue kattaa Vuosaaren sataman, Satamakaaren, Seilorinkadun ja Vuosaaren satamatien alun kohti Kehä III:a. Harjoittelun kannalta tärkeä osuus on sataman lähestyminen ja raskas liikenne (backlog B-118). Rajaus 25.165–25.215 E, 60.205–60.235 N on noin 2 760 × 3 340 metriä. [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=25.165,60.205,25.215,60.235) haettiin 25.12.2026, ja vastauksen SHA-256 oli `aa38630b78ef668439d2de9d2898ec548ae3e812baabd0d331cacaecd2475238`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area vuosaari-harbour` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 262 tieosaa, 72 suojatietä, 16 pysäkkiä ja 268 rakennusta sekä 324 puuta, 528 polkua, 16 penkkiä ja 369 rakennusosaa. Raportin mukaan 57 tieosan kaistamäärä on arvioitu ja 115 tieosalta puuttuu nopeusrajoitus. Sataman sisäiset tiet (esimerkiksi Harbour Road ja Channel Road) ovat suurimmaksi osaksi yksityisiä, eikä niille ole merkitty nopeusrajoitusta. Ajoharjoitukset kannattaa siksi sijoittaa satamaan johtaville kaduille. Otteessa ei ole liikennevaloja. Siltojen ja eritasojen korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
