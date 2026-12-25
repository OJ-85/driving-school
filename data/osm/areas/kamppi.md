# Kamppi–Mannerheimintie

## Kampin puut, viheralueet ja vesi

Kampin 3D-näkymän puut, nurmikot, puistot ja vesialtaat tulevat erillisestä maisemaotteesta (backlog B-68). Se on haettu 13.12.2026 samalla rajauksella kuin tieverkko. [OSM API:n vastauksen](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9290,60.1660,24.9450,60.1725) SHA-256 oli `c702ba80efc6bb2c517891e587aeba820738f764f301f45ad36aa46c9e2121f3`. Tieverkon versio `kamppi-v1` ei muutu, joten sitä käyttävät ajot ja uusinnat toistuvat samoin. Rajaus on sama, joten maisema käyttää samaa origoa kuin tieverkko.

Pakattu lähde `kamppi-landscape-v1.osm.json.gz` säilyttää otteen sisällä olevat puut (`natural=tree`, lehtityyppi ja korkeus), puurivit, puistot, puutarhat, leikkipaikat, nurmikot, kukkapenkit, pensaikot, metsät, vesialueet (`natural=water`) ja rantaviivan (`natural=coastline`) solmuineen ja versioineen. Katoilla, maan alla ja sisätiloissa olevat alueet jätetään pois.

Suorita `node scripts/import-helsinki.mjs --area kamppi --landscape`. Komento muodostaa tiedostot:

- `kamppi-landscape-v1.json`: puiden pisteet, alueiden ulko- ja sisärenkaat lajeittain (suurin ensin, jotta puiston sisäiset nurmikot piirtyvät sen päälle) ja rantaviivat metreinä.
- `kamppi-landscape-v1-report.json`: puiden, viheralueiden ja vesialueiden määrät sekä ohitetut alueet.

Otteessa on 480 puuta ja 123 viher- ja vesialuetta (niistä viisi vesialuetta), eikä rantaviivaa: Hietalahden ranta jää rajauksen ulkopuolelle. Esplanadin puiston relaatio ohitetaan, koska sen jäsenet ulottuvat otteen ulkopuolelle. Merkitsemättömien puiden 7–12 metrin korkeus, latvuksen muoto ja värit sekä rantaviivan kahden metrin laiturireuna ovat mallinnusratkaisuja.

## Kampin kävelytiet, penkit ja kattomuodot

Kampin 3D-näkymän jalkakäytävät, kävelykadut ja -aukiot, portaat, pyörätiet, penkit ja kattomuodot tulevat toisesta erillisestä otteesta (backlog B-68). Se on haettu 13.12.2026 samalla rajauksella. [OSM API:n vastauksen](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9290,60.1660,24.9450,60.1725) SHA-256 oli `6017277fb78fadd364053c0a45fdf4a45917def4b7eaad6d75ddfb8890247a12`. Tieverkon versio `kamppi-v1` ei muutu.

Pakattu lähde `kamppi-details-v1.osm.json.gz` säilyttää tieosat `highway=footway|path|pedestrian|steps|cycleway` solmuineen (suojatiet, tunnelit, katetut ja sisätilojen käytävät, liukuportaat sekä muut kuin katutason kerrokset jätetään pois), penkit (`amenity=bench`, suunta ja selkänoja) ja rakennusten kattotiedot (`roof:shape`, `roof:height`, `roof:levels`, `roof:colour`, `roof:orientation`, `roof:direction`) ilman geometriaa. Kattotiedot liitetään tieverkon rakennuksiin tunnisteen perusteella.

Suorita `node scripts/import-helsinki.mjs --area kamppi --details`. Komento muodostaa tiedostot `kamppi-details-v1.json` (polut, aukiot, penkit metreinä ja katot rakennustunnuksittain) ja `kamppi-details-v1-report.json` (määrät lajeittain).

Otteessa on 1 248 polkua, 53 kävelyaukiota, 66 penkkiä ja 86 rakennuksen kattotiedot, joista 25 on harja-, aumakatto-, pyramidi-, pulpetti- tai kupolikattoja. Rakennusosien (`building:part`) katot eivät ole mukana, koska tieverkon otteessa on vain rakennusten ääriviivat. Kattojen korkeus ilman `roof:height`- tai `roof:levels`-tietoa (noin 35 asteen harja), väri ilman `roof:colour`-tietoa, polkujen leveydet ja penkin malli ovat mallinnusratkaisuja.
