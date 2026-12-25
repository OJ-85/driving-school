# Kehä I Lahdenväylältä Myllypuroon

Alue (backlog B-109) jatkaa tuotua Kehä I:tä itään: Lahdenväylän liittymä, Kivikko, Kurkimäki ja Myllypuro. Takoraudantie, Malmin ajokoetoimipaikan listattu osoite, on alueen länsireunalla, joten B-80 tarvitsee tämän otteen. Rajaus 25.045–25.085 E, 60.218–60.249 N on noin 2 208 × 3 447 metriä. Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 25.12.2026 kahtena ruutuna. Rajaukset ja vastausten tiivisteet ovat tiedoston `keha-i-east.json` luettelossa `tiles`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area keha-i-east` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 1 039 tieosaa, 8 raitiotieosaa, 30 liikennevaloa, 128 pysäkkiä, 16 kääntymisrajoitusta ja 2 277 rakennusta sekä 2 109 puuta, 4 053 polkua, 159 penkkiä ja 65 rakennusosaa. Raportin mukaan 355 tieosan kaistamäärä on arvioitu ja 13 tieosalta puuttuu nopeusrajoitus. Nopeusrajoitus puuttuu muun muassa Takoraudantieltä, Ilmasillantieltä ja Ryynikujalta. Latokartanonsilmukan tieosalla 133147666 on kolme kaistaa ilman suuntajakoa; se on tarkistettava ennen ajoharjoitusta. Raide-Jokerin rata ja pysäkit (lähteessä `railway=light_rail`) ovat otteessa raitioteinä ja raitiovaunupysäkkeinä.

Siltojen, alikulkujen ja eritasoliittymien korkeuserot eivät näy (B-78). Ajoharjoituksia alueella ei vielä ole.
