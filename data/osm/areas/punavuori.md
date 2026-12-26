# Punavuori, Hietalahti ja Bulevardi

Alue yhdistää Kampin ja Länsisataman: Bulevardi, Fredrikinkatu, Uudenmaankatu, Telakkakatu ja Hietalahdenranta. Kapeita yksisuuntaisia katuja, raitioteitä ja tasa-arvoisia risteyksiä. (Backlog B-103.) Rajaus on 24.929–24.945 E, 60.1550–60.1660 N (noin 890 × 1 220 metriä). [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9290,60.1550,24.9450,60.1660) palautti 26 697 solmua 25.12.2026. Vastauksen SHA-256 oli `aadfd7cc6b869e5f2cea678651ff6bfb71622cb53b70b719c8f1c444a46ac08c`. Neljä otetta tulevat samasta vastauksesta, ja alue käyttää sääntöjä `levelsByType` ja `smallLevels: 60`.

Suorita `node scripts/import-helsinki.mjs --area punavuori` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteen määrät: tieosia 495, raitiotieosia 131, liikennevaloja 46, rakennuksia 730, puita 646, polkuja 1 811, penkkejä 115 ja rakennusosia 69. Kaistamäärä on arvioitu 230 tieosalle. Fredrikinkadun kolmella tieosalla (81527019, 81527023 ja 122950927) toinen kaista on vastakkaisen suunnan raitiovaunun, joten täydennystiedosto jättää autoille yhden kaistan (tarkistettu 26.12.2026). Kadun muillakin kaksiraiteisilla osuuksilla vastakkaisen suunnan raide jää otteessa ajoradan ulkopuolelle. Siksi Fredrikinkadulla ei vielä ajeta: ajorataan pitää ensin lisätä raitiovaunun kaista. Yksi kääntymisrajoitus (relaatio 3081440) ei ole tuettua muotoa: se kieltää U-käännöksen huoltotien kautta, jota ei tuoda. Nopeusrajoitus puuttuu yhdeltä nimettömältä tieosalta. Neljä rakennusrelaatiota ohitetaan, koska niiden jäseniä on otteen ulkopuolella. Siltojen korkeuserot eivät näy (B-78).

**Täydennykset.** Birgittalaiskorttelin seitsemältä pihakatuosuudelta (muun muassa Birgittalaiskatu ja Piritankatu) puuttui rajoitus. `punavuori-v1-overrides.json` antaa niille 20 km/h tieliikennelain 43 §:n mukaan.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoitus **Hietalahdesta Punavuoreen** alkaa saman ikkunan painikkeesta. Reitti kulkee Telakkakadulta Hietalahdenrannan ja Bulevardin kautta Albertinkadulle.
