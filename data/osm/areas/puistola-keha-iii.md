# Puistola sekä Kehä III:n ja Lahdenväylän liittymä

Backlogin kohta B-128 jatkaa Suutarila–Tapanilaa itään: Puistola, Tapulikaupunki ja Heikinlaakso sekä Kehä III:n ja Lahdenväylän eritasoliittymä. Alueella ovat aineiston suurimmat nopeudet, joten se sopii pitkiin liittymisiin ja poistumiskaistan valintaan. Rajaus on 25.020–25.095 E, 60.262–60.285 N (noin 4 135 × 2 557 metriä), ja sen pohjoisosa on Vantaata. Alue haettiin 2026-12-25 kolmena ruutuna, koska yksi API-kutsu palauttaa enintään 50 000 solmua:

| Ruutu (bbox) | SHA-256 |
| --- | --- |
| 25.02,60.262,25.0575,60.2735 | `cda8bd9773cfed3dc5fe6e24f657c33b534ea16ee10cf9ae701323ecd1fbbbca` |
| 25.02,60.2735,25.0575,60.285 | `9d9ed30736df39afa4b81c5decf198cfc817432d9d58d8138e0e50dc4fd5fa60` |
| 25.0575,60.262,25.095,60.285 | `abdd787317d46d4ffc9a7bb5249c18038384348e7d477520691fd1d538a83ed8` |

Suorita `node scripts/import-helsinki.mjs --area puistola-keha-iii` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 1 297 tieosaa, 42 liikennevaloa, 111 pysäkkiä, 6 686 rakennusta, 29 rakennusosaa, 713 puuta, 2 251 polkua ja 103 penkkiä. Lahdenväylän 43 tieosaa ovat 100 tai 120 km/h ja 2–3 kaistaa ajosuuntaan. Kehä III:n 58 tieosaa ovat 80 km/h ja 2–4 kaistaa. OSM:n rajoitus on yksi arvo, joten talvirajoitukset eivät ole mukana.

Raportti mainitsee viisi kaistaristiriitaa. Kanttorintien neljällä tieosalla on `lanes=1.5`, ja ne tuodaan yhtenä kaistana suuntaansa. Kehä III:n tieosalla 331368010 on kolme kaistaopastetta mutta kaksi kaistaa. Se pitää tarkistaa ennen ajoharjoitusta. 558 tieosan kaistamäärä on arvioitu, ja 45 tieosalta puuttuu nopeusrajoitus (enimmäkseen asuinkatuja ja Tapuliaukio). Pihakatuja ilman rajoitusta ei ole.

Alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`: 2 598 pientä rakennusta on merkitty vain tyypillä `yes`, `residential` tai `duplex`, ja ne saavat kaksi kerrosta. Eritasoliittymän sillat näkyvät tasossa (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
