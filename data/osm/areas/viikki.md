# Viikki, Pihlajamäki ja Viikinranta

Alue (backlog B-117) yhdistää Lahdenväylän (100 km/h), Viikintien, Pihlajamäen ja Latokartanon. Raide-Jokeri risteää katujen kanssa Viikissä. Rajaus 24.99–25.045 E, 60.206–60.236 N on noin 3 037 × 3 336 metriä. Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 25.12.2026 kahtena ruutuna. Rajaukset ja vastausten tiivisteet ovat tiedoston `viikki.json` luettelossa `tiles`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area viikki` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 808 tieosaa, 47 raitiotieosaa, 35 liikennevaloa, 82 pysäkkiä, 20 kääntymisrajoitusta ja 1 366 rakennusta sekä 1 568 puuta, 3 645 polkua, 160 penkkiä ja 88 rakennusosaa. Raportin mukaan 187 tieosan kaistamäärä on arvioitu ja 11 tieosalta puuttuu nopeusrajoitus. Tieosien 44738186 (Viikintie) ja 139081837 (Kiviteltankatu) kaistatagit ovat murtolukuja (`lanes=1.8` ja `lanes=1.5`), ja tuonti käyttää niillä yhtä kaistaa suuntaansa. Kääntymisrajoitus 2140130 ei ole tuettua muotoa. Raide-Jokerin rata ja pysäkit (lähteessä `railway=light_rail`) ovat otteessa raitioteinä ja raitiovaunupysäkkeinä.

Siltojen, alikulkujen ja eritasoliittymien korkeuserot eivät näy (B-78). Ajoharjoituksia alueella ei vielä ole.
