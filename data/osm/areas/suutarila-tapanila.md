# Suutarila, Siltamäki ja Tapanila

Backlogin kohta B-127 kattaa kaupungin pohjoisreunan Tuusulanväylältä Tapanilaan: Tuusulanväylän liittymät, Suutarilantien, Tapaninkyläntien ja tiheät pientalokadut tasa-arvoisine risteyksineen. Rajaus on 24.965–25.020 E, 60.262–60.285 N (noin 3 033 × 2 557 metriä). Se ylittää yhden API-kutsun 50 000 solmun rajan, joten alue haettiin 2026-12-25 kahtena ruutuna:

| Ruutu (bbox) | SHA-256 |
| --- | --- |
| 24.965,60.262,24.9925,60.285 | `a499dee28f3386cc2d975d4a4d4db2076e53d4113cf391834428b20779e91be7` |
| 24.9925,60.262,25.02,60.285 | `d152dd0942fb46bf29af75ebbe81e5543d157f1c4c1528b53e26d0efd7857f14` |

Suorita `node scripts/import-helsinki.mjs --area suutarila-tapanila` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 802 tieosaa, 52 liikennevaloa, 98 pysäkkiä, neljä kääntymisrajoitusta, 4 395 rakennusta, 16 rakennusosaa, 756 puuta, 2 267 polkua ja 138 penkkiä. Tuusulanväylän 30 tieosaa ovat 80 km/h ja 2–3 kaistaa ajosuuntaan. Kaistaristiriitoja ei ole, ja 253 tieosan kaistamäärä on arvioitu. Nopeusrajoitus puuttuu 28 tieosalta, jotka ovat enimmäkseen asuinkatuja. Täydennystiedosto antaa yhdelle pihakadulle 20 km/h:n rajoituksen.

Alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`: 1 944 pientä rakennusta on merkitty vain tyypillä `yes`, `residential` tai `duplex`, ja ne saavat kaksi kerrosta. Maisemaotteesta puuttuu neljä monikulmiota, joiden jäseniä on rajauksen ulkopuolella. Siltojen korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
