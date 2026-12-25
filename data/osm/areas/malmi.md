# Malmi ja Tapaninvainio

Alue (backlog B-110) on esikaupungin pääkatuja, pientalokatuja ja tasa-arvoisia risteyksiä ajokoetoimipaikan lähellä: Malmin kauppatie, Kirkonkyläntie ja Tapaninvainiontie. B-80 tarvitsee sen yhdessä alueen `keha-i-east` kanssa. Rajaus 24.965–25.045 E, 60.249–60.262 N on noin 4 413 × 1 446 metriä. Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 25.12.2026 kahtena ruutuna. Rajaukset ja vastausten tiivisteet ovat tiedoston `malmi.json` luettelossa `tiles`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area malmi` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 737 tieosaa, 25 liikennevaloa, 87 pysäkkiä, 5 kääntymisrajoitusta ja 3 565 rakennusta sekä 1 381 puuta, 2 100 polkua, 165 penkkiä ja 51 rakennusosaa. Raportin mukaan 273 tieosan kaistamäärä on arvioitu ja 41 tieosalta puuttuu nopeusrajoitus. Nopeusrajoitus puuttuu enimmäkseen lyhyiltä asuinkaduilta sekä Saniaistieltä. Päärata ei ole otteessa, koska tuonti lukee vain raitiotiet ja pikaraitiotien.

Siltojen, alikulkujen ja eritasoliittymien korkeuserot eivät näy (B-78). Ajoharjoituksia alueella ei vielä ole.
