# Käpylä, Koskela ja Metsälä

Alue (backlog B-111) yhdistää Pasilan ja Kumpulan Kehä I:n suuntaan. Siinä on kaksi moottoritien alkua: Tuusulanväylä (50 km/h vaihtuu 80 km/h:iin) ja Lahdenväylä Koskelasta. Rajaus 24.9150–24.9900 E, 60.2120–60.2240 N (noin 4 140 × 1 330 metriä). Koko alue ylittäisi OSM API:n 50 000 solmun rajan, joten se haettiin 25.12.2026 kahtena ruutuna:

| Ruutu (bbox) | Solmuja | SHA-256 |
| --- | --- | --- |
| 24.915,60.212,24.9525,60.224 | 29 205 | `e9c8265eecefafbd65b898912fc6a8b60fe90f04939d40ecce4e9e37ec0cd17d` |
| 24.9525,60.212,24.99,60.224 | 35 702 | `98ab001775c25f73f57aa019b8eff505a6afde9e1e4cc9b0316f0c9ce4f98336` |

Uudelleentuonti ottaa vastaukset hakemistona: `node scripts/import-helsinki.mjs --area kapyla-koskela <hakemisto>`.

Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300` (91 rakennusta saa sen perusteella kaksi kerrosta). Suorita `node scripts/import-helsinki.mjs --area kapyla-koskela` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 905 tieosaa, 17 raitiotieosaa, 57 liikennevaloa, 75 pysäkkiä, 17 kääntymisrajoitusta ja 1 337 rakennusta sekä 901 puuta, 2 605 polkua, 113 penkkiä ja 67 rakennusosaa. Raportin mukaan 227 tieosan kaistamäärä on arvioitu ja 37 tieosalta puuttuu nopeusrajoitus. Täydennystiedosto antaa 3 pihakatuosalle 20 km/h:n rajoituksen (tieliikennelaki 43 §). Siltojen, tunnelien ja eritasoliittymien korkeuserot eivät näy (B-78).

Kaistaristiriitoja ei ole.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
