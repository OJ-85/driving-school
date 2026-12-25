# Malminkartano ja Hakuninmaa

Alue jatkaa läntistä Kehä I:tä pohjoiseen kaupungin rajalle: Hämeenlinnanväylä 80 km/h, Vanha Kaarelantie sekä Malminkartanon, Hakuninmaan ja Kuninkaantammen asuinkadut. (Backlog B-130.) Rajaus on 24.845–24.905 E, 60.249–60.262 N, noin 3 310 × 1 450 metriä. Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 25.12.2026 kahtena ruutuna. Kunkin vastauksen SHA-256 on tiedoston `malminkartano-hakuninmaa.json` luettelossa `tiles`:

| Ruutu (bbox) | SHA-256 |
| --- | --- |
| 24.845,60.249,24.875,60.262 | `0bd23788cb9d1d88f04c78e7e26e1ad147537d0fc2700ad4e3cdb49aa2576381` |
| 24.875,60.249,24.905,60.262 | `b02853b20ebd7d4d555dff5907cc9caa8d7df0737538487184d45e9250a7ec0a` |

Suorita `node scripts/import-helsinki.mjs --area malminkartano-hakuninmaa` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`. Alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`: korkeus on arvioitu 461 rakennukselle tyypistä sekä kahdeksi kerrokseksi 185 pienelle rakennukselle, joiden tyyppiä ei ole merkitty tarkemmin.

Otteessa on 445 tieosaa, 23 liikennevaloa, 60 pysäkkiä ja 2 504 rakennusta sekä 3 482 puuta, 2 974 polkua, 307 penkkiä ja 417 rakennusosaa. Hämeenlinnanväylä on 11 tieosaa, kaikki 80 km/h. Kaistaristiriitoja ei ole.

Raportin mukaan 171 tieosan kaistamäärä on arvioitu ja 10 tieosalta puuttuu nopeusrajoitus (Tuohipolku, Yhtiönkuja, Palokuja, Aapraminkaari). Täydennystiedosto antaa kolmelle pihakadun tieosalle 20 km/h:n rajoituksen (tieliikennelain 43 §). Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
