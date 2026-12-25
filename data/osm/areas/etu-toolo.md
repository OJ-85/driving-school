# Etu-Töölö ja Hietaniemi

Alue jatkaa Kamppia ja Töölönlahtea länteen: Runeberginkatu ja Mechelininkatu raitioteineen ja ryhmityskaistoineen, Hietaniemenkatu, yksisuuntaisia kortteleita ja Hietaniemen ranta. (Backlog B-102.) Rajaus on 24.903–24.929 E, 60.1675–60.1815 N (noin 1 440 × 1 560 metriä). [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9030,60.1675,24.9290,60.1815) palautti 34 761 solmua 25.12.2026. Vastauksen SHA-256 oli `8fe544cf6dc4b1c86ce194928923b15d6b9a4f8e6c52595df3ddb53028d9bbc7`. Neljä otetta tulevat samasta vastauksesta, ja alue käyttää sääntöjä `levelsByType` ja `smallLevels: 60`.

Suorita `node scripts/import-helsinki.mjs --area etu-toolo` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteen määrät: tieosia 696, raitiotieosia 89, liikennevaloja 89, rakennuksia 550, puita 1 610, polkuja 2 083, penkkejä 147 ja rakennusosia 131. Kaistamäärä on arvioitu 174 tieosalle. Neljän tieosan `turn:lanes` luettelee kolme kaistaa, vaikka kaistoja on merkitty kaksi (28286828, 78315535, 78315540 ja 312661224). Kolme kääntymisrajoitusta (relaatiot 2818346, 2818347 ja 21157965) ei ole tuettua muotoa. Nämä pitää tarkistaa ennen ajoharjoituksia. Nopeusrajoitus puuttuu kahdeksalta tieosalta, muun muassa Rajasaarenpenkereeltä ja yhdeltä Sibeliuksenkadun osuudelta. Rantaviiva alkaa ja päättyy otteen sisällä. Siltojen korkeuserot eivät näy (B-78).

**Täydennykset.** Perhonkadun, Sammonkadun ja Lapinrinteen 12 pihakatuosuudelta puuttui rajoitus. `etu-toolo-v1-overrides.json` antaa niille 20 km/h tieliikennelain 43 §:n mukaan.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
