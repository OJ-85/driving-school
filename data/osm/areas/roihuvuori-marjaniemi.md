# Roihuvuori, Tammisalo ja Marjaniemi

Alue (backlog B-132) on rauhallista asuinaluetta: Roihuvuoren kerrostalokadut, Tammisalon ja Marjaniemen pientalokadut, tasa-arvoisia risteyksiä ja kanavan sillat. Rajaus 25.0550–25.1050 E, 60.1800–60.2060 N on noin 2 760 × 2 890 metriä. Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 25.12.2026 kahtena ruutuna. Ruudut ja vastausten SHA-256-tiivisteet ovat tiedoston `roihuvuori-marjaniemi.json` kohdassa `tiles`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area roihuvuori-marjaniemi` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 379 tieosaa, 5 liikennevalosolmua, 0 kääntymisrajoitusta ja 2 087 rakennusta sekä 549 puuta, 76 penkkiä ja 34 rakennusosaa. 260 tieosan kaistamäärä on arvioitu, ja 40 tieosalta puuttuu nopeusrajoitus (lueteltu raportissa). Marjaniementien tieosalla 4287116 on kolme kaistaa ilman suuntajakoa, ja Ramsinniementien kolmella osalla kaistamäärä on 1,5; ne ovat raportissa tarkistettavina. Raitioteitä ei ole. Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
