# Kumpula, Toukola ja Arabianranta

Alue (backlog B-113) jatkaa Sörnäinen–Kalasatamaa pohjoiseen: Hämeentien raitiotie ja bussikaistat, Lahdenväylälle johtava Kustaa Vaasan tie ja Hermannin rantatie. Rajaus 24.9640–24.9950 E, 60.1920–60.2120 N (noin 1 710 × 2 220 metriä). [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.964,60.192,24.995,60.212) palautti 37 770 solmua 25.12.2026. Vastauksen SHA-256 oli `d57de3295e77d9962dd8ae68e90c4223955967b0a68c4327e8a54329942290f4`.

Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300` (43 rakennusta saa sen perusteella kaksi kerrosta). Suorita `node scripts/import-helsinki.mjs --area kumpula-arabia` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 442 tieosaa, 69 raitiotieosaa, 38 liikennevaloa, 51 pysäkkiä, 22 kääntymisrajoitusta ja 810 rakennusta sekä 1 355 puuta, 1 591 polkua, 151 penkkiä ja 223 rakennusosaa. Raportin mukaan 180 tieosan kaistamäärä on arvioitu ja 2 tieosalta puuttuu nopeusrajoitus. Pihakatuja ilman rajoitusta ei ole. Siltojen, tunnelien ja eritasoliittymien korkeuserot eivät näy (B-78).

Kaistaristiriitoja on neljä: Kaironkadun kahdella tieosalla on merkintä `lanes=1.5`, ja Hermannin rantatien tieosalla 163740118 ja Kyläsaarenkadun tieosalla 535318709 on enemmän kaistaopasteita kuin kaistoja.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
