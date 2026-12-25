# Kontula, Mellunmäki ja Vartioharju

Alue kattaa Kontulan, Mellunmäen ja Vartioharjun, Itäväylän loppuosan, Kontulantien ja Kehä III:n alun (backlog B-126). Rajaus 25.085–25.140 E, 60.218–60.249 N on noin 3 040 × 3 450 metriä. Rajaus ylittää yhden API-kutsun 50 000 solmun rajan, joten se haettiin kolmena ruutuna 25.12.2026. Ruutujen rajaukset ja vastausten tiivisteet ovat tiedostossa `kontula-mellunmaki.json`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area kontula-mellunmaki` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 1 212 tieosaa, 32 liikennevaloa, 554 suojatietä, 148 pysäkkiä ja 4 964 rakennusta sekä 823 puuta, 4 403 polkua, 105 penkkiä ja 86 rakennusosaa. Raportin mukaan 669 tieosan kaistamäärä on arvioitu ja 40 tieosalta puuttuu nopeusrajoitus. Tieosien 35356702 ja 121495003 kaistaopasteissa on kolme nuolta, mutta kaistoja on merkitty kaksi ja yksi. Oikeaa kaistamäärää ei ole arvattu, joten kohdat on tarkistettava ennen ajoharjoituksia. Siltojen ja eritasojen korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
