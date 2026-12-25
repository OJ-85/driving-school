# Kulosaari–Herttoniemi ja Itäväylä

Alue (backlog B-107) jatkaa Itäväylää Sörnäisistä itään: Itäväylä 70–80 km/h ja sen lähekkäiset liittymät, Kulosaaren ja Herttoniemenrannan kadut, Laajasalontie sekä Herttoniemen yritysalue. Rajaus 24.9950–25.0550 E, 60.1800–60.2060 N on noin 3 320 × 2 890 metriä. Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 25.12.2026 kolmena ruutuna. Ruudut ja vastausten SHA-256-tiivisteet ovat tiedoston `kulosaari-herttoniemi.json` kohdassa `tiles`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area kulosaari-herttoniemi` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 1 182 tieosaa, 2 raitiotieosuutta, 54 liikennevalosolmua, 11 kääntymisrajoitusta ja 2 583 rakennusta sekä 1 007 puuta, 273 penkkiä ja 32 rakennusosaa. 502 tieosan kaistamäärä on arvioitu, ja 16 tieosalta puuttuu nopeusrajoitus (lueteltu raportissa). Suunnittelijankadun tieosalla 4261968 on kolme kaistaa mutta kaistaopasteet vain kahdelle, joten se kaipaa tarkistusta. Kaksi kääntymisrajoitusta (relaatiot 1019845 ja 1019846) ei ole tuettua muotoa. Täydennystiedosto antaa neljälle nimettömälle pihakadun osalle 20 km/h:n rajoituksen. Metro kulkee Itäväylän vieressä, mutta sitä ei tuoda. Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
