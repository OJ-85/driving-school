# Tattarisuo ja Jakomäki

Alue (backlog B-131) sisältää Lahdenväylän ja Porvoonväylän haaran (100–120 km/h), Tattarisuon teollisuuskadut ja Jakomäen. Rajaus 25.045–25.095 E, 60.249–60.262 N on noin 2 758 × 1 446 metriä. Alue haettiin 25.12.2026 yhdellä [OSM API:n kutsulla](https://api.openstreetmap.org/api/0.6/map.json?bbox=25.045,60.249,25.095,60.262). Vastauksen SHA-256 oli `78618456696be58805b277e278d9549522ec96d8b3a8abb7610881b79b9d3010`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area tattarisuo-jakomaki` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 271 tieosaa, 1 liikennevaloa, 30 pysäkkiä, 5 kääntymisrajoitusta ja 972 rakennusta sekä 237 puuta, 952 polkua, 38 penkkiä ja 71 rakennusosaa. Raportin mukaan 105 tieosan kaistamäärä on arvioitu ja 12 tieosalta puuttuu nopeusrajoitus. Nopeusrajoitus puuttuu enimmäkseen Jakomäenpolulta ja neljältä nimettömältä tieosalta. Täydennystiedosto antaa kahdelle pihakadulle 20 km/h:n rajoituksen.

Siltojen, alikulkujen ja eritasoliittymien korkeuserot eivät näy (B-78). Ajoharjoituksia alueella ei vielä ole.
