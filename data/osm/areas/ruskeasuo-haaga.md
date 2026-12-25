# Ruskeasuo ja Haaga

Alue täydentää kaupunkia Mannerheimintien pohjoispäästä länteen ja pohjoiseen: Haagan monikaistainen liikenneympyrä pikaraitioteineen, Vihdintie, Hakamäentie ja Hämeenlinnanväylän alku, jossa 50 km/h vaihtuu 80 km/h:iin. (Backlog B-108.) Rajaus on 24.88–24.915 E, 60.198–60.224 N, noin 1 930 × 2 890 metriä. Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 25.12.2026 kahtena ruutuna. Kunkin vastauksen SHA-256 on tiedoston `ruskeasuo-haaga.json` luettelossa `tiles`:

| Ruutu (bbox) | SHA-256 |
| --- | --- |
| 24.88,60.198,24.915,60.211 | `9697e02d46e29a28c26cde247fe958e1936d2f90e942c6fc3955b46431dee245` |
| 24.88,60.211,24.915,60.224 | `461db7b06c9fe3ca832e4ad34c85d453d2dc371104028fe34a7e2a2dc8c4f42a` |

Suorita `node scripts/import-helsinki.mjs --area ruskeasuo-haaga` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`. Alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`: korkeus on arvioitu 273 rakennukselle tyypistä sekä kahdeksi kerrokseksi 14 pienelle rakennukselle, joiden tyyppiä ei ole merkitty tarkemmin.

Otteessa on 1 140 tieosaa, 122 raitiotieosaa, 84 liikennevaloa, 126 pysäkkiä ja 1 568 rakennusta sekä 1 984 puuta, 3 126 polkua, 176 penkkiä ja 161 rakennusosaa. 25 kaistaristiriidasta 24 on Steniuksentien tagi `lanes=1.5` (kapea kaksisuuntainen katu, johon tuonti jättää yhden kaistan suuntaansa). Yksi on Hakamäentien tieosa 29712374, jolla on kolme kaistanuolta mutta kaksi kaistaa. Lukuja ei ole korjattu arvaamalla. Hakamäentien tunneli näkyy maan tasossa.

Raportin mukaan 470 tieosan kaistamäärä on arvioitu ja 31 tieosalta puuttuu nopeusrajoitus (esimerkiksi Kivitorpantie, Lokkalantie, Rakuunantie, Hilda Flodinin aukio). Täydennystiedosto antaa yhdelle pihakadun tieosalle 20 km/h:n rajoituksen (tieliikennelain 43 §). Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
