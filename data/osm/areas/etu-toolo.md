# Etu-Töölö ja Hietaniemi

Alue jatkaa Kamppia ja Töölönlahtea länteen: Runeberginkatu ja Mechelininkatu raitioteineen ja ryhmityskaistoineen, Hietaniemenkatu, yksisuuntaisia kortteleita ja Hietaniemen ranta. (Backlog B-102.) Rajaus on 24.903–24.929 E, 60.1675–60.1815 N (noin 1 440 × 1 560 metriä). [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9030,60.1675,24.9290,60.1815) palautti 34 761 solmua 25.12.2026. Vastauksen SHA-256 oli `8fe544cf6dc4b1c86ce194928923b15d6b9a4f8e6c52595df3ddb53028d9bbc7`. Neljä otetta tulevat samasta vastauksesta, ja alue käyttää sääntöjä `levelsByType` ja `smallLevels: 60`.

Suorita `node scripts/import-helsinki.mjs --area etu-toolo` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteen määrät: tieosia 696, raitiotieosia 89, liikennevaloja 89, rakennuksia 550, puita 1 610, polkuja 2 083, penkkejä 147 ja rakennusosia 131. Kaistamäärä on arvioitu 174 tieosalle. Täydennystiedosto korjaa ristiriitaiset kaistatiedot (tarkistettu 26.12.2026). Arkadiankadun tieosilla 78315535 ja 78315540 keskimmäinen kolmesta ryhmitysnuolesta kuuluu pyöräkaistalle. Eteläisen Hesperiankadun tieosilta 28286828 ja 312661224 nuolet on poistettu, koska OSM ei kerro, mikä niistä on ylimääräinen. Tarkista ne paikan päällä, ennen kuin reitti käyttää risteystä. Käännös vasemmalle Runeberginkadulta Museokadulle on kielletty joka päivä kello 6–23 (relaatio 21157965), ja kielto on tuotu ympärivuorokautisena. Relaatioiden 2818346 ja 2818347 kiellot koskevat vain busseja. Nopeusrajoitus puuttuu kahdeksalta tieosalta, muun muassa Rajasaarenpenkereeltä ja yhdeltä Sibeliuksenkadun osuudelta. Rantaviiva alkaa ja päättyy otteen sisällä. Siltojen korkeuserot eivät näy (B-78).

**Täydennykset.** Perhonkadun, Sammonkadun ja Lapinrinteen 12 pihakatuosuudelta puuttui rajoitus. `etu-toolo-v1-overrides.json` antaa niille 20 km/h tieliikennelain 43 §:n mukaan.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
