# OpenStreetMap-aineisto (Helsinki)

Tämä hakemisto sisältää Helsingin alueiden tieverkon ja rakennusten lähdeaineiston sekä niistä johdetun aineiston, jota peli käyttää.

**Lähde.** © OpenStreetMap contributors. Aineisto on saatavilla [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/) -lisenssillä. Lisätietoja: <https://www.openstreetmap.org/copyright>.

**Johdettu aineisto.** Tuontiskriptin tuottamat tiedostot (tieverkko, kaistat, rakennusten pohjat ja käsin tehdyt täydennykset) ovat johdettu tietokanta. Ne julkaistaan samalla ODbL 1.0 -lisenssillä tässä hakemistossa, ja niitä saa käyttää ja jakaa lisenssin ehdoin. Pelin muu lähdekoodi ja sisältö eivät kuulu ODbL:n piiriin.

**Näkyvä maininta.** Peli näyttää tekstin "© OpenStreetMap contributors" ja linkin osoitteeseen <https://www.openstreetmap.org/copyright> aloitusnäkymän tekijätiedoissa ja jokaisessa Helsingin ajossa.

**Tavaramerkit.** Raitiovaunut ja bussit käyttävät yleisiä värejä. HSL:n värityksiä ja logoja ei käytetä.

`kallio-tram-tracks-v1.osm.json` sisältää saman otteen viiden raitiotieosuuden solmut, versiot ja 1 000 millimetrin raideleveyden. Tuonti tuottaa metriset keskiviivat tiedostoon `kallio-tram-tracks-v1.json`. Piirto rajaa radan karttaikkunaan ja asettaa kiskot raideleveyden päähän toisistaan. Harjoitusruudun paikka jättää keskiviivan molemmille puolille tilaa pelin 2,3 metriä leveän raitiovaunun rungolle ja lisäksi puolen metrin mallinnusvaran. [Tieliikennelain 37 §](https://www.finlex.fi/fi/lainsaadanto/2018/729?language=fin)

`kallio-bus-stops-v1.osm.json` sisältää Agricolankadun pysäkin H2340 odotuspaikan (solmu 12651679830, versio 4) ja jalkakäytävän (tieosa 30240570, versio 11). Otteessa odotuspaikka sijaitsee Kaarlenkadun tieosan 75731410 länsipuolella. Pysäkillä ei lähteen mukaan ole katosta eikä penkkiä. Tuonti tuottaa metriset koordinaatit tiedostoon `kallio-bus-stops-v1.json`. E6-merkin sijainti perustuu odotuspaikan solmuun. Merkin suunta ja jalkakäytävän kahden metrin leveys ovat arvioita. Aineistosta puuttuvat pysäkkikorokkeen ja pysäkkiä rajaavien tiemerkintöjen mitat. Harjoitus varaa pysäkin puoleiselta kaistalta 12 metriä kumpaankin suuntaan merkin kohdalta. [Tieliikennelain liite 3.5, E6](https://www.finlex.fi/fi/lainsaadanto/2018/729?language=fin)

Kun lähdeaineisto päivitetään uudempaan otteeseen, kirjaa otteen päivämäärä ja tiiviste tänne ja nosta kartta-aineiston versiota, jotta vanhat uusinnat toistuvat samoin (backlog B-67, B-81).

| Alue | Ote | Pakatun lähteen SHA-256 |
| --- | --- | --- |
| Kallion kirkon ympäristö, Helsinki | 12.12.2026 · `kallio-v1.osm.json.gz` | `f78225e54ebd1830c7374e11ccb27c2d4e10d93d4bd495c7450826b51c738f12` |
| Kamppi–Mannerheimintie, Helsinki | 12.12.2026 · `kamppi-v1.osm.json.gz` | `4b3e3b8167fed2b93f4ac33590095b11a2308d3bb157fb6f7bae05da4a2ca0f4` |
| Kamppi–Mannerheimintie, maisema | 13.12.2026 · `kamppi-landscape-v1.osm.json.gz` | `8424215bb0efb67fd6710dbcd114d7873016f76370fe31eeee20364209278eb9` |
| Kamppi–Mannerheimintie, kävelytiet, penkit ja katot | 13.12.2026 · `kamppi-details-v1.osm.json.gz` | `7e128bcb01917bbe7606c5216effeae2e49b03dac6b47f471e28a7507147c852` |
| Länsisatama–Jätkäsaari, Ruoholahti ja Länsiväylä | 13.12.2026 · `lansisatama-v1.osm.json.gz` | `61246d91b15fce2f1c2986bbbb8dfa6636f087ac9ac69da0d485a6f00fd71668` |
| Länsisatama, maisema ja meri | 13.12.2026 · `lansisatama-landscape-v1.osm.json.gz` | `c382335e3e10e72abe86412b8e592c53d755a2c985d7287556ae3fb557e09523` |
| Kamppi–Mannerheimintie, rakennusosat | 13.12.2026 · `kamppi-parts-v1.osm.json.gz` | `5f2e65cdd2465dee4be76f065d7a9c9ab411ef40d97ef154deaaa0254ba7d79b` |
| Länsisatama, rakennusosat | 13.12.2026 · `lansisatama-parts-v1.osm.json.gz` | `4c44f03dc19a442c3da2e4e70494b798e4c284e44f29e8fb3bee474d7b3703c7` |
| Kallio–Hakaniemi | 13.12.2026 · `kallio-hakaniemi-v1.osm.json.gz` | `fd16f02eae24fbafa9bba16836ec99a8155bfea65ad406acf9a1f301ec2f9a8c` |
| Kallio–Hakaniemi, maisema ja meri | 13.12.2026 · `kallio-hakaniemi-landscape-v1.osm.json.gz` | `0d3343e94516b74306de50800f99b51a42d1990214f349e51491d6a61a2b7952` |
| Kallio–Hakaniemi, kävelytiet, penkit ja katot | 13.12.2026 · `kallio-hakaniemi-details-v1.osm.json.gz` | `98c614f45594f90a0e15d6c5493e3f3fe3134e9e9e567b2ccf078473622c3038` |
| Kallio–Hakaniemi, rakennusosat | 13.12.2026 · `kallio-hakaniemi-parts-v1.osm.json.gz` | `19b2f5281d3500b92694b30dbdfe5053adc17593ebfc1a6c5a15a1cc8cf70acd` |
| Länsisatama, kävelytiet, penkit ja katot | 13.12.2026 · `lansisatama-details-v1.osm.json.gz` | `94f0b6b80e84a053ea66f84131467d5d9b485e00603a76c162d824d405968680` |
| Kehä I, Tuusulanväylä–Lahdenväylä (4 aluetta yhdistettynä) | 13.12.2026 · `keha-i-v1.osm.json.gz` | `8ed110fab6832dcf61da0e7f23954114ec7f67e864807d27bae96dc0e16ef78e` |
| Kehä I, maisema | 13.12.2026 · `keha-i-landscape-v1.osm.json.gz` | `0c0c6dbaf55bcdbb555fce1834d0fe84aca09b06aa527e66320ce70768b524b7` |
| Kehä I, kävelytiet, penkit ja katot | 13.12.2026 · `keha-i-details-v1.osm.json.gz` | `83c463bfae6f5724cde816e89c530a57e52173dff691944cf9f2c659dea74c30` |
| Kehä I, rakennusosat | 13.12.2026 · `keha-i-parts-v1.osm.json.gz` | `2a4eab7c8239f74d767fa11365b9a16ff5773004056e0fd1fe464d8efc2dc54c` |
| Keskusta, Kauppatori ja Eteläsatama | 14.12.2026 · `keskusta-v1.osm.json.gz` | `461feb1547a1b0abdba3668c53eeabb81ea53172dd18c237d59bd33a8bb289dd` |
| Keskusta, maisema ja meri | 14.12.2026 · `keskusta-landscape-v1.osm.json.gz` | `93733470c7d43836cff02c57da3aa1d471b450192d3d4a235480ddc7ae0cdff2` |
| Keskusta, kävelytiet, penkit ja katot | 14.12.2026 · `keskusta-details-v1.osm.json.gz` | `6009029f4d74eca6c0bc0efb8e7b8bb1a2cdcd9e7bca3825530001c88f47ad1b` |
| Keskusta, rakennusosat | 14.12.2026 · `keskusta-parts-v1.osm.json.gz` | `5363ef220565d3c5d24c32e6c73a7fb310d44e6672971ae3453e6e2132614517` |
| Katajanokka ja Katajanokan terminaali | 14.12.2026 · `katajanokka-v1.osm.json.gz` | `21c66ce70abcba3f1b4847cd6a51cdbdbf6f06abdb6a66f005c05f79eaa50ff6` |
| Katajanokka, maisema ja meri | 14.12.2026 · `katajanokka-landscape-v1.osm.json.gz` | `8329ab7453685a0b1aff71aa439fcef4dbc806a1df205bda48f78a87b27d22f6` |
| Katajanokka, kävelytiet, penkit ja katot | 14.12.2026 · `katajanokka-details-v1.osm.json.gz` | `55b3b84ec044e5c94727d516e5052dc03c63c748d0bd4ec94409470cece253cf` |
| Katajanokka, rakennusosat | 14.12.2026 · `katajanokka-parts-v1.osm.json.gz` | `8f5f09d1b3f38fd141bdd4d6f378a2bc26e97e5f1a8d82b9cc15578f7ea968d7` |
| Sörnäinen–Kalasatama ja Itäväylän alku | 14.12.2026 · `sornainen-v1.osm.json.gz` | `2e290e5b20e8139efd767b5865840e31ac4329ebcf8be15197c30645e0734aae` |
| Sörnäinen–Kalasatama, maisema ja meri | 14.12.2026 · `sornainen-landscape-v1.osm.json.gz` | `51cd6e9558caa434695c9d90c729fc03ece856e91eb8a7a682ed47cc3baa2fbf` |
| Sörnäinen–Kalasatama, kävelytiet, penkit ja katot | 14.12.2026 · `sornainen-details-v1.osm.json.gz` | `0d9bca8b270836b11e05ffabc942c19a34ccfacb6993f4206a2d41214f8ffb10` |
| Sörnäinen–Kalasatama, rakennusosat | 14.12.2026 · `sornainen-parts-v1.osm.json.gz` | `3218479902ff7a09e2fefe92ee0142dd539ea1dfe9995165b7dabd371d540293` |

Ensimmäinen ote kattaa noin 249 × 200 metriä. Pelin **Skenaariot → Teoria ja työkalut → Helsinki · Kallion katukartta** näyttää kahdeksan kadun geometrian, yksisuuntaisten osuuksien suunnat ja rakennusten pohjat. Pohjoinen on ylhäällä. Katujen piirtoleveydet ovat kaavakuvan viivoja. Kartasta voi avata Itäisen Papinkadun ajoharjoituksen.

`kallio-shared-paths-v1.osm.json` sisältää saman otteen yhdistetyn pyörätien ja jalkakäytävän kaksi tieosaa, 24303954 (versio 11) ja 24304060 (versio 8). Niiden yhteinen haarautumiskohta on solmu 263336372. Ensimmäinen haara liittyy Itäiseen Papinkatuun solmussa 423745761, toinen jatkuu Agricolankadun suojatien 1525997449 yli. Lähteen mukaan väylä on asfaltoitu ja yhteinen pyöräilijöille ja jalankulkijoille. Tuonti tuottaa metriset keskiviivat tiedostoon `kallio-shared-paths-v1.json`. Piirto rajaa keskiviivat otteen reunaan. Ajonäkymän kolmen metrin leveys on arvio.

Sama tuontikomento tuottaa myös ajoharjoituksen tiedoston `kallio-church-approach-v1.json`. Sen reitti seuraa viittä Itäisen Papinkadun tieosaa. Tiedosto `kallio-buildings-v1.osm.json` sisältää saman päivätyn API-vastauksen rakennus- ja kerroskorkeudet sekä kirkon neljän rakennusosan lähdetiedot. Kirkon tornin ylin osa ulottuu OSM-tiedon mukaan 70 metriin. Kerrosluvun muunnos metreiksi, puuttuvat korkeudet, ikkunat, tien seitsemän metrin leveys, reunakivet ja vihreä pysähdysruutu ovat ajoharjoituksen mallinnusratkaisuja. Tallenteen skenaariotunnus sitoo ajon tähän karttaversioon.

[OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9477,60.1834,24.9522,60.1852) palautti vastauksen, jonka SHA-256 oli `d8c8543f6aa5b6a1fec65bb79b1ab764ef64829f0a32ceddd10743ac89a258b1`. Pakattu lähde säilyttää käytetyt OSM-tunnisteet, versiot, solmut, rakennusrelaation jäsenet ja kartan tarvitsemat tagit. Rajan ylittävät viivat ja renkaat säilyvät kokonaisina. Näkymä rajaa ne karttaikkunaan.

Suorita arkiston juuressa `node scripts/import-helsinki.mjs`. Komento muodostaa pakatusta lähteestä tiedoston `data/osm/kallio-v1.json` ilman verkkoyhteyttä. X kasvaa itään ja Z etelään metreinä otteen keskipisteestä. Tiet säilyttävät yhteisten solmujen tunnisteet. Rakennusten ulko- ja sisärenkaat tallennetaan erikseen. Johdetun tiedoston SHA-256 on `681c4f390ea3e43db401f51ab9ca7cfa1529d0877ae3a90bcdb738ed3509eba8`.

Reittisuunnittelu rajaa tiegeometrian karttaikkunaan ja yhdistää tiet niiden yhteisissä OSM-solmuissa. Lyhin ajoreitti noudattaa yksisuuntaisia osuuksia ja otteen kääntymiskieltoa. Samasta päivätyn tarkistussumman API-vastauksesta talletettu `kallio-turns-v1.osm.json` sisältää relaation 1155924 (versio 2). Se kieltää vasemmalle kääntymisen Neljänneltä linjalta Itäiselle Papinkadulle lännestä saavuttaessa. Reitinhaku ei ehdota U-käännöksiä. Syötä alkuperäisen API-vastauksen tiedostopolku tuontikomennon argumenttina, jos haluat muodostaa lähdeotteet uudelleen.

Sama tuonti muodostaa tiedoston `kallio-drive-network-v1.json` valitun reitin ajoa varten. Se sisältää katujen solmut ja tieosat sekä lähialueen rakennukset, joita kirkon ajoharjoitus ei vielä sisällä. Pelin seitsemän metrin ajoradat, risteysten seitsemän metrin säteiset kääntymisalueet, ajolinjan merkit ja yhdeksän metrin pysähdysruutu ovat harjoitusgeometriaa. Tieosien keskiviivat ja rakennusten pohjat perustuvat päivättyyn OSM-otteeseen.

Reittiajo varaa suojatielle seitsemän kertaa kolmen metrin alueen kävelysuunnan mukaan ja jättää ajosuunnassa viisi metriä tilaa ennen sitä. Harjoituksen ruutu jää myös vähintään viiden metrin päähän mallinnetun risteysalueen reunasta. Laskenta käyttää kaikkia otteen suojateitä, myös niitä, joiden maalauksesta puuttuu tieto. Ruudut ja siniset maalimerkit ovat pelin harjoituskohteita. [Tieliikennelain 37 §](https://www.finlex.fi/fi/lainsaadanto/2018/729)

`kallio-crossings-v1.osm.json` sisältää saman otteen 15 suojatiesolmua, jotka sijaitsevat kartan rajojen sisällä ajettavalla kadulla. Kahdeksalla on maalausta osoittava tagi. Seitsemältä puuttuu tieto maalauksesta. Kahdessa merkityssä kohdassa liittyvä jalankulkuväylä on merkitty rakenteilla olevaksi. Tuonti tuottaa näistä kartan käyttämän tiedoston `kallio-crossings-v1.json`. Kirkkoajossa suojatien paikka perustuu solmuun 315726910 ja suunta jalankulkuväylän 37101063 viereisiin solmuihin. Raitojen lukumäärä ja mitat ovat mallinnettuja.

`kallio-crossing-signs-v1.osm.json` sisältää 22 suojatiemerkkiä (vanha tunnus FI:511, nykyinen E1) ja niiden lähistön suojatiesolmujen sijainnit. Katukartta näyttää jokaisen merkin sijainnin. Tuonti vertaa myös ajoverkon ulkopuolisia suojateitä. Ajonäkymään valitaan merkki, kun lähin suojatie on ajettavalla kadulla enintään 12 metrin päässä ja seuraava suojatie vähintään kaksi metriä kauempana. Merkin sivuttaisetäisyyden tulee olla vähintään kolme metriä ja etäisyyden suojatien kävelylinjasta enintään 4,5 metriä. Näin syntyvässä tiedostossa `kallio-crossing-signs-v1.json` on 16 mallinnettua suuntaa ja kuusi pelkkää karttasijaintia. Lähde ei sisällä suuntatietoa. Ajonäkymän suunta perustuu tien puoleen ja suojatien kävelysuuntaan. [E1 Suojatie ja aiempi numero 511](https://liikennemerkkeja.fi/tulosta/e1-suojatie)

## Alueet ja Kampin ote

`areas.json` luettelee tuotavat alueet (backlog B-82). Ensimmäisenä laajempana alueena on Kamppi–Mannerheimintie: raitiovaunut, liikennevalot, bussikaistat, yksisuuntaiset kadut ja kaistaopasteet. Länsisatama–Jätkäsaari on tuotu toisena ja Kallio–Hakaniemi kolmantena (katso alla). Kehä I on merkitty myöhemmäksi.

Kampin ote kattaa noin 885 × 723 metriä (rajaus 24.929–24.945 E, 60.1660–60.1725 N). [OSM API:n aluerajauksen](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9290,60.1660,24.9450,60.1725) vastauksen SHA-256 oli `2d70f8e0c1f5f2668e8bb0fc821875c9a47f84c2c9ac6feaacb66a392a5fed74`. Pakattu lähde `kamppi-v1.osm.json.gz` säilyttää ajettavat kadut, raitiotiet, rakennukset, kääntymisrajoitukset, liikennevalo-, suojatie- ja väistämissolmut sekä pysäkit. Muokkaajatiedot ja muut tagit jätetään pois.

Suorita `node scripts/import-helsinki.mjs --area kamppi`. Komento muodostaa pakatusta lähteestä ilman verkkoyhteyttä tiedostot:

- `kamppi-v1.json`: kaistatason tieverkko. Jokaisella tieosalla on ajosuunnittain kaistamäärä, kaistaopasteet (`turn:lanes`), raitiovaunun kaistat (`tram:lanes`) ja bussikaistojen määrä. "Forward" seuraa OSM-tieosan solmujärjestystä. Lisäksi tiedostossa ovat raitiotiet, liikennevalot, suojatiet, väistämis- ja pysäkkimerkit, pysäkit, kääntymisrajoitukset ja rakennusten pohjat korkeuksineen. Koordinaatit ovat metrejä otteen keskipisteestä, X itään ja Z etelään.
- `kamppi-v1-report.json`: tarkistusraportti. Se luettelee ristiriitaiset kaistatagit, tieosat joiden kaistamäärä on arvioitu (kaksisuuntainen, yksi kaista kumpaankin suuntaan), puuttuvat nopeusrajoitukset, otteen sisälle jäävät umpipäät ja ohitetut rakennukset. Raportin kohdat ovat ehdokkaita käsin tehtäville täydennyksille.
- `kamppi-v1-overrides.json`: käsin tehdyt täydennykset. Tiedosto korjaa yksittäisten tieosien tageja ennen kuin tieverkko muodostetaan. Jokaisella korjauksella on perustelu ja lähde, ja arvo `null` poistaa tagin. Raportin kohta `overridden` luettelee korjatut tieosat. Tiedosto on tyhjä, kunnes korjaus on tarkistettu kadulta.
- Jos tieosalta puuttuu nopeusrajoitus, se saa saman kadun viereisen osan rajoituksen, kun kaikki viereiset osat ovat samaa mieltä. Tällaisella tieosalla on merkintä `limitInherited`, ja raportti luettelee sen kohdassa `inheritedLimit`. Nimettömät tiet ja ristiriitaiset naapurit jäävät kohtaan `missingLimit`.
- `kamppi-station-v1.json` sisältää Asema-aukion ajoharjoituksen tieosat 29690379, 4247504 ja 33971193 sekä niiden lähellä olevat rakennukset ja raitiotiet. Katujen keskilinjat, valosolmut ja suojatiepaikat tulevat otteesta. Harjoituksen omia valintoja ovat kaistaleveys, haarautumiskohdan siirtymä, pysäytysviivojen ja valopylväiden sijoittelu, valo-ohjelma sekä katukalusteet ja julkisivujen yksityiskohdat. Jos korkeus ja kerrosluku puuttuvat, mallissa käytetään viittä kerrosta.

Uuden API-vastauksen voi tuoda antamalla sen tiedostopolun komennon perään. Tiivisteen on vastattava `areas.json`-tiedostoa, muuten tuonti vaatii uuden karttaversion. Pelin **Skenaariot → Teoria ja työkalut → Helsinki · Kampin ja Mannerheimintien katukartta** näyttää otteen kadut kaistamäärän mukaisella leveydellä, raitiotiet, liikennevalot ja pysäkit.

Kampin reitinhakua varten tuonti säilyttää myös `junction=roundabout`-tiedon ja 23 tieosan `destination`- tai `delivery`-rajoituksen. Reittiharjoitus käyttää risteyksiä ja kartan reunakohtia, joten se jättää nämä osuudet läpiajoverkon ulkopuolelle. Versiossa 1 kaikki tuodut kääntymisrajoitukset kohdistuvat yksittäiseen solmuun. Haku erottaa pakollisen ja kielletyn poistumissuunnan sekä henkilöautoja koskevan poikkeuksen. Tieosalta ei voi palata välittömästi samaa tietä takaisin.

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

## Länsisatama–Jätkäsaari, Ruoholahti ja Länsiväylä

Toinen laajempi alue (backlog B-82) kattaa Länsisataman, Jätkäsaaren, Ruoholahden ja Länsiväylän Lauttasaaren sillalle asti: noin 1 881 × 2 057 metriä (rajaus 24.895–24.929 E, 60.1490–60.1675 N). Alue on yksi [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.8950,60.1490,24.9290,60.1675), koska vastauksessa on alle 50 000 solmua (43 849). Vastaus haettiin 13.12.2026, ja sen SHA-256 oli `af9f7a1f8f7fcfc14553497a92c4016203e0145cdfbbf76eed9c67eb997b6e1e`. Tieverkko, maisema ja yksityiskohdat ovat saman vastauksen kolme erillistä otetta, joten niillä on sama origo.

Suorita `node scripts/import-helsinki.mjs --area lansisatama`, `--area lansisatama --landscape` ja `--area lansisatama --details`. Aluetuonti säilyttää nyt myös moottoritiet, valtatiet ja rampit (`motorway`, `trunk` ja `*_link`). Moottoritie ja sen ramppi ovat yksisuuntaisia, ellei tagi muuta kerro. Kampin ote ei muutu, koska siinä ei ole näitä tieluokkia.

Otteessa on 641 tieosaa (niistä Länsiväylän moottoritie, rampit, Lauttasaaren silta ja Crusellinsilta), 251 raitiotieosaa, 70 liikennevaloa, 60 pysäkkiä, 12 kääntymisrajoitusta ja 575 rakennusta, sekä 2 756 puuta ja 2 850 polkua. Raportin `lansisatama-v1-report.json` mukaan 202 tieosan kaistamäärä on arvioitu, ja 28 tieosalta puuttuu nopeusrajoitus (enimmäkseen nimettömiä satama- ja huoltoteitä). Täydennystiedosto `lansisatama-v1-overrides.json` antaa Lapinrinteen seitsemälle pihakatuosuudelle 20 km/h:n rajoituksen [tieliikennelain 43 §:n](https://www.finlex.fi/fi/lainsaadanto/2018/729) mukaan.

**Meri.** OSM ei merkitse merta alueena vaan rantaviivana (`natural=coastline`), jonka vasemmalla puolella on maa. Tuonti yhdistää rantaviivan tieosat ketjuiksi, rajaa ne otteen reunaan ja sulkee meren otteen reunaa pitkin myötäpäivään seuraavaan rantaviivan alkuun. Meri pilkotaan näkymän 250 metrin ruutuihin, jotta jokainen ruutu piirtää oman osansa. Rantaviivan sisään jäävät suljetut renkaat ovat saaria. Raportti luettelee rantaviivan otteen sisällä alkavat tai päättyvät kohdat. Laiturin 1,6 metrin graniittireuna 0,5 metrin korkeudella ja siltojen metrin kaiteet ovat mallinnusratkaisuja.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsinki · Länsisatama, Jätkäsaari ja Länsiväylä 3D** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.

## Rakennusosat (Kamppi ja Länsisatama)

Tornit, porrastetut korttelit, ylöspäin kapenevat kerrokset ja kellotornit on merkitty OSM:ään rakennusosina (`building:part`), joilla on oma korkeus, alaraja ja katto (backlog B-68). Ne tulevat kolmannesta erillisestä otteesta, joten tieverkon versiot eivät muutu. Kampin osat on haettu 13.12.2026 samalla rajauksella kuin tieverkko; [OSM API:n vastauksen](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9290,60.1660,24.9450,60.1725) SHA-256 oli `9e26b45af918d8c9890530f27f196c81aaff36cb28a55107948eb1bb502aa749`. Länsisataman osat tulevat samasta vastauksesta kuin sen muut otteet.

Suorita `node scripts/import-helsinki.mjs --area kamppi --parts` tai `--area lansisatama --parts`. Pakattu lähde säilyttää osien ääriviivat, korkeuden (`height`, `building:levels`), alarajan (`min_height`, `building:min_level`), värin (`building:colour`) ja kattotiedot. Maan alla ja sisätiloissa olevat osat jätetään pois. Komento muodostaa tiedostot `<alue>-parts-v1.json` (osat metreinä tieverkon origossa) ja `<alue>-parts-v1-report.json`.

Osa kuuluu sen tieverkon rakennukseen, jonka ääriviivan sisällä osan keskipiste on. Näkymä jättää rakennuksen pois vain, jos sen osat peittävät vähintään 90 prosenttia pohjasta (yhden metrin näytepisteet). Muuten osat nousevat rakennuksesta, kuten torni korttelin päältä. Kampin otteessa on 321 osaa (87 korotettua), joista 33 rakennusta korvautuu kokonaan ja 18 saa osia päälleen. Länsisatamassa on 185 osaa, 14 korvattua ja 40 osittain peitettyä rakennusta. Kerroskorkeus 3,2 metriä, maanpinnalta alkavan osan 1,2 metrin lisäkorkeus ja `building:colour`-värin pehmennys kiven harmaaseen ovat mallinnusratkaisuja.


## Offline-käyttö

Offline-paketti sisältää Kampin tieverkon (`kamppi-v1`), koska katukartta ja ajot tarvitsevat sitä. Helsingin 3D-karttojen kerrokset (Kampin maisema, yksityiskohdat ja rakennusosat sekä kaikki Länsisataman ja Kallion–Hakaniemen otteet, noin 3,1 Mt) ovat valinnainen lisä (backlog B-83). Asetusten offline-kohta tarjoaa ne koon kanssa, kun peli on ladattu. Ilman niitä Kampin ajo toimii ilman ympäröivää kaupunkia, ja 3D-näkymä kertoo, mitä se tarvitsee.

## Kallio–Hakaniemi

Kolmas laajempi alue (backlog B-82) kattaa Kallion ja Hakaniemen Siltasaaren rannasta Sturenkadulle: noin 1 327 × 1 279 metriä (rajaus 24.940–24.964 E, 60.1765–60.1880 N). Alue on yksi [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9400,60.1765,24.9640,60.1880) (34 270 solmua). Vastaus haettiin 13.12.2026, ja sen SHA-256 oli `a8da367c374626e1a1496638c9747790a2904a16bef4a7f7e432c3143e1837bf`. Tieverkko, maisema, yksityiskohdat ja rakennusosat ovat saman vastauksen neljä otetta. Kallion kirkon pieni ote (`kallio-v1`) ja sen ajot eivät muutu.

Suorita `node scripts/import-helsinki.mjs --area kallio-hakaniemi` sekä samat valitsimet `--landscape`, `--details` ja `--parts`. Otteessa on 757 tieosaa, 123 raitiotieosaa, 56 liikennevaloa, 73 pysäkkiä, 24 kääntymisrajoitusta, 699 rakennusta ja 96 rakennusosaa sekä 1 317 puuta ja 2 109 polkua. Raportissa on 12 kaistaristiriitaa: Helsinginkadun, Viidennen linjan ja Hämeentien yksisuuntaisilla osilla `turn:lanes` luettelee kaksi tai kolme kaistaa, vaikka `lanes=1` tai kaistamäärä puuttuu. Niitä ei ole korjattu, koska oikeaa kaistamäärää ei ole tarkistettu kadulta. Täydennystiedosto antaa yhdelle nimettömälle pihakadulle 20 km/h:n rajoituksen tieliikennelain 43 §:n mukaan, joten jokaisella tieosalla on rajoitus.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsinki · Kallio ja Hakaniemi 3D** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.

## Kehä I Tuusulanväylältä Lahdenväylälle

Neljäs alue (backlog B-82) on Kehä I liittymineen Tuusulanväylältä Lahdenväylälle sekä Maunulan, Pakilan, Malmin ja Pukinmäen kadut: noin 6 071 × 1 446 metriä (rajaus 24.935–25.045 E, 60.236–60.249 N). Yksi API-kutsu ylittäisi 50 000 solmun rajan, joten alue haettiin 13.12.2026 neljänä vierekkäisenä kaistaleena. Kunkin vastauksen SHA-256 on `data/osm/areas.json`-tiedoston `tiles`-luettelossa samassa järjestyksessä:

| Kaistale (bbox) | SHA-256 |
| --- | --- |
| 24.935,60.236,24.9625,60.249 | `514252d297e9b8d0e2562586e2f39098df3bdeb3021427ddf619d769279eb799` |
| 24.9625,60.236,24.99,60.249 | `7b2b9b1d3471fbf5a914a036a534fd222e2444422d71abf73d3beadc08a29683` |
| 24.99,60.236,25.0175,60.249 | `2b47ac19d01d4f460010e3ea34d2c5c88106f955d7279ad2a39d4c3bbdae81d6` |
| 25.0175,60.236,25.045,60.249 | `48c3aa5001cadd188e9ea4196ed442d9907bbd046154566af81a50e28e229ab4` |

Tuo alue antamalla vastaukset hakemistona: `node scripts/import-helsinki.mjs --area keha-i <hakemisto>`. Hakemiston `*.json`-tiedostot luetaan nimen mukaan järjestettyinä, kunkin tiiviste tarkistetaan, ja rajoilla toistuvat solmut ja tiet yhdistetään tunnisteen mukaan (uusin versio jää). Valitsimet `--landscape`, `--details` ja `--parts` käyttävät samoja kaistaleita.

Otteessa on 895 tieosaa, 41 liikennevaloa, 99 pysäkkiä, 48 kääntymisrajoitusta, 3 801 rakennusta ja 60 rakennusosaa sekä 1 232 puuta. Kehä I on 73 tieosaa, kaikki 80 km/h ja 2–4 kaistaa ajosuuntaan. Kaistaristiriitoja ei ole. 23 tieosalta puuttuu nopeusrajoitus (enimmäkseen asuinkatuja, joilla taajaman yleisrajoitus pätee), ja ne on lueteltu raportissa. Täydennystiedosto antaa yhdelle pihakadulle 20 km/h:n rajoituksen. Esikaupungin rakennuksista monelta puuttuu korkeus, joten alueella on `levelsByType`: merkitsemätön vaja, autotalli tai katos saa yhden kerroksen ja pientalo kaksi (1 042 rakennusta). Muut alueet käyttävät yhä kuuden kerroksen oletusta. Eritasoliittymien sillat näkyvät 3D-näkymässä tasossa, kunnes B-78 tuo korkeustasot.

## Keskusta: Kluuvi, Kaartinkaupunki, Kauppatori ja Eteläsatama

Viides laajempi alue (backlog B-97) täyttää Kampin ja Hakaniemen välin: Rautatientori, Aleksanterinkatu, Esplanadin yksisuuntainen katupari, Erottaja, Kauppatori sekä Olympia- ja Makasiiniterminaalit. Rajaus 24.945–24.958 E, 60.1550–60.1765 N (noin 720 × 2 390 metriä) alkaa Kampin itäreunasta ja päättyy Kallio–Hakaniemen etelärajaan. Mannerheimintien lyhyt osuus Kiasman ja Töölönlahden kohdalla jää yhä alueiden ulkopuolelle. Alue on yksi [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9450,60.1550,24.9580,60.1765) (41 885 solmua). Vastaus haettiin 14.12.2026, ja sen SHA-256 oli `04e6548995e68cd8eb37e63e7520ab4ed3b2335a1089cf3dfea4e8a116fb44ba`. Tieverkko, maisema, yksityiskohdat ja rakennusosat ovat saman vastauksen neljä otetta.

Suorita `node scripts/import-helsinki.mjs --area keskusta` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 799 tieosaa, 221 raitiotieosaa, 64 liikennevaloa ja 757 rakennusta sekä 1 157 puuta, 2 571 polkua, 297 penkkiä ja 265 rakennusosaa. Raportin mukaan 284 tieosan kaistamäärä on arvioitu ja 16 tieosalta puuttuu nopeusrajoitus (muun muassa Fabianinkadun osuudet, Olympiaranta ja nimettömät satamatiet). Pihakatuja ilman rajoitusta ei ole, joten täydennystiedostoa ei tarvita. Kaksi rakennusrelaatiota ohitetaan, koska niiden jäseniä on otteen ulkopuolella.

**Pienet rakennukset.** Kauppatorin kioskit, puistojen käymälät ja paviljongit, katokset ja Allas Poolin rakennukset ovat OSM:ssä usein ilman kerros- tai korkeustietoa, jolloin keskustan oletus (kuusi kerrosta) tekisi niistä torneja. Keskustalle on siksi valittu `levelsByType` (kuten Kehä I:llä: vajat, katokset, kioskit, käymälät ja kasvihuoneet yksi kerros) ja uusi `smallLevels: 60`: merkitsemätön rakennus, jonka pohja on alle 60 m², on yksikerroksinen. Raportin kohdat `levelsByType` (74) ja `smallLevels` (49) kertovat, kuinka moneen rakennukseen sääntöjä käytettiin. Raja on mallinnusratkaisu.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsinki · Keskusta, Kauppatori ja Eteläsatama 3D** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.

## Katajanokka ja Katajanokan terminaali

Kuudes alue (backlog B-98) jatkaa keskustaa itään: Katajanokan saari, Katajanokan terminaalin laiturit ja jonokaistat, Pohjoisranta, Kanavakatu ja sillat Kruununhakaan. Rajaus 24.958–24.982 E, 60.1620–60.1720 N (noin 1 330 × 1 110 metriä) alkaa keskustan itäreunasta. [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9580,60.1620,24.9820,60.1720) palautti 13 784 solmua 14.12.2026. Vastauksen SHA-256 oli `042d4ce0bf16530f823c1277962f4260a00184e3191fa254c44211da099bcc09`. Neljä otetta tulevat samasta vastauksesta, ja alue käyttää keskustan tapaan sääntöjä `levelsByType` ja `smallLevels: 60`.

Suorita `node scripts/import-helsinki.mjs --area katajanokka` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 277 tieosaa, 82 raitiotieosaa, 31 liikennevaloa ja 216 rakennusta sekä 357 puuta, 1 028 polkua, 81 penkkiä ja 72 rakennusosaa. Raportin mukaan 66 tieosan kaistamäärä on arvioitu ja 12 tieosalta puuttuu nopeusrajoitus (Mastokatu, Halkolaituri, Laivastokuja ja Linnankuja). Pihakatuja ilman rajoitusta ei ole. Maisemaraportti mainitsee rantaviivan, joka alkaa ja päättyy otteen sisällä; meri on silti piirtynyt oikein saaren ympärille.

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsinki · Katajanokka ja sen satama 3D** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.

## Sörnäinen–Kalasatama ja Itäväylän alku

Seitsemäs alue (backlog B-99) jatkaa Kallio–Hakaniemeä itään: Hämeentie, Sörnäisten rantatie, Hermannin rantatie, Kalasataman uusi katuverkko ja Itäväylä Kulosaaren sillalle. Se antaa Länsiväylän vastinparin: moottoritiemäinen väylä alkaa kaupungin kaduilta (50 km/h vaihtuu 70 km/h:iin). Rajaus 24.964–24.995 E, 60.1770–60.1920 N (noin 1 720 × 1 670 metriä) alkaa Kallio–Hakaniemen itäreunasta. [OSM API:n aluerajaus](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9640,60.1770,24.9950,60.1920) palautti 38 242 solmua 14.12.2026. Vastauksen SHA-256 oli `8bf455d28339e121f9eca5bf29b4fdff3684001132f7ad99b9d0b5d91c194382`. Neljä otetta tulevat samasta vastauksesta, ja alue käyttää sääntöjä `levelsByType` ja `smallLevels: 60`.

Suorita `node scripts/import-helsinki.mjs --area sornainen` sekä samat komennot valitsimilla `--landscape`, `--details` ja `--parts`.

Otteessa on 470 tieosaa, 58 raitiotieosaa, 42 liikennevaloa ja 464 rakennusta sekä 1 230 puuta, 1 727 polkua, 301 penkkiä ja 168 rakennusosaa. Raportin mukaan 114 tieosan kaistamäärä on arvioitu, 24 tieosalta puuttuu nopeusrajoitus (enimmäkseen Kalasataman uusia katuja, kuten Tihtaalinkatu, Nihdinranta ja Hanasaarenkatu), kahdella tieosalla on ristiriitainen kaistatagi ja yksi kääntymisrajoitus (relaatio 1019846) ei ole tuettua muotoa. Pihakatuja ilman rajoitusta ei ole. Maisemaraportti mainitsee kaksi rantaviivaa, jotka alkavat ja päättyvät otteen sisällä. Siltojen ja eritasoliittymien korkeuserot eivät näy (B-78).

**Näkymä.** Pelin **Skenaariot → Teoria ja työkalut → Helsinki · Sörnäinen, Kalasatama ja Itäväylä 3D** näyttää alueen kolmiulotteisena. Ajoharjoituksia alueella ei vielä ole.
