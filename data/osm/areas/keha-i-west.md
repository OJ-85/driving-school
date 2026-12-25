# Kehä I Konalasta Hämeenlinnanväylälle

Alue täydentää Kehä I:n kaupungin sisällä: Vihdintien ja Hämeenlinnanväylän eritasoliittymät, sekoittuminen 80 km/h nopeudessa sekä Konala, Kannelmäki, Lassila ja Pirkkola. Itäreuna (24.935 E) liittyy alueeseen `keha-i`, joka alkaa samalta pituuspiiriltä. (Backlog B-114.) Rajaus on 24.855–24.935 E, 60.224–60.249 N, noin 4 420 × 2 780 metriä. Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 25.12.2026 neljänä ruutuna. Kunkin vastauksen SHA-256 on tiedoston `keha-i-west.json` luettelossa `tiles`:

| Ruutu (bbox) | SHA-256 |
| --- | --- |
| 24.855,60.224,24.895,60.2365 | `6898e6ec283cc6d92bf578a11a40dfaec211abaebc348304e63a2ff752581563` |
| 24.855,60.2365,24.895,60.249 | `dc43a3bae1a77e3592f2656c0d7143ca8550b8e0c1913d4e027ea031254717a4` |
| 24.895,60.224,24.935,60.2365 | `d00b1827133ddb425f04557106b8d67d35bd43c0205caf51b332aa96580fe89f` |
| 24.895,60.2365,24.935,60.249 | `dd2b6b22772c174cf0e87f7bee005c241106bbbc6d977d65111111b7011260a5` |

Suorita `node scripts/import-helsinki.mjs --area keha-i-west` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`. Alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`: korkeus on arvioitu 1 021 rakennukselle tyypistä sekä kahdeksi kerrokseksi 56 pienelle rakennukselle, joiden tyyppiä ei ole merkitty tarkemmin.

Otteessa on 1 227 tieosaa, 27 raitiotieosaa, 73 liikennevaloa, 208 pysäkkiä ja 4 900 rakennusta sekä 3 669 puuta, 5 466 polkua, 318 penkkiä ja 280 rakennusosaa. Kehä I on 71 tieosaa, lähes kaikki 80 km/h ja kolme tai neljä kaistaa ajosuuntaan. Kaistaristiriitoja ei ole.

Raportin mukaan 431 tieosan kaistamäärä on arvioitu ja 16 tieosalta puuttuu nopeusrajoitus (esimerkiksi Turkismiehenkuja, Sentnerikuja, Pitäjänkuja, Nuolitie). Täydennystiedosto antaa kahdelle pihakadun tieosalle 20 km/h:n rajoituksen (tieliikennelain 43 §). Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
