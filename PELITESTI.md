# Viiden oppijan pelitesti

Testaa samalla tuotantoversiolla viiden B-ajokorttia suorittavan oppijan kanssa. Vaiheen 0 kysymys on, osaako oppija uusinnan jälkeen selittää väistämisvirheen omin sanoin. MVP:ssä tarkkaillaan lisäksi, pystyykö oppija etenemään opetuspolulla ilman ohjaajan apua.

## Valmistelu

Kirjaa testikopioon version commit tai ZIP-paketin SHA-256-tiiviste, pelin osoite, selainversio, laite ja ohjaustapa. Käytä osallistujatunnuksia A–E. Jätä nimet ja muut tunnistetiedot pois vastauksista. Varaa kullekin oppijalle oma selainprofiili, jotta toisen suoritukset ja asetukset eivät vaikuta aloitukseen. Ota tuloksia varten oma kopio tämän sivun lomakkeesta.

Voit harjoitella järjestelyt ennen oppijoiden tapaamista. Aja projektikansiossa `npm run release:local` ja sitten `npm run test:playtest`. Testi avaa saman ZIP-paketin ensin risteysajoja varten ja sitten puhtaassa profiilissa opetuspolkua ja lyhyttä koetta varten. Automaattiajoja ei kirjata alla oleviin taulukoihin. Voit käynnistää paikallisen pelin samasta käännöksestä komennolla `npm exec -- vite preview`.

## Vaihe 0 · risteys ja uusinta

1. Avaa pelin osoite parametrilla `?seed=fixed`. Valitse **Skenaariot → Valitse harjoitus → Tasa-arvoinen risteys**. Jätä liikennetiheydeksi **Harjoituksen oletus**. Tee valmistelut ennen kuin annat ohjaimet oppijalle.
2. Anna tehtävä *”Aja tämän risteyksen läpi niin kuin itse ajaisit. Katso sen jälkeen pelin palaute ja uusinta.”* Anna oppijan käyttää pelin omia ohjeita ja kuvakulmia.
3. Jos oikealta tullut auto joutui jarruttamaan tai autot törmäsivät, valitse **Katso uusinta**. Muussa tapauksessa valitse **Katso esimerkkivirhe**. Tämä koskee myös ajoa, jossa autot ohittivat toisensa läheltä tai sivukatu jäi tarkistamatta. Valinnalla **Näytä virhehetki** pääset suoraan tilanteeseen. Pidä kirjaa siitä, kumman ajon oppija näki. Jos uusinta jäi katsomatta, kirjaa syy.
4. Kysy *”Mitä tässä ajossa tapahtui? Miksi? Mitä tekisit vastaavassa tilanteessa?”* Kirjaa ensimmäinen vastaus ennen lisäkysymyksiä tai palautetta. Esimerkkiajossa kysymys koskee esimerkin kuljettajaa.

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
