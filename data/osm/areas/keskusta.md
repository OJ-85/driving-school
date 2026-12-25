# Keskusta: Kluuvi, Kaartinkaupunki, Kauppatori ja Eteläsatama

Viides laajempi alue (backlog B-97) täyttää Kampin ja Hakaniemen välin: Rautatientori, Aleksanterinkatu, Esplanadin yksisuuntainen katupari, Erottaja, Kauppatori sekä Olympia- ja Makasiiniterminaalit. Rajaus 24.945–24.958 E, 60.1550–60.1765 N (noin 720 × 2 390 metriä) alkaa Kampin itäreunasta ja päättyy Kallio–Hakaniemen etelärajaan. Mannerheimintien lyhyt osuus Kiasman ja Töölönlahden kohdalla jää yhä alueiden ulkopuolelle. Alue on yksi [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9450,60.1550,24.9580,60.1765) (41 885 solmua). Vastaus haettiin 14.12.2026, ja sen SHA-256 oli `04e6548995e68cd8eb37e63e7520ab4ed3b2335a1089cf3dfea4e8a116fb44ba`. Tieverkko, maisema, yksityiskohdat ja rakennusosat ovat saman vastauksen neljä otetta.

Suorita `node scripts/import-helsinki.mjs --area keskusta` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 799 tieosaa, 221 raitiotieosaa, 64 liikennevaloa ja 757 rakennusta sekä 1 157 puuta, 2 571 polkua, 297 penkkiä ja 265 rakennusosaa. Raportin mukaan 284 tieosan kaistamäärä on arvioitu ja 16 tieosalta puuttuu nopeusrajoitus (muun muassa Fabianinkadun osuudet, Olympiaranta ja nimettömät satamatiet). Pihakatuja ilman rajoitusta ei ole, joten täydennystiedostoa ei tarvita. Kaksi rakennusrelaatiota ohitetaan, koska niiden jäseniä on otteen ulkopuolella.

**Pienet rakennukset.** Kauppatorin kioskit, puistojen käymälät ja paviljongit, katokset ja Allas Poolin rakennukset ovat OSM:ssä usein ilman kerros- tai korkeustietoa, jolloin keskustan oletus (kuusi kerrosta) tekisi niistä torneja. Keskustalle on siksi valittu `levelsByType` (kuten Kehä I:llä: vajat, katokset, kioskit, käymälät ja kasvihuoneet yksi kerros) ja uusi `smallLevels: 60`: merkitsemätön rakennus, jonka pohja on alle 60 m², on yksikerroksinen. Raportin kohdat `levelsByType` (74) ja `smallLevels` (49) kertovat, kuinka moneen rakennukseen sääntöjä käytettiin. Raja on mallinnusratkaisu.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsingin 3D-näkymät** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
