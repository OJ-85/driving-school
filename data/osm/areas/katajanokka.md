# Katajanokka ja Katajanokan terminaali

Kuudes alue (backlog B-98) jatkaa keskustaa itään: Katajanokan saari, Katajanokan terminaalin laiturit ja jonokaistat, Pohjoisranta, Kanavakatu ja sillat Kruununhakaan. Rajaus 24.958–24.982 E, 60.1620–60.1720 N (noin 1 330 × 1 110 metriä) alkaa keskustan itäreunasta. [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9580,60.1620,24.9820,60.1720) palautti 13 784 solmua 14.12.2026. Vastauksen SHA-256 oli `042d4ce0bf16530f823c1277962f4260a00184e3191fa254c44211da099bcc09`. Neljä otetta tulevat samasta vastauksesta, ja alue käyttää keskustan tapaan sääntöjä `levelsByType` ja `smallLevels: 60`.

Suorita `node scripts/import-helsinki.mjs --area katajanokka` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 277 tieosaa, 82 raitiotieosaa, 31 liikennevaloa ja 216 rakennusta sekä 357 puuta, 1 028 polkua, 81 penkkiä ja 72 rakennusosaa. Raportin mukaan 66 tieosan kaistamäärä on arvioitu ja 12 tieosalta puuttuu nopeusrajoitus (Mastokatu, Halkolaituri, Laivastokuja ja Linnankuja). Pihakatuja ilman rajoitusta ei ole. Maisemaraportti mainitsee rantaviivan, joka alkaa ja päättyy otteen sisällä; meri on silti piirtynyt oikein saaren ympärille.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoitus **Katajanokan kierros** alkaa saman ikkunan painikkeesta. Reitti kulkee Kruunuvuorenkadulta Laivastokadun, Vyökadun ja Linnankadun kautta Katajanokanrantaan. Se ei käytä Kanavakatua, jonka vasen kaista on suljettu autoilta (`vehicle:lanes=no`). Otteessa kaistaa ei ole merkitty varatuksi, joten korjaa tieto ennen kuin reitti kulkee siellä.
