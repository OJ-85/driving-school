# Pitäjänmäki ja Turunväylä

Alueella alkaa Turunväylä (60 km/h vaihtuu 80 ja 100 km/h:iin). Lisäksi siinä ovat Pitäjänmäen teollisuuskadut, Valimotie ja Munkkivuoren asuinkadut. (Backlog B-120.) Rajaus on 24.84–24.88 E, 60.198–60.224 N, noin 2 210 × 2 890 metriä. [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.84,60.198,24.88,60.224) haettiin 25.12.2026 yhdellä kutsulla. Vastauksen SHA-256 oli `3bfbd095b18d1a73c1634d090762be10dae736ddb0598e789a3df577f38f5fd3`.

Suorita `node scripts/import-helsinki.mjs --area pitajanmaki` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`. Alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`: korkeus on arvioitu 375 rakennukselle tyypistä sekä kahdeksi kerrokseksi 83 pienelle rakennukselle, joiden tyyppiä ei ole merkitty tarkemmin.

Otteessa on 483 tieosaa, 41 raitiotieosaa, 34 liikennevaloa, 61 pysäkkiä ja 1 365 rakennusta sekä 704 puuta, 2 028 polkua, 76 penkkiä ja 100 rakennusosaa. Turunväylä on 18 tieosaa, joista kahdeksan on 100 km/h. Kaistaristiriitoja ei ole.

Raportin mukaan 232 tieosan kaistamäärä on arvioitu ja 52 tieosalta puuttuu nopeusrajoitus (esimerkiksi Raumantie, Talinhuipuntie, Takkapolku, Turkismiehenkuja). Täydennystiedosto antaa neljälle pihakadun tieosalle 20 km/h:n rajoituksen (tieliikennelain 43 §). Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
