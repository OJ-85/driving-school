# Sörnäinen–Kalasatama ja Itäväylän alku

Seitsemäs alue (backlog B-99) jatkaa Kallio–Hakaniemeä itään: Hämeentie, Sörnäisten rantatie, Hermannin rantatie, Kalasataman uusi katuverkko ja Itäväylä Kulosaaren sillalle. Se antaa Länsiväylän vastinparin: moottoritiemäinen väylä alkaa kaupungin kaduilta (50 km/h vaihtuu 70 km/h:iin). Rajaus 24.964–24.995 E, 60.1770–60.1920 N (noin 1 720 × 1 670 metriä) alkaa Kallio–Hakaniemen itäreunasta. [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9640,60.1770,24.9950,60.1920) palautti 38 242 solmua 14.12.2026. Vastauksen SHA-256 oli `8bf455d28339e121f9eca5bf29b4fdff3684001132f7ad99b9d0b5d91c194382`. Neljä otetta tulevat samasta vastauksesta, ja alue käyttää sääntöjä `levelsByType` ja `smallLevels: 60`.

Suorita `node scripts/import-helsinki.mjs --area sornainen` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 470 tieosaa, 58 raitiotieosaa, 42 liikennevaloa ja 464 rakennusta sekä 1 230 puuta, 1 727 polkua, 301 penkkiä ja 168 rakennusosaa. Raportin mukaan 114 tieosan kaistamäärä on arvioitu, 24 tieosalta puuttuu nopeusrajoitus (enimmäkseen Kalasataman uusia katuja, kuten Tihtaalinkatu, Nihdinranta ja Hanasaarenkatu), kahdella tieosalla on ristiriitainen kaistatagi ja yksi kääntymisrajoitus (relaatio 1019846) ei ole tuettua muotoa. Pihakatuja ilman rajoitusta ei ole. Maisemaraportti mainitsee kaksi rantaviivaa, jotka alkavat ja päättyvät otteen sisällä. Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
