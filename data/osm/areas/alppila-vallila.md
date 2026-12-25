# Alppila ja Vallila

Alue (backlog B-104) jatkaa Kallio–Hakaniemeä pohjoiseen: Sturenkatu, Teollisuuskatu ja Aleksis Kiven katu ovat monikaistaisia liikennevalokatuja, ja raitiotiet kulkevat ajokaistoilla. Rajaus 24.9400–24.9640 E, 60.1880–60.1980 N (noin 1 330 × 1 110 metriä). [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.94,60.188,24.964,60.198) palautti 32 064 solmua 25.12.2026. Vastauksen SHA-256 oli `a9ff9df4fe80fba92c891ffe3524f4074a8e3494398e49adfc921d772215eaae`.

Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType` ja `smallLevels: 60`. Suorita `node scripts/import-helsinki.mjs --area alppila-vallila` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 757 tieosaa, 179 raitiotieosaa, 82 liikennevaloa, 80 pysäkkiä, 27 kääntymisrajoitusta ja 738 rakennusta sekä 1 677 puuta, 1 346 polkua, 159 penkkiä ja 88 rakennusosaa. Raportin mukaan 229 tieosan kaistamäärä on arvioitu ja 5 tieosalta puuttuu nopeusrajoitus. Täydennystiedosto antaa 6 pihakatuosalle 20 km/h:n rajoituksen (tieliikennelaki 43 §). Siltojen, tunnelien ja eritasoliittymien korkeuserot eivät näy (B-78).

**Mäkelänkadun työmaa.** Otteen hetkellä Mäkelänkadun toinen ajorata on OSM:ssä rakenteilla (`highway=construction`, muutos 19.12.2026) ja toinen ajorata kaksisuuntainen (`was:oneway=yes`). Rakenteilla oleva ajorata ei kuulu tieverkkoon. Kaistojen jakoa suuntien kesken ei ole merkitty, joten raportissa on 45 kohtaa "odd lanes=3 without lanes:forward/backward", ja tuonti antaa niille kaksi kaistaa solmujärjestyksen suuntaan ja yhden vastakkaiseen. Hae alue uutena versiona, kun työmaa on päättynyt, ennen kuin kadulle tehdään ajoharjoituksia. Kaksi muuta kohtaa koskee raitiovaunun kaistatageja (Jämsänkatu ja Aleksis Kiven katu).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
