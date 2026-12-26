# Kruununhaan ranta ja Tervasaari

Alue yhdistää Katajanokan ja Hakaniemen: Pohjoisranta, Siltavuorenranta, Hakaniemensillan eteläpää ja Tervasaari. Rajaus alkaa Katajanokan pohjoisreunasta. (Backlog B-116.) Rajaus on 24.958–24.982 E, 60.1720–60.1770 N (noin 1 330 × 560 metriä). [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9580,60.1720,24.9820,60.1770) palautti 8 393 solmua 25.12.2026. Vastauksen SHA-256 oli `8114210d28bcaeb74c291102365c4e98239919ed6b72098ffe877336d3e759f4`. Neljä otetta tulevat samasta vastauksesta, ja alue käyttää sääntöjä `levelsByType` ja `smallLevels: 500`.

Suorita `node scripts/import-helsinki.mjs --area kruununhaka` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteen määrät: tieosia 87, raitiotieosia 0, liikennevaloja 14, rakennuksia 103, puita 119, polkuja 381, penkkejä 64 ja rakennusosia 15. Kaistamäärä on arvioitu 8 tieosalle. Raitioteitä ei ole tällä rajauksella. Nopeusrajoitus puuttuu kolmelta tieosalta, joista yksi on Siltavuorenrantaa. Kaksi rakennusrelaatiota ohitetaan, koska niiden jäseniä on otteen ulkopuolella. Rantaviiva alkaa ja päättyy otteen sisällä. Siltojen korkeuserot eivät näy (B-78).

**Pienet rakennukset.** Rannan paviljongeilta, kerhotaloilta ja Korkeasaaren rakennuksilta puuttuu usein kerrostieto, ja kuusi kerrosta tekisi niistä torneja. Siksi raja on tällä alueella 500 m² eikä tavallinen 60 m². Raja on mallinnusratkaisu.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoitus **Kruununhaasta Pohjoisrantaan** alkaa saman ikkunan painikkeesta. Reitti kulkee Meritullinkadulta Liisankadun kautta Pohjoisrantaan ja päättyy ennen Hakaniemensiltaa.
