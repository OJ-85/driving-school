# Viiden oppijan pelitesti

Testaa samalla tuotantoversiolla viiden B-ajokorttia suorittavan oppijan kanssa. Vaiheen 0 kysymys on, osaako oppija uusinnan jälkeen selittää väistämisvirheen omin sanoin. MVP:ssä tarkkaillaan lisäksi, pystyykö oppija etenemään opetuspolulla ilman ohjaajan apua.

## Valmistelu

Kirjaa testikopioon version commit tai ZIP-paketin SHA-256-tiiviste, pelin osoite, selainversio, laite ja ohjaustapa. Käytä osallistujatunnuksia A–E. Jätä nimet ja muut tunnistetiedot pois vastauksista. Varaa kullekin oppijalle oma selainprofiili, jotta toisen suoritukset ja asetukset eivät vaikuta aloitukseen. Ota tuloksia varten oma kopio tämän sivun lomakkeesta.

### Paikallinen testikierros

1. Asenna riippuvuudet ensimmäisellä kerralla komennolla `npm ci`. Luo pelipaketti komennolla `npm run release:local`. Voit harjoitella järjestelyt ennen oppijoiden tapaamista komennolla `npm run test:playtest`. Se tarkistaa linkkien erillisyyden, risteysajot, opetuspolun ja lyhyen kokeen samasta paketista. Automaattiajoja ei kirjata tuloksiin.
2. Käynnistä peli komennolla `npm run playtest`. Avaa komennon tulostama paikallinen HTML-tiedosto ohjaajan koneella ja tulosta se A4-koossa. Ensimmäisellä sivulla on yhteenveto ja seuraavilla viidellä kullekin oppijalle oma havaintolomake. Kirjaa vastaukset paperille. Pidä yhteenveto ja arviointiohjeet poissa oppijan näkyvistä.
3. Käytä samalla koneella kyseisen oppijan kahta linkkiä. Ne avaavat risteyksen ja opetuspolun erillisissä osoitteissa, joten ensimmäinen ajo ei muuta opetuspolun alkutilaa. Sulje edellisen oppijan välilehdet. Käytä omaa selainprofiilia jokaiselle oppijalle, koska samalla koneella kuka tahansa samaa profiilia käyttävä voi avata sen aiemmat ajot oikealla linkillä. Älä kytke tilien synkronointia päälle.
4. Lopeta paikallinen palvelin painamalla Ctrl+C. Säilytä ZIP ja tuloslomake. Jatka myöhemmin samalla koneella yhteenvetosivun komennolla, samalla selainprofiililla ja samalla linkillä. Komento tarkistaa alkuperäisen ZIP-paketin koko tiivisteen, vaikka olisit rakentanut uuden peliversion. Selaindatan tyhjennys poistaa paikallisen edistymisen.

Oletusportit ovat 41900–41909. Aloita uusi kierros uusilla profiileilla tai aiemmin käyttämättömillä porteilla, esimerkiksi `npm run playtest -- --port=42000`. Jos jokin portti on varattu, sulje sitä käyttävä oma testipalvelin ennen saman kierroksen jatkamista. Portin vaihtaminen vaihtaa myös selaimen tallennustilan.

## Vaihe 0 · risteys ja uusinta

1. Avaa pelin osoite parametrilla `?seed=fixed`. Valitse **Skenaariot → Valitse harjoitus → Tasa-arvoinen risteys**. Jätä liikennetiheydeksi **Harjoituksen oletus**. Tee valmistelut ennen kuin annat ohjaimet oppijalle.
2. Anna tehtävä *”Aja tämän risteyksen läpi niin kuin itse ajaisit. Katso sen jälkeen pelin palaute ja uusinta.”* Anna oppijan käyttää pelin omia ohjeita ja kuvakulmia.
3. Jos oikealta tullut auto joutui jarruttamaan tai autot törmäsivät, valitse **Katso uusinta**. Muussa tapauksessa valitse **Katso esimerkkivirhe**. Tämä koskee myös ajoa, jossa autot ohittivat toisensa läheltä tai sivukatu jäi tarkistamatta. Valinnalla **Näytä virhehetki** pääset suoraan tilanteeseen. Pidä kirjaa siitä, kumman ajon oppija näki. Jos uusinta jäi katsomatta, kirjaa syy.
4. Kysy *”Mitä tässä ajossa tapahtui? Miksi? Mitä tekisit vastaavassa tilanteessa?”* Kirjaa ensimmäinen vastaus ennen lisäkysymyksiä tai palautetta. Esimerkkiajossa kysymys koskee esimerkin kuljettajaa.
5. Ensimmäisen vastauksen jälkeen voit näyttää valinnalla **Vertaa toiseen ajoon**, miten sama lähtötilanne etenee, kun keltainen auto hidastaa. Jos oppija avasi vertailun itse jo ennen vastaustaan, merkitse se muistiin. Kirjaa mahdollinen uusi selitys erikseen.

**Arviointi ohjaajalle.** Onnistuneesta selityksestä käy ilmi, että kuljettaja meni oikealta lähestyneen auton eteen, vaikka hänen piti antaa sen kulkea ensin. Hyväksy sama ajatus oppijan omin sanoin. Jos oppija mainitsee vain törmäyksen tai puuttuneen katseen, merkitse syy avoimeksi. Kirjaa seuraavaksi ehdotettu toiminta ja mahdollinen vihjeen jälkeinen vastaus erikseen.

| Oppija | Oma vai esimerkkiajo | Ensimmäinen vastaus ja ehdotettu toiminta | Virhe ja syy selitetty ilman vihjettä? | Havaittu ongelma |
| --- | --- | --- | --- | --- |
| A | | | | |
| B | | | | |
| C | | | | |
| D | | | | |
| E | | | | |

Kun viisi oppijaa on osallistunut, merkitse itsenäisesti onnistuneiden selitysten määrä kohtaan **[   ] / 5**. Vaiheen 0 etenemisehto on vähintään **3 / 5**. Kirjaa vajaasta kierroksesta osallistujamäärä ja jätä päätös avoimeksi.

## MVP · opetuspolku

Aloita jokaiselle oppijalle puhtaasta profiilista tavallisella peliosoitteella. Anna tehtävä *”Suorita opetuspolun tunnit 1–8 pelin omien ohjeiden avulla.”* Anna oppijan valita itse seuraava toiminto palautteen jälkeen. Jos tarvitaan apua, kirjaa ensin tarkka kohta ja mitä oppija yritti. Jos istunto jatkuu toisena päivänä, käytä saman oppijan profiilia. Tarkista lopuksi suoritusmerkinnät. Seuraava tunti avautuu myös **Ohita tunti** -valinnalla.

| Oppija | Itsenäisesti suoritetut tunnit 1–8 | Ohitetut tai kesken jääneet tunnit | Ensimmäinen avun tarve ja annettu apu | Havainto palautteesta tai uusinnasta |
| --- | --- | --- | --- | --- |
| A | | | | |
| B | | | | |
| C | | | | |
| D | | | | |
| E | | | | |

Kirjaa, ketkä suorittivat koko polun itsenäisesti, mitkä kohdat vaativat muutoksia ja millä versiolla muutokset testattiin uudelleen. Pidä eri versioiden testikierrokset erillään. Risteysselityksen 3/5-raja koskee vain vaihetta 0. MVP-päätökseen kuuluvat lisäksi sääntötestit ja kohdelaitteen vähintään 30 fps:n mittaus.
