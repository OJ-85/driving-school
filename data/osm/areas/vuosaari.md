# Vuosaaren keskusta ja Aurinkolahti

Alue kattaa Vuosaaren keskustan ja metroaseman, monikaistaisen Vuotien, Leikosaarentien ja Aurinkolahden uudet asuinkorttelit (backlog B-124). Rajaus 25.135–25.165 E, 60.198–60.218 N on noin 1 660 × 2 220 metriä. Rajaus ylittää yhden API-kutsun 50 000 solmun rajan, joten se haettiin kahtena ruutuna 25.12.2026. Ruutujen rajaukset ja vastausten tiivisteet ovat tiedostossa `vuosaari.json`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area vuosaari` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 696 tieosaa, 17 liikennevaloa, 233 suojatietä, 65 pysäkkiä ja 1 079 rakennusta sekä 2 480 puuta, 3 824 polkua, 310 penkkiä ja 1 369 rakennusosaa. Raportin mukaan 167 tieosan kaistamäärä on arvioitu ja 22 tieosalta puuttuu nopeusrajoitus. Kaksi rakennusrelaatiota jäi pois, koska niiden jäseniä puuttuu otteesta. Kuudellatoista tieosalla on kaistatagi `lanes=1.5` (kapea kaksisuuntainen katu). Tuonti käsittelee ne yhtenä kaistana kumpaankin suuntaan. Täydennystiedosto `vuosaari-v1-overrides.json` antaa 14 nimettömälle pihakatuosuudelle 20 km/h:n rajoituksen [tieliikennelain 43 §:n](https://www.finlex.fi/fi/lainsaadanto/2018/729) mukaan. Siltojen ja eritasojen korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
