# Kehä I Tuusulanväylältä Lahdenväylälle

Neljäs alue (backlog B-82) on Kehä I liittymineen Tuusulanväylältä Lahdenväylälle sekä Maunulan, Pakilan, Malmin ja Pukinmäen kadut: noin 6 071 × 1 446 metriä (rajaus 24.935–25.045 E, 60.236–60.249 N). Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 13.12.2026 neljänä vierekkäisenä kaistaleena. Kunkin vastauksen SHA-256 on `data/osm/areas/keha-i.json`-tiedoston `tiles`-luettelossa samassa järjestyksessä:

| Kaistale (bbox) | SHA-256 |
| --- | --- |
| 24.935,60.236,24.9625,60.249 | `514252d297e9b8d0e2562586e2f39098df3bdeb3021427ddf619d769279eb799` |
| 24.9625,60.236,24.99,60.249 | `7b2b9b1d3471fbf5a914a036a534fd222e2444422d71abf73d3beadc08a29683` |
| 24.99,60.236,25.0175,60.249 | `2b47ac19d01d4f460010e3ea34d2c5c88106f955d7279ad2a39d4c3bbdae81d6` |
| 25.0175,60.236,25.045,60.249 | `48c3aa5001cadd188e9ea4196ed442d9907bbd046154566af81a50e28e229ab4` |

Tuo alue antamalla vastaukset hakemistona: `node scripts/import-helsinki.mjs --area keha-i <hakemisto>`. Hakemiston `*.json`-tiedostot luetaan nimen mukaan järjestettyinä, kunkin tiiviste tarkistetaan, ja rajoilla toistuvat solmut ja tiet yhdistetään tunnisteen mukaan (uusin versio jää). Valitsimet `--landscape`, `--details` ja `--parts` käyttävät samoja kaistaleita.

Otteessa on 895 tieosaa, 41 liikennevaloa, 99 pysäkkiä, 48 kääntymisrajoitusta, 3 801 rakennusta ja 60 rakennusosaa sekä 1 232 puuta. Kehä I on 73 tieosaa, kaikki 80 km/h ja 2–4 kaistaa ajosuuntaan. Kaistaristiriitoja ei ole. 23 tieosalta puuttuu nopeusrajoitus (enimmäkseen asuinkatuja, joilla taajaman yleisrajoitus pätee), ja ne on lueteltu raportissa. Täydennystiedosto antaa yhdelle pihakadulle 20 km/h:n rajoituksen. Esikaupungin rakennuksista monelta puuttuu korkeus, joten alueella on `levelsByType`: merkitsemätön vaja, autotalli tai katos saa yhden kerroksen ja pientalo kaksi (1 042 rakennusta). Eritasoliittymien sillat näkyvät 3D-näkymässä tasossa, kunnes B-78 tuo korkeustasot.
