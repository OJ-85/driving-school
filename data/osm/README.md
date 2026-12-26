# OpenStreetMap-aineisto (Helsinki)

Tämä hakemisto sisältää Helsingin alueiden tieverkon ja rakennusten lähdeaineiston sekä niistä johdetun aineiston, jota peli käyttää.

**Lähde.** © OpenStreetMap contributors. Aineisto on saatavilla [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/) -lisenssillä. Lisätietoja: <https://www.openstreetmap.org/copyright>.

**Johdettu aineisto.** Tuontiskriptin tuottamat tiedostot (tieverkko, kaistat, rakennusten pohjat ja käsin tehdyt täydennykset) ovat johdettu tietokanta. Ne julkaistaan samalla ODbL 1.0 -lisenssillä tässä hakemistossa, ja niitä saa käyttää ja jakaa lisenssin ehdoin. Pelin muu lähdekoodi ja sisältö eivät kuulu ODbL:n piiriin.

**Näkyvä maininta.** Peli näyttää tekstin "© OpenStreetMap contributors" ja linkin osoitteeseen <https://www.openstreetmap.org/copyright> aloitusnäkymän tekijätiedoissa ja jokaisessa Helsingin ajossa.

**Tavaramerkit.** Raitiovaunut ja bussit käyttävät yleisiä värejä. HSL:n värityksiä ja logoja ei käytetä.

