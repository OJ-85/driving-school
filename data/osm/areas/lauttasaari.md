# Lauttasaari ja Länsiväylä

Alue jatkaa Länsisatamaa länteen kaupungin rajalle: Länsiväylän liittymät ja bussikaista 80 km/h nopeudessa sekä saaren rauhalliset kadut. (Backlog B-115.) Rajaus on 24.855–24.895 E, 60.145–60.1675 N, noin 2 210 × 2 500 metriä. Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 25.12.2026 kolmena ruutuna. Kunkin vastauksen SHA-256 on tiedoston `lauttasaari.json` luettelossa `tiles`:

| Ruutu (bbox) | SHA-256 |
| --- | --- |
| 24.855,60.145,24.895,60.15625 | `a114c7e97f3f4de60d281bf2e3aa3059853607820a8736a141e6adb28e25db16` |
| 24.855,60.15625,24.875,60.1675 | `00d86ea9d4158b2a3c6c9718d89284bf882e469b09a70ae5b4d40ece5c525baf` |
| 24.875,60.15625,24.895,60.1675 | `72e3556a5f5781181349876fa91867e5ad8d6db26eee14760dc5b0aba561c252` |

Suorita `node scripts/import-helsinki.mjs --area lauttasaari` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`. Alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`: korkeus on arvioitu 317 rakennukselle tyypistä sekä kahdeksi kerrokseksi 9 pienelle rakennukselle, joiden tyyppiä ei ole merkitty tarkemmin.

Otteessa on 504 tieosaa, 25 liikennevaloa, 40 pysäkkiä ja 1 590 rakennusta sekä 4 079 puuta, 3 339 polkua, 322 penkkiä ja 188 rakennusosaa. Länsiväylä on 23 tieosaa, kaikki 80 km/h. Kaistaristiriitoja ei ole.

Raportin mukaan 242 tieosan kaistamäärä on arvioitu ja 12 tieosalta puuttuu nopeusrajoitus (esimerkiksi Salakkakuja, Länsilahdenkuja, Särkikuja, Lanakuja). Täydennystiedosto antaa kahdelle pihakadun tieosalle 20 km/h:n rajoituksen (tieliikennelain 43 §). Maisemaraportti mainitsee rantaviivoja, jotka alkavat ja päättyvät otteen sisällä. Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
