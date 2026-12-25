# Laajasalo ja Kruunuvuorenranta

Alue (backlog B-119) kattaa Laajasalontien, Koirasaarentien ja Kruunuvuorenrannan sekä Kruunusiltojen raitiotien saaren puolella Kruunuvuorensillalta Yliskylään. Rajaus 25.0100–25.0850 E, 60.1580–60.1800 N on noin 4 150 × 2 450 metriä. Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 25.12.2026 kahtena ruutuna. Ruudut ja vastausten SHA-256-tiivisteet ovat tiedoston `laajasalo.json` kohdassa `tiles`. Neljä otetta tulevat samasta aineistosta, ja alue käyttää sääntöjä `levelsByType`, `smallLevels: 60` ja `houseLevels: 300`.

Suorita `node scripts/import-helsinki.mjs --area laajasalo` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 485 tieosaa, 66 raitiotieosuutta, 9 raitiovaunupysäkin pistettä, 31 liikennevalosolmua, yksi kääntymisrajoitus ja 2 958 rakennusta sekä 676 puuta, 75 penkkiä ja 71 rakennusosaa. 352 tieosan kaistamäärä on arvioitu, ja 46 tieosalta puuttuu nopeusrajoitus (lueteltu raportissa). Kaistaristiriitoja ei ole. Täydennystiedosto antaa kahdelle pihakadulle 20 km/h:n rajoituksen. Kruunuvuorensillasta alue sisältää vain itäpään. Hevossalmen sillalta puuttuu nopeusrajoitus. Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
