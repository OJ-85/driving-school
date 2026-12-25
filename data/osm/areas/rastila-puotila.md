# Rastila, Puotila ja Vartiokylä

Alue kattaa Rastilan, Puotilan ja Vartiokylän eteläosan sekä Vuotien Vuosaaren sillalta Meripellontielle. Pientalokaduilla on tasa-arvoisia risteyksiä (backlog B-125). Rajaus 25.105–25.135 E, 60.198–60.218 N on noin 1 660 × 2 220 metriä. Rajaus ylittää yhden API-kutsun 50 000 solmun rajan, joten se haettiin kahtena ruutuna 25.12.2026. Ruutujen rajaukset ja vastausten tiivisteet ovat tiedostossa `rastila-puotila.json`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area rastila-puotila` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 359 tieosaa, 9 liikennevaloa, 140 suojatietä, 44 pysäkkiä ja 1 671 rakennusta sekä 1 521 puuta, 2 448 polkua, 57 penkkiä ja 225 rakennusosaa. Raportin mukaan 154 tieosan kaistamäärä on arvioitu ja 23 tieosalta puuttuu nopeusrajoitus. Tieosalla 4862253 on kaistatagi `lanes=1.5` (kapea kaksisuuntainen katu), ja tuonti käsittelee sen yhtenä kaistana kumpaankin suuntaan. Siltojen ja eritasojen korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
