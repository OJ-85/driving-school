# Eira, Kaivopuisto ja Hernesaaren ranta

Alue jatkaa Punavuorta ja keskustaa etelään rantaa pitkin: Hernesaarenranta, Eiranranta, Merisatamanranta ja Ehrenströmintie sekä lähisaaret. Rajaus alkaa Punavuoren ja keskustan etelärajasta, joten Eiran korttelit ovat pääosin Punavuoren alueella. (Backlog B-123.) Rajaus on 24.929–24.967 E, 60.1470–60.1550 N (noin 2 100 × 890 metriä). [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9290,60.1470,24.9670,60.1550) palautti 11 517 solmua 25.12.2026. Vastauksen SHA-256 oli `b828e4bdeb04e9666bbf360c368bc292b5987236548b37edd928b8c3a657b7fb`. Neljä otetta tulevat samasta vastauksesta, ja alue käyttää sääntöjä `levelsByType` ja `smallLevels: 600`.

Suorita `node scripts/import-helsinki.mjs --area eira-kaivopuisto` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteen määrät: tieosia 46, raitiotieosia 4, liikennevaloja 0, rakennuksia 70, puita 397, polkuja 397, penkkejä 75 ja rakennusosia 4. Kaistamäärä on arvioitu 30 tieosalle. Alueella ei ole liikennevaloja. Rantaviiva alkaa ja päättyy otteen sisällä. Siltojen korkeuserot eivät näy (B-78).

**Täydennykset.** Birgittalaiskadun pihakatuosuudelta puuttui rajoitus. `eira-kaivopuisto-v1-overrides.json` antaa sille 20 km/h tieliikennelain 43 §:n mukaan.

**Pienet rakennukset.** Rannan kahviloilta ja saarten rakennuksilta puuttuu usein kerrostieto, ja kuusi kerrosta tekisi niistä torneja. Siksi raja on tällä alueella 600 m² eikä tavallinen 60 m². Raja on mallinnusratkaisu, ja se madaltaa myös kolme Merikadun ja Wecksellintien taloa yhteen kerrokseen.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