`kallio-tram-tracks-v1.osm.json` sisältää saman otteen viiden raitiotieosuuden solmut, versiot ja 1 000 millimetrin raideleveyden. Tuonti tuottaa metriset keskiviivat tiedostoon `kallio-tram-tracks-v1.json`. Piirto rajaa radan karttaikkunaan ja asettaa kiskot raideleveyden päähän toisistaan. Harjoitusruudun paikka jättää keskiviivan molemmille puolille tilaa pelin 2,3 metriä leveän raitiovaunun rungolle ja lisäksi puolen metrin mallinnusvaran. [Tieliikennelain 37 §](https://www.finlex.fi/fi/lainsaadanto/2018/729?language=fin)

`kallio-bus-stops-v1.osm.json` sisältää Agricolankadun pysäkin H2340 odotuspaikan (solmu 12651679830, versio 4) ja jalkakäytävän (tieosa 30240570, versio 11). Otteessa odotuspaikka sijaitsee Kaarlenkadun tieosan 75731410 länsipuolella. Pysäkillä ei lähteen mukaan ole katosta eikä penkkiä. Tuonti tuottaa metriset koordinaatit tiedostoon `kallio-bus-stops-v1.json`. E6-merkin sijainti perustuu odotuspaikan solmuun. Merkin suunta ja jalkakäytävän kahden metrin leveys ovat arvioita. Aineistosta puuttuvat pysäkkikorokkeen ja pysäkkiä rajaavien tiemerkintöjen mitat. Harjoitus varaa pysäkin puoleiselta kaistalta 12 metriä kumpaankin suuntaan merkin kohdalta. [Tieliikennelain liite 3.5, E6](https://www.finlex.fi/fi/lainsaadanto/2018/729?language=fin)

Jokaisen alueen otteiden päivämäärät, API-vastausten tiivisteet (`responseSha256`) ja pakattujen lähteiden tiivisteet (`sourceSha256`) ovat tiedostossa `areas/<alue>.json`. Kun lähdeaineisto päivitetään uudempaan otteeseen, kirjaa ne sinne ja nosta kartta-aineiston versiota, jotta vanhat uusinnat toistuvat samoin (backlog B-67, B-81).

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

Jokaisella alueella on oma asetustiedosto `areas/<alue>.json` ja suurimmalla osalla oma kuvaus `areas/<alue>.md` (backlog B-82, B-100). Ensimmäinen laajempi alue on Kamppi–Mannerheimintie: raitiovaunut, liikennevalot, bussikaistat, yksisuuntaiset kadut ja kaistaopasteet.

Kampin ote kattaa noin 885 × 723 metriä (rajaus 24.929–24.945 E, 60.1660–60.1725 N). [OSM API:n aluerajauksen](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9290,60.1660,24.9450,60.1725) vastauksen SHA-256 oli `2d70f8e0c1f5f2668e8bb0fc821875c9a47f84c2c9ac6feaacb66a392a5fed74`. Pakattu lähde `kamppi-v1.osm.json.gz` säilyttää ajettavat kadut, raitiotiet, rakennukset, kääntymisrajoitukset, liikennevalo-, suojatie- ja väistämissolmut sekä pysäkit. Muokkaajatiedot ja muut tagit jätetään pois.

Suorita `node scripts/import-helsinki.mjs --area kamppi`. Komento muodostaa pakatusta lähteestä ilman verkkoyhteyttä tiedostot:

- `kamppi-v1.json`: kaistatason tieverkko. Jokaisella tieosalla on ajosuunnittain kaistamäärä, kaistaopasteet (`turn:lanes`), raitiovaunun kaistat (`tram:lanes`) ja bussikaistojen määrä. "Forward" seuraa OSM-tieosan solmujärjestystä. Lisäksi tiedostossa ovat raitiotiet, liikennevalot, suojatiet, väistämis- ja pysäkkimerkit, pysäkit, kääntymisrajoitukset ja rakennusten pohjat korkeuksineen. Koordinaatit ovat metrejä otteen keskipisteestä, X itään ja Z etelään.
- `kamppi-v1-report.json`: tarkistusraportti. Se luettelee ristiriitaiset kaistatagit, tieosat joiden kaistamäärä on arvioitu (kaksisuuntainen, yksi kaista kumpaankin suuntaan), puuttuvat nopeusrajoitukset, otteen sisälle jäävät umpipäät ja ohitetut rakennukset. Raportin kohdat ovat ehdokkaita käsin tehtäville täydennyksille.
- `kamppi-v1-overrides.json`: käsin tehdyt täydennykset. Tiedosto korjaa yksittäisten tieosien tageja ennen kuin tieverkko muodostetaan. Jokaisella korjauksella on perustelu ja lähde, ja arvo `null` poistaa tagin. Raportin kohta `overridden` luettelee korjatut tieosat. Tiedosto on tyhjä, kunnes korjaus on tarkistettu kadulta.
- Jos tieosalta puuttuu nopeusrajoitus, se saa saman kadun viereisen osan rajoituksen, kun kaikki viereiset osat ovat samaa mieltä. Tällaisella tieosalla on merkintä `limitInherited`, ja raportti luettelee sen kohdassa `inheritedLimit`. Nimettömät tiet ja ristiriitaiset naapurit jäävät kohtaan `missingLimit`.
- `kamppi-station-v1.json` sisältää Asema-aukion ajoharjoituksen tieosat 29690379, 4247504 ja 33971193 sekä niiden lähellä olevat rakennukset ja raitiotiet. Katujen keskilinjat, valosolmut ja suojatiepaikat tulevat otteesta. Harjoituksen omia valintoja ovat kaistaleveys, haarautumiskohdan siirtymä, pysäytysviivojen ja valopylväiden sijoittelu, valo-ohjelma sekä katukalusteet ja julkisivujen yksityiskohdat. Jos korkeus ja kerrosluku puuttuvat, mallissa käytetään viittä kerrosta.

Uuden API-vastauksen voi tuoda antamalla sen tiedostopolun komennon perään. Tiivisteen on vastattava tiedostoa `areas/<alue>.json`, muuten tuonti vaatii uuden karttaversion. Pelin **Skenaariot → Teoria ja työkalut → Helsinki · Kampin ja Mannerheimintien katukartta** näyttää otteen kadut kaistamäärän mukaisella leveydellä, raitiotiet, liikennevalot ja pysäkit.

Kampin reitinhakua varten tuonti säilyttää myös `junction=roundabout`-tiedon ja 23 tieosan `destination`- tai `delivery`-rajoituksen. Reittiharjoitus käyttää risteyksiä ja kartan reunakohtia, joten se jättää nämä osuudet läpiajoverkon ulkopuolelle. Versiossa 1 kaikki tuodut kääntymisrajoitukset kohdistuvat yksittäiseen solmuun. Haku erottaa pakollisen ja kielletyn poistumissuunnan sekä henkilöautoja koskevan poikkeuksen. Tieosalta ei voi palata välittömästi samaa tietä takaisin.

## Rakennusosat (Kamppi ja Länsisatama)

Tornit, porrastetut korttelit, ylöspäin kapenevat kerrokset ja kellotornit on merkitty OSM:ään rakennusosina (`building:part`), joilla on oma korkeus, alaraja ja katto (backlog B-68). Ne tulevat kolmannesta erillisestä otteesta, joten tieverkon versiot eivät muutu. Kampin osat on haettu 13.12.2026 samalla rajauksella kuin tieverkko; [OSM API:n vastauksen](https://api.openstreetmap.org/api/0.6/map.json?bbox=24.9290,60.1660,24.9450,60.1725) SHA-256 oli `9e26b45af918d8c9890530f27f196c81aaff36cb28a55107948eb1bb502aa749`. Länsisataman osat tulevat samasta vastauksesta kuin sen muut otteet.

Suorita `node scripts/import-helsinki.mjs --area kamppi --parts` tai `--area lansisatama --parts`. Pakattu lähde säilyttää osien ääriviivat, korkeuden (`height`, `building:levels`), alarajan (`min_height`, `building:min_level`), värin (`building:colour`) ja kattotiedot. Maan alla ja sisätiloissa olevat osat jätetään pois. Komento muodostaa tiedostot `<alue>-parts-v1.json` (osat metreinä tieverkon origossa) ja `<alue>-parts-v1-report.json`.

Osa kuuluu sen tieverkon rakennukseen, jonka ääriviivan sisällä osan keskipiste on. Näkymä jättää rakennuksen pois vain, jos sen osat peittävät vähintään 90 prosenttia pohjasta (yhden metrin näytepisteet). Muuten osat nousevat rakennuksesta, kuten torni korttelin päältä. Kampin otteessa on 321 osaa (87 korotettua), joista 33 rakennusta korvautuu kokonaan ja 18 saa osia päälleen. Länsisatamassa on 185 osaa, 14 korvattua ja 40 osittain peitettyä rakennusta. Kerroskorkeus 3,2 metriä, maanpinnalta alkavan osan 1,2 metrin lisäkorkeus ja `building:colour`-värin pehmennys kiven harmaaseen ovat mallinnusratkaisuja.


## Ajoreitit tuoduilla alueilla

Tiedosto `data/osm/drives/routes.json` luettelee ajoharjoitusten reitit: alueen, risteyssolmut ajojärjestyksessä, lähtö- ja maalikohdan etäisyyden reitin päistä sekä suojateille lähtevien jalankulkijoiden määrän. Suorita `node --import tsx scripts/build-city-drives.ts`. Komento muodostaa jokaisesta reitistä tiedoston `data/osm/drives/<reitti>.json`, jossa ovat ajolinja, kaistat, nopeusrajoitukset, valot, suojatiet ja ajoradan rajat. Reitillä on oma kopio geometriasta, joten uusi kartan tuonti ei muuta tallennettuja ajoja. Älä muuta julkaistua reittiä, vaan lisää uusi.

1. Tarkista ensin, että alueen raportin `laneIssues` on tyhjä. Korjaa ristiriidat alueen `-overrides.json`-tiedostossa. Kohta `ways` korjaa teitä ja `relations` kääntymisrajoituksia. Kirjaa jokaiselle syy ja lähde.
2. Tarkista reitin bussikaistojen puoli OSM-tageista. Muodostin olettaa, että bussikaista on oikealla. Vasemmanpuoleiset kaistat luetellaan sen vakiossa `leftReserved`. Tarkista yksisuuntaisilta kaduilta myös, kulkeeko raitiovaunu niillä vastakkaiseen suuntaan. Muodostin ei tunne tällaista kaistaa.
3. Lisää reitti ja aja muodostin. Lisää sitten nimi ja ohje kolmella kielellä tiedostoon `src/content/city-drives.ts`.
4. Suorita `npx vitest run tests/city-drive.test.ts tests/helsinki-drives.test.mjs`. Testit ajavat jokaisen reitin läpi ja tarkistavat, että auto mahtuu ajoradalle ja ajettu kaista on autoille.

Kaistan leveys 3,2 metriä, kaarteiden pyöristys, valojen 36 sekunnin kierto ja jalankulkijoiden lähtöhetki ovat mallinnusratkaisuja. Valot luetaan OSM-tiedoista, mutta heti käännöksen jälkeen tuleva suojatie tai suunnaton valo kuuluu muulle liikenteelle eikä pysäytä kääntyvää autoa. Usean kadun kautta kulkeva kääntymiskielto tarkistetaan valmiista reitistä. Alle 60 metrin mittainen korkeampi nopeusrajoitus korvataan viereisellä matalammalla. Sillat ovat tasossa.

### Muu liikenne

Tiedosto `data/osm/drives/traffic.json` luettelee kunkin reitin autot ja raitiovaunut. Auton rivi antaa risteyssolmut, joiden kautta se ajaa, ja raitiovaunun rivi kohdan reitillä, jonka vierestä raide haetaan. `when` on oppilaan sijainti reitillä, kun ajoneuvo lähtee liikkeelle. Suorita `node --import tsx scripts/build-city-traffic.ts`. Komento kirjoittaa tiedostot `data/osm/drives/traffic/<reitti>.json` eikä muuta reittitiedostoja. Raiteet on OSM:ssä piirretty kulkusuuntaan.

Muodostin merkitsee kohdat, joissa ajoneuvo risteää oppilaan ajolinjan kanssa, ja kuka niissä ajaa ensin. Valoissa risteävä liikenne kulkee oppilaan punaisella. Valottomassa risteyksessä raitiovaunulla on etuajo-oikeus, ja muuten ratkaisee kartan väistämismerkki tai oikealta tulevan sääntö. OSM:stä puuttuu väistämismerkkejä, joten valitse oikealta tulevat autot asuinkatujen risteyksiin. Oppilaan kärkikolmio piirretään vain, jos se on kartassa.

Ajoneuvojen määrä, lähtöhetket, nopeudet ja pysäkkiajat ovat mallinnusratkaisuja, eivät todellisia liikennemääriä tai aikatauluja. Julkaistua liikennettä ei saa muuttaa ilman uutta uusintaversiota, koska tallennetut ajot käyttävät sitä. Suorita lopuksi `npx vitest run tests/city-traffic.test.ts tests/helsinki-drives.test.mjs`.

## Offline-käyttö

Offline-paketti sisältää Kampin tieverkon (`kamppi-v1`), koska katukartta ja ajot tarvitsevat sitä. Helsingin 3D-karttojen kerrokset ovat valinnainen lisä (backlog B-83), ja ne ladataan alueryhmittäin (backlog B-100). Asetustiedoston `region` määrää ryhmän, ja `base: true` pitää tieverkon peruspaketissa. Asetusten offline-kohta tarjoaa ryhmät kokoineen, kun peli on ladattu. Ilman niitä Kampin ajo toimii ilman ympäröivää kaupunkia, ja 3D-näkymä kertoo, mitä se tarvitsee.

## Uuden alueen lisääminen

Uusi alue lisätään vain sen omilla tiedostoilla. Yhteisiä tiedostoja, kuten valikkoa, tyylejä, offline-luetteloa tai testiluetteloita, ei muokata (backlog B-100).

1. Kirjoita `data/osm/areas/<alue>.json`. Kentät ovat `id` (sama kuin tiedoston nimi), `name`, `region` (jokin tiedoston `src/content/helsinki-regions.ts` tunnuksista), `goals`, `streets` (3–5 katua, joilla selaintesti käy) ja `bounds`. Lisää yleensä myös `"levelsByType": true` ja `"smallLevels": 60`, jotta merkitsemättömät vajat, kioskit ja muut pienet rakennukset eivät saa kuutta kerrosta. Pientaloalueella lisää myös `"houseLevels": 300`: silloin alle 300 m²:n rakennus, jonka tyyppi on vain `yes`, `residential` tai `duplex`, saa kaksi kerrosta.
2. Suorita `node scripts/add-helsinki-area.mjs <alue>`. Komento hakee rajauksen OSM API:sta, jakaa yli 50 000 solmun alueen ruutuihin, kirjaa päivämäärän ja tiivisteet asetustiedostoon ja muodostaa neljä otetta. Se tulostaa myös tarkistettavat kohdat.
3. Käy läpi tarkistettavat kohdat. Anna pihakaduille ilman rajoitusta 20 km/h tiedostossa `data/osm/<alue>-v1-overrides.json` tieliikennelain 43 §:n mukaan (malli: `kallio-hakaniemi-v1-overrides.json`) ja suorita sitten `node scripts/import-helsinki.mjs --area <alue>`. Älä arvaa kaistamääriä.
4. Kirjoita `src/view/areas/<alue>.ts`: nimi, kuvaus ruudunlukijalle, aloituskatu ja neljän otteen lataus (malli: `katajanokka.ts`). Kenttä `note` tarvitaan vain, jos yleinen huomautus rakennusten korkeuksista ei riitä.
5. Kirjoita `data/osm/areas/<alue>.md`: rajaus, määrät ja tunnetut puutteet.
6. Tarkista alue komennoilla `npx vitest run tests/helsinki-areas.test.mjs`, `npm run build` ja `npm run test:smoke -- "tests/browser-helsinki-3d.mjs?area=<alue>"`. Selaintesti vaatii, että jokainen luettelon katu piirtyy ja pysyy kevyen grafiikan rajoissa. Lisää alueen omat tarkistukset tarvittaessa tiedostoon `tests/helsinki-<alue>-import.test.mjs`.

CI ajaa kaikkien alueiden selaintestin erillisessä työssä `helsinki-3d` (`npm run test:smoke:helsinki`). Kun haara vain lisää uuden alueen tiedostoja, CI jättää muut selaintestit väliin. Ne ajetaan päähaarassa yhdistämisen jälkeen.
