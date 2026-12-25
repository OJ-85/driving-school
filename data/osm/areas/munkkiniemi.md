# Munkkiniemi, Kuusisaari ja Lehtisaari

Alueella ovat Munkkiniemen puistotien raitiotie, Paciuksenkatu ja Kuusisaarentien kapeat sillat Kuusisaaren ja Lehtisaaren kautta kohti Espoota. (Backlog B-122.) Rajaus on 24.84–24.898 E, 60.178–60.198 N, noin 3 210 × 2 220 metriä. [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.84,60.178,24.898,60.198) haettiin 25.12.2026 yhdellä kutsulla. Vastauksen SHA-256 oli `34c21ef301a0be66527d92e1a6d0470d7c4a9bb60d03b15ed0744fad0fcdc31a`.

Suorita `node scripts/import-helsinki.mjs --area munkkiniemi` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`. Alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`: korkeus on arvioitu 168 rakennukselle tyypistä sekä kahdeksi kerrokseksi 114 pienelle rakennukselle, joiden tyyppiä ei ole merkitty tarkemmin.

Otteessa on 376 tieosaa, 37 raitiotieosaa, 26 liikennevaloa, 59 pysäkkiä ja 801 rakennusta sekä 782 puuta, 1 075 polkua, 168 penkkiä ja 29 rakennusosaa. Pihakatuja ilman rajoitusta ja kaistaristiriitoja ei ole.

Raportin mukaan 146 tieosan kaistamäärä on arvioitu ja 33 tieosalta puuttuu nopeusrajoitus (esimerkiksi Kyynäräkuja, Uimarinpolku, Solnantie, Kartanontie). Maisemaraportti mainitsee rantaviivoja, jotka alkavat ja päättyvät otteen sisällä. Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
