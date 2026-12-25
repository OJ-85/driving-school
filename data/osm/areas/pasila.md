# Pasila ja Mall of Tripla

Alue (backlog B-106) kattaa Itä- ja Länsi-Pasilan, Mall of Triplan asemanseudun, Veturitien, Ratapihantien ja Hakamäentien (60 km/h). Rajaus 24.9150–24.9640 E, 60.1980–60.2120 N (noin 2 710 × 1 560 metriä). Koko alue ylittäisi OSM API:n 50 000 solmun rajan, joten se haettiin 25.12.2026 kahtena ruutuna:

| Ruutu (bbox) | Solmuja | SHA-256 |
| --- | --- | --- |
| 24.915,60.198,24.9395,60.212 | 33 164 | `cd240763b78ed8533fbc0ca59e572314ec1334f3dc68136225fd7cf174a6b305` |
| 24.9395,60.198,24.964,60.212 | 38 007 | `c8b3d4a06f132ee8bbef7c50b9f05c07869d00213410234fe8d3f535f4239f4b` |

Uudelleentuonti ottaa vastaukset hakemistona: `node scripts/import-helsinki.mjs --area pasila <hakemisto>`.

Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300` (55 rakennusta saa sen perusteella kaksi kerrosta). Suorita `node scripts/import-helsinki.mjs --area pasila` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 989 tieosaa, 127 raitiotieosaa, 85 liikennevaloa, 90 pysäkkiä, 18 kääntymisrajoitusta ja 1 462 rakennusta sekä 2 111 puuta, 3 203 polkua, 197 penkkiä ja 407 rakennusosaa. Raportin mukaan 302 tieosan kaistamäärä on arvioitu ja 24 tieosalta puuttuu nopeusrajoitus. Täydennystiedosto antaa 34 pihakatuosalle 20 km/h:n rajoituksen (tieliikennelaki 43 §). Siltojen, tunnelien ja eritasoliittymien korkeuserot eivät näy (B-78).

Kaistaristiriitoja on 12: kymmenellä kapealla kadulla (Untamontie, Kymintie ja Vähänkyröntie) on merkintä `lanes=1.5`, Höyrykadulla on epäselvä raitiovaunun kaistatagi ja Mäkelänkadun tieosalla 30933839 kolme kaistaa ilman suuntajakoa Mäkelänkadun työmaan vuoksi (ks. `alppila-vallila.md`). Tunnelit ja päällekkäiset kadut piirtyvät samaan tasoon, kunnes B-78 tuo korkeustasot.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
