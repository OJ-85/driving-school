# Taka-Töölö ja Meilahti

Alue (backlog B-105) kattaa Mannerheimintien pohjoisosan, Nordenskiöldinkadun, Topeliuksenkadun, Paciuksenkadun ja Meilahden sairaala-alueen. Rajaus 24.8980–24.9400 E, 60.1815–60.1980 N (noin 2 320 × 1 830 metriä). Koko alue ylittäisi OSM API:n 50 000 solmun rajan, joten se haettiin 25.12.2026 kahtena ruutuna:

| Ruutu (bbox) | Solmuja | SHA-256 |
| --- | --- | --- |
| 24.898,60.1815,24.919,60.198 | 30 407 | `7f6064c3117a5f1ccd6e65eedb2f917625f479101a48066daca79375411cc9df` |
| 24.919,60.1815,24.94,60.198 | 40 947 | `0957f8459cd7ac628dd8ecb13a432b63c00f0e5134fd5f02070f941fb7e582f2` |

Uudelleentuonti ottaa vastaukset hakemistona: `node scripts/import-helsinki.mjs --area taka-toolo-meilahti <hakemisto>`.

Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType` ja `smallLevels: 60`. Suorita `node scripts/import-helsinki.mjs --area taka-toolo-meilahti` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 1 047 tieosaa, 282 raitiotieosaa, 147 liikennevaloa, 105 pysäkkiä, 73 kääntymisrajoitusta ja 1 029 rakennusta sekä 2 020 puuta, 2 617 polkua, 186 penkkiä ja 150 rakennusosaa. Raportin mukaan 267 tieosan kaistamäärä on arvioitu ja 36 tieosalta puuttuu nopeusrajoitus. Täydennystiedosto antaa 19 pihakatuosalle 20 km/h:n rajoituksen (tieliikennelaki 43 §). Maisemaraportti mainitsee rantaviivan, joka alkaa ja päättyy otteen sisällä. Siltojen, tunnelien ja eritasoliittymien korkeuserot eivät näy (B-78).

Kaistaristiriitoja on yksi: Topeliuksenkadun tieosalla 35354974 on kolme kaistaa ilman suuntajakoa.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
