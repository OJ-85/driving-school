# Autokoulupeli – määrittely ja backlog

Dec 2, 2026 · @Olli

## Tiivistelmä

Rakennetaan selaimessa toimiva 3D-ajosimulaattori, joka harjoituttaa B-luokan ajokokeen ja teoriakokeen taitoja Suomen liikennesäännöillä, liikennemerkeillä ja keliolosuhteilla. Peli arvioi ajon samoilla neljällä osa-alueella ja asteikolla 1–5 kuin oikea ajokoe.

Kolme rajausta ohjaa kaikkea muuta:

- **Peli opettaa havainnointia, sääntöjä ja päätöksentekoa, ei auton käsittelytuntumaa.** Näppäimistöllä ei opi kytkintä eikä jarrutuntumaa. Sääntömoottori ja palaute ovat tuotteen ydin, fysiikka on riittävän hyvä kulissi.
- **Peli täydentää opetusta, ei korvaa sitä.** Pelitunnit eivät kelpaa lakisääteiseksi ajo- tai simulaattoriopetukseksi, ja tämä sanotaan pelaajalle suoraan.
- **MVP on yksi taajama-alue, kesäkeli ja koeajo.** Talvi, pimeä, maantie ja teoriakoe tulevat sen jälkeen, tässä järjestyksessä.

Backlogissa on 16 epiciä ja 166 tarinaa. MVP:hen kuuluvat P0-tarinat.

## Lähtötiedot: B-kortin vaatimukset

Pelin sisältö ja arviointi mitoitetaan oikean tutkinnon mukaan. Luvut on tarkistettu Traficomin sivuilta ja 1.7.2026 voimaan tulleesta ajokoeohjeesta.

| Osa | Vaatimus | Seuraus pelille |
| --- | --- | --- |
| EAS-koulutus | 4 h teoriaa ennen ajo-opetusta, jos ei aiempaa korttia | Perusteet-jakso: liikennejärjestelmä, vastuu, turvallisuus |
| Ajo-opetus | Vähintään 10 h | Opetuspolun runko: 10 ajotuntia vastaava harjoitussarja |
| Riskientunnistamiskoulutus (RTK) | 12 h 1.10.2026 alkaen (aiemmin 8 h), vähintään puolet ajo-opetusta; sisältää liukkaan ja pimeän | Oma RTK-jakso: liukas rata, pimeä, vaaratilanteet |
| Simulaattoriopetus | Enintään puolet ajo-opetuksesta; simulaattorille on Traficomin vaatimukset | Peli ei ole hyväksytty opetussimulaattori. Ei luvata korvaavuutta |
| Teoriakoe | 30 min, 70 kysymystä: 15 monivalintaa (11 oikein), 50 liikennetilannekuvaa (43 oikein), 5 riskientunnistusta (4 oikein). Jokainen osa on läpäistävä erikseen | Koetila samalla rakenteella ja rajoilla |
| Ajokoe | Vähintään 60 min, josta ajoa liikenteessä vähintään 45 min | Koeajo: täysi 45 min ja lyhennetty 15 min versio |
| Ajokokeen reitti | Vähintään kolmasosa ajasta teillä, joilla rajoitus on 60 km/h tai enemmän; aina myös 80 km/h tie | Koereittigeneraattorin säännöt; vaatii maantieosuuden karttaan |
| Ajokokeen tehtävät | Ajoonlähtötarkastus, vähintään yksi tekninen tarkastuskohde, vähintään kaksi erityistehtävää, joista yksi peruuttaen (peruutus, kääntyminen, pysäköinti, mäkilähtö), autosta poistuminen | Samat tehtävät minipeleinä ja koeajon osina |
| Ajokokeen arviointi | Neljä osa-aluetta asteikolla 1–5: ajoneuvon käsittely, muiden huomioiminen, liikennetilanteiden ennakointi ja hallinta, oman toiminnan hallinta | Pelin arviointimalli käyttää samoja osa-alueita ja asteikkoa |
| Hylkäys | Arvosana 1 millä tahansa osa-alueella, arvosana 2 useammalla kuin yhdellä, välitön vaaratilanne tai tutkinnon vastaanottajan keskeytys | Samat hylkäyssäännöt; vaaratilanne päättää koeajon |
| Alaikäinen kuljettaja | Alle 18-vuotiaan B-ajo-oikeus ei ole voimassa klo 00–05 (29.5.2026 alkaen) | Teoriasisältöön; kohderyhmässä 17-vuotiaat |

Lähteet: [Traficom: kuljettajantutkinto](https://traficom.fi/en/drivers-and-vehicles/driving-licenses/driving-examination), [Ajokoeohje 1.7.2026](https://traficom.fi/files/media/file/Ajokoeohje_1.7.2026.pdf), [Traficom: lokakuun 2026 muutokset](https://traficom.fi/en/news/planning-obtain-driving-licence-take-note-these-changes-entering-force-october), [Traficom: ajokorttilain uudistus](https://www.traficom.fi/en/news/driving-licence-act-reform-stricter-conditions-age-exception-permits-and-new-restrictions-underage-drivers).

EAS:n 4 tuntia ja ajo-opetuksen 10 tuntia ovat ajokorttiasetuksesta ja uutislähteistä, eivät Traficomin sivulta suoraan luettuja. Ne kannattaa varmistaa Finlexistä ennen kuin luvut näkyvät pelissä.

## Visio, kohderyhmät ja tavoitteet

Pelaaja, joka läpäisee pelin koeajon kolme kertaa peräkkäin, tuntee ajokokeen kulun, osaa väistämissäännöt ja havainnoi oikeassa järjestyksessä. Se on tuotteen lupaus; ajotuntumaa peli ei lupaa.

**Kohderyhmät**

| Ryhmä | Tarve | Mitä peli antaa |
| --- | --- | --- |
| Ajokorttia suorittava 16–19-vuotias | Halpaa lisäharjoittelua kalliiden ajotuntien väliin | Opetuspolku, koeajo, teoriakoe |
| Opetuslupaopettaja (vanhempi) | Tietää, mitä pitää opettaa ja missä oppilas on heikko | Oppilaan edistymisnäkymä, tuntisuunnitelmat |
| Ajokokeessa hylätty | Harjoitella juuri sitä, mistä hylättiin | Kohdennetut skenaariot osa-alueittain |
| Ulkomailta muuttanut tai kortin uusija | Suomen säännöt ja talvi | Suomi-erityiset skenaariot, englanninkielinen käyttöliittymä |

**Tavoitteet**

- Jokainen ajosuoritus tuottaa palautteen, joka kertoo mitä tapahtui, minkä säännön mukaan ja mitä olisi pitänyt tehdä.
- Arviointi vastaa ajokoeohjeen osa-alueita niin, että pelin tulos ennustaa oikean kokeen heikkoja kohtia.
- Toimii ilman asennusta tavallisella kannettavalla ja Chromebookilla, 30 fps tai enemmän.
- Kaikki sääntösisältö on jäljitettävissä tieliikennelain pykälään tai Traficomin ohjeeseen.

**Ei-tavoitteet**

- Realistinen ajofysiikka, vauriomallinnus tai kilpa-ajo.
- Virallinen asema opetuksena tai simulaattorina.
- Muut ajokorttiluokat (AM, A, C) ensimmäisissä versioissa.
- Kokonaisten kaupunkien mallinnus. Helsingin alueet tuodaan OpenStreetMapista (rajatut alueet, katso E4). Muut kartat ovat keksittyä Koivulaa.
- Moninpeli.

## Pelin rakenne

Pelissä on viisi tilaa, ja ne jakavat saman maailman, sääntömoottorin ja arvioinnin.

| Tila | Sisältö | Kesto |
| --- | --- | --- |
| Opetuspolku | Ohjatut oppitunnit virtuaaliopettajan kanssa, etenevät järjestyksessä | 5–15 min / tunti |
| Skenaariot | Yksittäinen tilanne toistettavaksi, esimerkiksi tasa-arvoinen risteys tai kiertoliittymä | 1–3 min |
| Vapaa ajo | Kaupunki ilman tehtävää, navigaattori antaa reitin, arviointi pyörii taustalla | Vapaa |
| Koeajo | Ajokokeen simulaatio: alkukeskustelu, tarkastus, reitti, erityistehtävät, loppupalaute | 15 tai 45 min |
| Teoria | Kysymysharjoittelu ja teoriakoe oikealla rakenteella, riskientunnistusvideot | 30 min koe |

**Ydinsilmukka**

1. Pelaaja valitsee tunnin tai skenaarion ja saa lyhyen ohjeen.
2. Hän ajaa. Sääntömoottori kirjaa tapahtumat, opettaja kommentoi vain vakavat virheet ajon aikana.
3. Ajon jälkeen näytetään arvosanat neljällä osa-alueella ja tapahtumalista.
4. Jokaisen virheen voi katsoa uusintana ylhäältä ja kuljettajan silmin, selityksen ja sääntöviitteen kanssa.
5. Peli ehdottaa seuraavaksi skenaariota heikoimmalta osa-alueelta.

**Ohjaus ja havainnointi**

Havainnointi on ajokokeessa arvioitava perustaito, joten pään kääntäminen on pelimekaniikka eikä kameraefekti. Pelaaja katsoo peileihin ja sivuille näppäimillä tai hiirellä, ja peli kirjaa, mihin hän katsoi ennen kaistanvaihtoa, kääntymistä ja liikkeellelähtöä. Katvetarkistus olan yli on oma toimintonsa.

- Näppäimistö: ohjaus, kaasu ja jarru tasoitettuna, vilkut, katsesuunnat, vaihteet automaattina oletuksena.
- Peliohjain ja ratti-poljinsarja: analoginen ohjaus Gamepad API:n kautta.
- Kosketus: vain teoria ja uusinnat. Ajaminen puhelimella ei kuulu laajuuteen.

## Toiminnalliset vaatimukset

Vaatimukset on ryhmitelty samoin kuin backlogin epicit.

### Ajoneuvo

- Yksi henkilöauto, automaatti oletuksena. Manuaali (kytkin, sammuminen, mäkilähtö) on myöhempi lisä.
- Ajomalli: yksinkertaistettu pyörämalli, jossa pito riippuu kelistä. Jarrutusmatkan on vastattava todellista suuruusluokkaa kuivalla, märällä, lumella ja jäällä, koska se on opetussisältöä.
- Ohjaamo: nopeusmittari, vilkut, valot (lähi, kauko, sumu), pyyhkijät, peilit kolmena erillisenä näkymänä, käsijarru, turvavyö.
- Ajoonlähtötarkastus: istuin, peilit, vyö, ovet. Tekninen tarkastus: renkaat, valot, nesteet, varoitusvalot.

### Liikennemaailma

- Tieverkko graafina: kaistat, liittymät, etuajo-oikeudet, liikennevalot, suojatiet, pyörätien jatkeet, pysäkit, pysäköintipaikat.
- Suomalaiset liikennemerkit ja tiemerkinnät tieliikennelain 2020 mukaisina.
- Tekoälyliikenne: autot, bussit, raitiovaunut, pyöräilijät, sähköpotkulautailijat, jalankulkijat. Osa toimii tarkoituksella epävarmasti tai väärin, koska ennakointi on arvioitava taito.
- Navigaattoriääni antaa ajo-ohjeet kuten tutkinnon vastaanottaja: "seuraavasta risteyksestä vasemmalle" tai "aja opasteiden mukaan keskustaan".

### Sääntömoottori

- Jokainen sääntö on oma moduulinsa: ehto, havaittu tapahtuma, vakavuus, osa-alue, selitys, lakiviite.
- Vakavuusluokat: huomio, virhe, vakava virhe, vaaratilanne. Vaaratilanne päättää koeajon.
- Säännöt datana, jotta ne voi päivittää ilman pelimoottorin muutoksia, kun laki muuttuu.
- Jokaisella säännöllä on automaattitesti: skenaario, jossa sääntö rikkoutuu, ja skenaario, jossa ei.

### Arviointi ja palaute

- Neljä osa-aluetta asteikolla 1–5 ja ajokoeohjeen hylkäyssäännöt.
- Tapahtumaloki aikaleimoineen, uusinta jokaisesta tapahtumasta.
- Edistyminen osa-alueittain ajan yli, heikoimman alueen skenaariosuositus.
- Itsearviointi ennen tuloksen näyttämistä, koska oikeassa kokeessa loppukeskustelu käyttää sitä.

### Olosuhteet

- Vuodenajat: kesä, syksy (märkä, lehdet, hämärä), talvi (lumi, jää, polanne, auraamaton tie), kevät (sohjo, kelirikko).
- Vuorokaudenaika ja sää: päivä, hämärä, pimeä, sade, sumu, lumisade, häikäisevä matala aurinko.
- Talven erityispiirteet: lumen peittämät tiemerkinnät, lumivallit näkemäesteinä, talvinopeusrajoitukset, huurtuneet lasit.

### Teoria

- Kysymyspankki kolmessa tyypissä kuten oikeassa kokeessa: monivalinta, liikennetilannekuva (kyllä/ei-väittämät), riskientunnistus.
- Liikennetilannekuvat renderöidään pelin omasta maailmasta. Näin vältetään kuvaoikeudet ja saadaan rajaton määrä variaatioita.
- Koetila: 70 kysymystä, 30 minuuttia, osiokohtaiset läpäisyrajat.
- Väärin menneet kysymykset palaavat harjoitteluun välikertauksella.

### Tilit ja edistyminen

- Pelaaminen ilman tiliä, eteneminen tallentuu selaimeen. Tili vain laitteiden väliseen synkronointiin.
- Opettajanäkymä: oppilas jakaa lukuoikeuden linkillä, opettaja näkee osa-alueet ja toistuvat virheet.

## Sisältö: oppitunnit ja skenaariot

Opetuspolku etenee suljetulta radalta asuntoalueen kautta keskustaan ja maantielle, samassa järjestyksessä kuin oikea ajo-opetus.

| Jakso | Tunnit | Sisältö | Vaihe |
| --- | --- | --- | --- |
| Auton hallinta, harjoitusrata | 1–4 | Ajoasento ja tarkastus, liikkeellelähtö ja pysähtyminen, ohjaus ja ajolinjat, peruutus | MVP |
| Asuntoalue | 5–8 | Tasa-arvoiset risteykset, suojatiet ja pyörätien jatkeet, kärkikolmio ja stop, kiertoliittymä | MVP |
| Keskusta | 9–12 | Liikennevalot ja ryhmittyminen, kaistanvaihto, bussit ja pysäkit, pysäköinti | v1.0 |
| Maantie | 13–15 | Liittyminen 80 km/h tielle, ohittaminen ja kohtaaminen, itsenäinen ajo opasteiden mukaan | v1.0 |
| Moottoritie | 16 | Liittyminen, kaistan valinta, poistuminen | v1.1 |
| Riskientunnistus | 17–20 | Liukas rata, pimeällä ajo, vaaratilanteiden ennakointi, pysähtymismatkat | v1.0 |

**MVP:n 12 skenaariota**

1. Liikkeellelähtö tien reunasta: peili, katve, vilkku.
2. Tasa-arvoinen risteys, ei muita.
3. Tasa-arvoinen risteys, auto tulee oikealta.
4. Kärkikolmio vilkkaalle kadulle.
5. Stop-merkki ja näkemäeste.
6. Suojatie, jalankulkija lähestyy.
7. Suojatie, jonka eteen toinen ajoneuvo on pysähtynyt.
8. Kääntyminen oikealle pyörätien jatkeen yli.
9. Kääntyminen vasemmalle, vastaantulevaa liikennettä.
10. Yksikaistainen kiertoliittymä.
11. Kapea katu, pysäköidyt autot ja kohtaaminen.
12. Koulun kohta: nopeusrajoitus muuttuu, lapsia jalkakäytävällä.

**Suomi-erityinen sisältö myöhempiin vaiheisiin**

- Talvi: lumen peittämä kärkikolmio ja tiemerkinnät, liukas risteys ja jarrutus, polanneurat, lumivalli näkemäesteenä, talvinopeusrajoitus.
- Pimeä: valaisematon maantie, kauko- ja lähivalojen vaihto kohdatessa, heijastimeton jalankulkija pientareella.
- Eläimet: hirvi hämärässä, poro tiellä.
- Kaupunki: raitiovaunu ja pysäkit, bussin lähtö pysäkiltä, bussikaista, sähköpotkulautailija, pihakatu ja pyöräkatu.
- Muut: vartioimaton tasoristeys, vetoketju kaistan päättyessä, hälytysajoneuvo takana, tietyö ja liikenteenohjaaja, matala aurinko, pysäköinti kiekolla ja etäisyydet risteyksestä ja suojatiestä.

Jokaiseen skenaarioon kirjataan lakiviite. Viitteet tarkistaa asiantuntija ennen julkaisua.

## Ei-toiminnalliset vaatimukset ja arkkitehtuuri

Tärkein arkkitehtuuripäätös on erottaa deterministinen simulaatioydin renderöinnistä. Siitä seuraavat uusinnat, sääntöjen automaattitestit ilman selainta ja se, että koodausagentit voivat todentaa työnsä ajamalla skenaarioita päättömästi.

**Suositeltu tekniikka**

| Kerros | Valinta | Perustelu |
| --- | --- | --- |
| Kieli ja työkalut | TypeScript, Vite, Vitest, Playwright | Tyypitys pitää sääntö- ja tieverkkodatan kurissa |
| Simulaatioydin | Oma moduuli ilman DOM-riippuvuuksia, kiinteä 60 Hz askel, siemennetty satunnaisuus | Sama syöte tuottaa saman ajon selaimessa ja Nodessa |
| Ajomalli | Oma yksinkertaistettu pyörämalli; Rapier (WASM) vain törmäyksiin | Täysi ajoneuvofysiikka ei tuo oppimishyötyä |
| Renderöinti | Three.js, WebGL2, low poly -tyyli | Laaja selaintuki, kevyt, agentit tuntevat sen hyvin |
| Käyttöliittymä | Kevyt komponenttikirjasto valikoille ja raporteille | Teoria ja raportit ovat tavallista web-käyttöliittymää |
| Sisältö | JSON-tiedostot: kartat, skenaariot, säännöt, kysymykset | Sisältöä voi lisätä koskematta moottoriin |
| Palvelin | Staattinen hosting ja CDN; synkronointirajapinta vasta tilien myötä | MVP ei tarvitse taustajärjestelmää |

**Vaatimukset**

- Suorituskyky: vähintään 30 fps integroidulla näytönohjaimella 720p-tarkkuudella, kolme peiliä päällä.
- Lataus: ensimmäinen pelattava näkymä alle 15 sekunnissa 20 Mbit/s yhteydellä, alkulataus enintään 10 Mt.
- Selaimet: Chromen, Edgen, Firefoxin ja Safarin kaksi uusinta versiota työpöydällä.
- Determinismi: tallennettu ajo toistuu bitilleen samana samalla versiolla.
- Tietosuoja: ei henkilötietoja ilman tiliä, evästeetön analytiikka. Käyttäjissä on alaikäisiä.
- Saavutettavuus: valikot ja teoria WCAG 2.1 AA, tekstitys kaikelle puheelle.
- Kielet: suomi ensin, sitten ruotsi ja englanti.
- Sisällön versiointi: jokaisessa säännössä ja kysymyksessä on päiväys, jolloin se on tarkistettu voimassa olevaa lakia vasten.

## Julkaisuvaiheet

Vaiheet vastaavat backlogin prioriteetteja. Vaihe 0 tehdään ennen kuin MVP:hen sitoudutaan, koska se testaa koko tuotteen riskialtteimman oletuksen: ymmärtääkö pelaaja palautteen.

| Vaihe | Prioriteetti | Sisältö | Valmis, kun |
| --- | --- | --- | --- |
| 0. Prototyyppi | Osa P0:sta | Yksi tasa-arvoinen risteys, pelaajan auto, yksi tekoälyauto, väistämissääntö, uusinta selityksellä | Kolme viidestä testipelaajasta osaa uusinnan jälkeen kertoa, mitä teki väärin ja miksi |
| MVP | P0 | Harjoitusrata ja asuntoalue, kesäkeli, tunnit 1–8, 12 skenaariota, 15 min koeajo, arviointi ja uusinta | Ajokorttia suorittava pelaa polun läpi ilman ohjeistusta; sääntötestit vihreinä; 30 fps kohdelaitteella |
| v1.0 | P1 | Keskusta ja maantie, talvi ja pimeä, RTK-jakso, teoriakoe, täysi 45 min koeajo, ruotsi ja englanti | Liikenneopettaja on hyväksynyt arviointimallin ja kysymyspankin |
| v1.1 | P2 | Moottoritie, raitiovaunut, manuaalivaihteet, tilit, opettajanäkymä, skenaarioeditori | Opetuslupaopettaja pystyy seuraamaan oppilasta ilman pelin avaamista |
| Myöhemmin | P3 | Kevät ja syksy, päivän haaste, saavutukset, offline-käyttö | – |

## Backlog

Backlogissa on 16 epiciä ja 166 tarinaa. Prioriteetti kertoo julkaisuvaiheen: P0 = MVP, P1 = v1.0, P2 = v1.1, P3 = myöhemmin. Koko on suhteellinen arvio yhden kehittäjän työstä: S enintään päivä, M 2–4 päivää, L 1–2 viikkoa, XL yli 2 viikkoa ja pilkottava ennen aloitusta.

Jokainen tarina on valmis, kun sillä on automaattitesti tai kirjattu käsin tehty testi, se toimii kohdeselaimissa eikä se riko suorituskykybudjettia.

### E1 Perusta ja pelimoottori

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 1.1 | Projektirunko: TypeScript, Vite, Three.js, yksikkötestit, CI | P0 | S |
| 1.2 | Pelisilmukka kiinteällä 60 Hz simulaatioaskeleella ja siemennetyllä satunnaisuudella | P0 | M |
| 1.3 | Törmäystunnistus Rapierilla (WASM) | P0 | M |
| 1.4 | Resurssien lataus, välimuisti ja latausruutu | P0 | M |
| 1.5 | Skenaariotiedoston muoto: kartta, lähtöpaikka, liikenne, keli, tavoitteet, laukaisimet | P0 | M |
| 1.6 | Tallennus selaimeen (IndexedDB) versioidulla skeemalla | P0 | S |
| 1.7 | Kehittäjänäkymä: tieverkko, tekoälyn aikeet ja sääntötapahtumat piirrettynä | P0 | M |
| 1.8 | Päätön simulaatioajo Nodessa sääntötestejä ja agenttien todennusta varten | P0 | L |
| 1.9 | Laatuasetukset ja automaattinen laadun pudotus heikolla koneella | P1 | M |

### E2 Ajoneuvo ja ohjaus

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 2.1 | Ajomalli: kiihdytys, jarrutus, ohjaus, pito kelikertoimella | P0 | L |
| 2.2 | Näppäimistöohjaus tasoitetulla ohjauksella, kaasulla ja jarrulla | P0 | M |
| 2.3 | Automaattivaihteisto P-R-N-D | P0 | S |
| 2.4 | Vilkut ja niiden automaattinen palautus käännöksen jälkeen | P0 | S |
| 2.5 | Valot: lähi-, kauko- ja sumuvalot, hätävilkut | P1 | M |
| 2.6 | Käsijarru, pyyhkijät, äänimerkki | P1 | S |
| 2.7 | Peliohjaimen tuki | P1 | M |
| 2.8 | Ratti-poljinsarjan tuki ja kalibrointi | P2 | M |
| 2.9 | Manuaalivaihteisto: kytkin, sammuminen, mäkilähtö | P2 | L |
| 2.10 | Jarrutusmatkojen kalibrointi kuivalle, märälle, lumelle ja jäälle | P1 | M |
| 2.11 | Moottorin, renkaiden ja ympäristön äänet | P1 | M |

### E3 Havainnointi ja ohjaamo

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 3.1 | Kuljettajan näkymä ohjaamosta ja mittaristo | P0 | M |
| 3.2 | Kolme peiliä erillisinä renderöinteinä | P0 | L |
| 3.3 | Katsesuunnat näppäimillä: vasen, oikea, olan yli | P0 | M |
| 3.4 | Vapaa katselu hiirellä | P1 | S |
| 3.5 | Katseen kirjaus: mitä kohdetta pelaaja katsoi ja milloin | P0 | M |
| 3.6 | Katvealue: katveessa oleva ajoneuvo ei näy peilistä | P1 | M |
| 3.7 | Ajoonlähtötarkastus: istuin, peilit, vyö, ovet | P1 | M |
| 3.8 | Tekninen tarkastus: renkaat, valot, nesteet, varoitusvalot | P2 | M |
| 3.9 | Huurtuvat lasit ja lämmityslaitteen käyttö | P2 | S |

### E4 Maailma ja tieverkko

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 4.1 | Tieverkon tietomalli: kaistat, liittymät, etuajo-oikeudet, nopeusrajoitukset | P0 | L |
| 4.2 | Tuontiputki tieverkkodatasta geometriaksi ja törmäysmalliksi | P0 | XL |
| 4.3 | Harjoitusrata: suljettu alue käsittelyharjoituksille | P0 | M |
| 4.4 | Asuntoalue: 30 ja 40 km/h kadut, tasa-arvoiset risteykset, suojatiet, pyörätiet | P0 | L |
| 4.5 | Yksikaistainen kiertoliittymä | P0 | M |
| 4.6 | Rakennukset, kasvillisuus ja suomalainen katukuva low poly -tyylillä | P0 | L |
| 4.7 | Navigointi: reitinhaku ja ääniohjeet | P0 | M |
| 4.8 | Keskusta: liikennevalot, monikaistaiset kadut, bussikaistat, yksisuuntaiset | P1 | L |
| 4.9 | Maantie 80 km/h ja liittymät sille | P1 | L |
| 4.10 | Pysäköintialueet: ruutu-, vino- ja taskupysäköinti | P1 | M |
| 4.11 | Kaksikaistainen kiertoliittymä | P1 | M |
| 4.12 | Moottoritie: liittymä, poistuminen, 100 ja 120 km/h | P2 | L |
| 4.13 | Raitiotie ja pysäkit | P2 | L |
| 4.14 | Tasoristeys | P2 | M |
| 4.15 | Pihakatu, kävelykatu, pyöräkatu | P2 | M |

Helsingin alueet tuodaan OpenStreetMapista tarinan 4.2 tuontiputkella (päätös 12.12.2026). OSM-aineisto on ODbL-lisensoitua: peli näyttää tekstin "© OpenStreetMap contributors" linkkeineen aloitusnäkymän tekijätiedoissa ja jokaisessa Helsingin ajossa, ja pelin mukana toimitettava johdettu aineisto on saatavilla ODbL-lisenssillä hakemistossa `data/osm/`. HSL:n värityksiä ja logoja ei käytetä ilman lupaa. Liikennemerkit noudattavat Väyläviraston kuvia kuten muuallakin.

### E5 Merkit, valot ja tiemerkinnät

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 5.1 | Liikennemerkkikirjasto: MVP-alueen tarvitsemat noin 40 merkkiä | P0 | M |
| 5.2 | Merkin semantiikka tieverkossa: merkki muuttaa sääntöjä, ei ole pelkkä kuva | P0 | M |
| 5.3 | Tiemerkinnät: keski- ja sulkuviivat, pysäytys- ja väistämisviiva, nuolet, suojatie | P0 | M |
| 5.4 | Koko merkkikirjasto tieliikennelain mukaan | P1 | L |
| 5.5 | Liikennevalot ohjelmineen ja nuolivalot | P1 | M |
| 5.6 | Opastus- ja viitoitusmerkit navigointitehtäviin | P1 | M |
| 5.7 | Muuttuvat ja talvinopeusrajoitukset | P2 | S |
| 5.8 | Tilapäiset järjestelyt: tietyö, kiertotie, liikenteenohjaaja | P2 | M |

### E6 Tekoälyliikenne

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 6.1 | Ajoneuvotekoäly: kaistan seuraaminen, nopeus, turvaväli | P0 | L |
| 6.2 | Väistämislogiikka risteyksissä sääntöjen mukaan | P0 | L |
| 6.3 | Jalankulkijat ja suojatien ylitys | P0 | M |
| 6.4 | Pyöräilijät ja pyörätien jatkeet | P0 | M |
| 6.5 | Liikennetiheyden säätö ja toimijoiden luonti pelaajan ympärille | P0 | M |
| 6.6 | Skriptattavat toimijat skenaarioihin ajoitetulla laukaisulla | P0 | M |
| 6.7 | Bussit: pysäkille ajo ja lähtö pysäkiltä | P1 | M |
| 6.8 | Epävarmat ja virheelliset toimijat: äkkijarruttaja, vilkuton kääntyjä, tielle juokseva lapsi | P1 | L |
| 6.9 | Sähköpotkulautailijat | P2 | S |
| 6.10 | Raitiovaunut | P2 | M |
| 6.11 | Hälytysajoneuvot | P2 | M |
| 6.12 | Eläimet: hirvi, peura, poro | P2 | M |

### E7 Sääntömoottori

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 7.1 | Moottorin runko: tapahtuma, vakavuus, osa-alue, selitys, lakiviite | P0 | L |
| 7.2 | Nopeusrajoitukset ja tilannenopeus | P0 | M |
| 7.3 | Väistäminen: oikealta tuleva, kärkikolmio, stop | P0 | L |
| 7.4 | Suojatie: jalankulkijan väistäminen, pysähtyneen ajoneuvon ohittaminen | P0 | M |
| 7.5 | Vilkun käyttö ja ajoitus | P0 | S |
| 7.6 | Havainnointi: peili ja katve ennen liikkeellelähtöä, kaistanvaihtoa ja kääntymistä | P0 | L |
| 7.7 | Kääntyminen: ryhmittyminen, kääntyvän väistämisvelvollisuus, pyörätien jatke | P0 | L |
| 7.8 | Kiertoliittymä | P0 | M |
| 7.9 | Ajolinjat, sijainti kaistalla ja reunakiveen osuminen | P0 | M |
| 7.10 | Törmäyksen ja läheltä piti -tilanteen tunnistus | P0 | M |
| 7.11 | Sääntökohtaiset automaattitestit: rikkova ja puhdas skenaario jokaiselle säännölle | P0 | L |
| 7.12 | Liikennevalot | P1 | M |
| 7.13 | Turvaväli ja ohittaminen | P1 | M |
| 7.14 | Pysäköinti- ja pysäyttämiskiellot, pysäköinnin suunta ja etäisyydet | P1 | M |
| 7.15 | Valojen käyttö | P1 | S |
| 7.16 | Bussin väistäminen, raitiovaunu, hälytysajoneuvo | P2 | M |
| 7.17 | Moottoritiesäännöt | P2 | M |
| 7.18 | Taloudellinen ja ennakoiva ajo: tasaisuus, turhat jarrutukset | P2 | M |

### E8 Arviointi, palaute ja uusinta

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 8.1 | Arviointimalli: tapahtumista neljän osa-alueen arvosanoiksi 1–5 | P0 | L |
| 8.2 | Ajokoeohjeen hylkäyssäännöt | P0 | S |
| 8.3 | Loppuraportti: arvosanat, tapahtumalista, vahvuudet ja kehityskohteet | P0 | M |
| 8.4 | Uusinta: syötteiden tallennus ja toisto, kamerat ylhäältä ja ohjaamosta | P0 | L |
| 8.5 | Reaaliaikainen opettajan huomautus säädettävällä tasolla | P0 | M |
| 8.6 | Uusinnan selityskerros: kuka väistää ja mihin olisi pitänyt katsoa | P1 | L |
| 8.7 | Itsearviointi ennen tuloksen näyttämistä | P1 | S |
| 8.8 | Arviointimallin kalibrointi liikenneopettajan kanssa | P1 | L |
| 8.9 | Yritä uudelleen virhettä edeltävästä kohdasta | P2 | M |

### E9 Opetuspolku ja virtuaaliopettaja

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 9.1 | Oppituntirakenne: tavoite, ohje, harjoitus, arvio | P0 | M |
| 9.2 | Virtuaaliopettaja tekstiohjein ja tilannekohtaisin huomautuksin | P0 | M |
| 9.3 | Tunnit 1–4: ajoasento, liikkeellelähtö, ohjaus, pysähtyminen, peruutus | P0 | M |
| 9.4 | Tunnit 5–8: tasa-arvoiset risteykset, suojatiet, kärkikolmio ja stop, kiertoliittymä | P0 | L |
| 9.5 | Tunnit 9–12: liikennevalot, kaistanvaihto, bussit, pysäköinti | P1 | L |
| 9.6 | Tunnit 13–15: maantie, liittyminen, ohittaminen, itsenäinen ajo | P1 | L |
| 9.7 | Etenemisen lukitukset ja mahdollisuus ohittaa tunti | P1 | S |
| 9.8 | Opettajan ääni suomeksi, tekstitys aina mukana | P1 | M |
| 9.9 | Tunti 16: moottoritie | P2 | M |
| 9.10 | EAS-perusteet lyhyinä tietoiskuina tuntien välissä | P2 | M |

### E10 Skenaariot

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 10.1 | Skenaariovalikko ja suodatus aiheen ja osa-alueen mukaan | P0 | S |
| 10.2 | MVP:n 12 skenaariota | P0 | L |
| 10.3 | Erityistehtävät: peruutus suoraan ja kulman ympäri, kääntyminen, tasku- ja ruutupysäköinti | P1 | L |
| 10.4 | Suomi-skenaariopaketti, 20 skenaariota keskustaan, maantielle ja talveen | P1 | XL |
| 10.5 | Parametrisointi: sama tilanne eri liikenteellä, kelillä ja valolla | P1 | M |
| 10.6 | Hylkäyssyiden mukaan kootut harjoituspaketit | P2 | M |
| 10.7 | Skenaarioeditori sisällöntuottajalle | P2 | XL |
| 10.8 | Päivän haaste | P3 | S |

### E11 Koeajo

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 11.1 | Koeajon kulku: aloitus, ajo ohjeiden mukaan, lopputulos | P0 | M |
| 11.2 | Kiinteä 15 minuutin koereitti asuntoalueella | P0 | M |
| 11.3 | Keskeytys vaaratilanteessa ja hylkäys | P0 | S |
| 11.4 | Koereittigeneraattori ajokoeohjeen reittisäännöillä | P1 | L |
| 11.5 | Täysi 45 minuutin koe maantieosuudella | P1 | M |
| 11.6 | Kaksi erityistehtävää osana koetta, yksi peruuttaen | P1 | M |
| 11.7 | Itsenäinen ajo opasteiden mukaan | P1 | M |
| 11.8 | Koehistoria ja valmiusmittari: kolme peräkkäistä hyväksyttyä | P1 | M |
| 11.9 | Ajoonlähtö- ja tekninen tarkastus osana koetta | P2 | S |

### E12 Olosuhteet

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 12.1 | Vuorokaudenaika ja valaistus | P1 | M |
| 12.2 | Sade ja märkä tie | P1 | M |
| 12.3 | Talvi: lumi, jää, polanne ja niiden pito | P1 | L |
| 12.4 | Lumen peittämät tiemerkinnät ja lumivallit näkemäesteinä | P1 | M |
| 12.5 | Katuvalot ja ajovalojen valokeila pimeällä | P1 | M |
| 12.6 | Kelin vaikutus tekoälyliikenteen nopeuteen ja jarrutukseen | P1 | M |
| 12.7 | Sumu ja lumisade | P2 | M |
| 12.8 | Matala aurinko ja häikäisy | P2 | S |
| 12.9 | Kevät ja syksy: sohjo, lehdet, kelirikko | P3 | M |

### E13 Riskientunnistus

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 13.1 | Liukkaan kelin rata: jarrutus eri nopeuksilla, väistö, kaarreajo | P1 | L |
| 13.2 | Pimeällä ajo: valojen vaihto, kohtaaminen, heijastimeton jalankulkija | P1 | L |
| 13.3 | Riskientunnistusklipit pelimaailmasta: reagoi, kun havaitset vaaran | P1 | L |
| 13.4 | Pysähtymismatkan visualisointi nopeuden ja kelin mukaan | P1 | S |
| 13.5 | ABS ja ajonvakautus päälle ja pois vertailua varten | P2 | M |
| 13.6 | Eläinvaara: hirvi hämärässä maantiellä | P2 | M |
| 13.7 | Häiriötekijät: puhelin, matkustajat, väsymys | P2 | M |
| 13.8 | Ohitustilanteen riskit maantiellä | P2 | M |

### E14 Teoria ja teoriakoe

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 14.1 | Kysymysmoottori kolmelle kysymystyypille | P1 | M |
| 14.2 | Monivalintakysymykset, 300 kappaletta | P1 | XL |
| 14.3 | Liikennetilannekuvat pelimaailmasta renderöityinä, 500 kappaletta | P1 | XL |
| 14.4 | Riskientunnistuskysymykset, 50 kappaletta | P1 | L |
| 14.5 | Koetila: 70 kysymystä, 30 minuuttia, osiokohtaiset rajat | P1 | M |
| 14.6 | Selitys ja lakiviite jokaiseen kysymykseen | P1 | L |
| 14.7 | Liikennemerkkiharjoitus | P1 | S |
| 14.8 | Kysymyspankin asiantuntijatarkastus | P1 | L |
| 14.9 | Välikertaus väärin menneille kysymyksille | P2 | M |
| 14.10 | Väärä teoriavastaus ehdottaa vastaavaa ajoskenaariota | P2 | S |

### E15 Edistyminen, tilit ja opettajanäkymä

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 15.1 | Edistymisnäkymä osa-alueittain | P0 | M |
| 15.2 | Suositus seuraavasta harjoituksesta heikoimmalta osa-alueelta | P1 | M |
| 15.3 | Tietosuoja: suostumukset, alaikäiset käyttäjät, tietojen vienti ja poisto | P1 | M |
| 15.4 | Tili ja synkronointi laitteiden välillä | P2 | L |
| 15.5 | Opettajanäkymä jaetulla lukulinkillä | P2 | L |
| 15.6 | Tuntisuunnitelmat opetuslupaopettajalle | P3 | M |
| 15.7 | Saavutukset | P3 | S |

### E16 Käyttöliittymä, laatu ja julkaisu

| ID | Tarina | Prio | Koko |
| --- | --- | --- | --- |
| 16.1 | Päävalikko ja siirtyminen pelitilojen välillä | P0 | M |
| 16.2 | Asetukset: näppäimet, grafiikka, ääni | P0 | M |
| 16.3 | Suorituskykybudjetti ja mittaus kohdelaitteilla | P0 | M |
| 16.4 | Selainyhteensopivuus: Chrome, Edge, Firefox, Safari | P0 | M |
| 16.5 | Viesti pelaajalle: peli ei korvaa ajo-opetusta | P0 | S |
| 16.6 | Virheraportointi | P0 | S |
| 16.7 | Julkaisuputki ja hosting | P0 | S |
| 16.8 | Pelitesti viidellä ajokorttia suorittavalla ennen MVP-julkaisua | P0 | M |
| 16.9 | Ruotsin- ja englanninkielinen käyttöliittymä ja sisältö | P1 | M |
| 16.10 | Saavutettavuus: tekstitys, värinäön huomiointi, näppäinten uudelleenmääritys | P1 | M |
| 16.11 | Evästeetön analytiikka: missä kohdissa pelaajat epäonnistuvat | P1 | M |
| 16.12 | Lakimuutosten seuranta ja sisällön tarkistuspäiväykset | P1 | S |
| 16.13 | Liiketoimintamalli: ilmainen ydin, maksullinen sisältö tai autokoululisenssi | P2 | M |
| 16.14 | Offline-käyttö asennettavana web-sovelluksena | P3 | M |

## Riskit ja avoimet kysymykset

Suurin riski on sääntömoottorin luotettavuus: yksikin väärä hylkäys opettaa väärän säännön ja vie pelaajan luottamuksen.

| Riski | Vaikutus | Hallinta |
| --- | --- | --- |
| Sääntömoottori antaa vääriä virheitä tai jättää oikeita huomaamatta | Peli opettaa väärin | Kaksi testiskenaariota per sääntö, liikenneopettajan kalibrointi, pelaajan "tämä oli väärin" -ilmoitus |
| Näppäimistöajo opettaa vääriä tottumuksia | Haittaa oikeassa autossa | Painopiste havainnoinnissa ja päätöksissä; viesti pelaajalle; rattituki |
| Laki muuttuu | Sisältö vanhenee. Ajokorttisääntely muuttui vuonna 2026 useaan kertaan | Säännöt ja kysymykset datana, tarkistuspäiväys, nimetty seurantavastuu |
| Maailman rakentaminen paisuu | MVP ei valmistu | Tieverkko datasta, low poly, yksi alue kerrallaan |
| Kolme peiliä ja liikenne eivät pyöri selaimessa | Kohdelaitteet putoavat pois | Budjetti mitataan vaiheessa 0, peilien tarkkuus ja päivitystiheys säädettäviä |
| Teoriakysymysten laatu | Virheellinen kysymys on pahempi kuin puuttuva | Omat kysymykset, asiantuntijatarkastus, ei kopioita muiden pankeista |
| Markkinointi lupaa liikaa | Maine- ja vastuuriski | Ei väitteitä läpäisystä tai opetuksen korvaamisesta |

**Avoimet kysymykset**

- [ ] Kuka on liikenneopettaja-asiantuntija, joka tarkistaa arviointimallin ja kysymykset?
- [ ] Onko tavoite harrasteprojekti, kuluttajatuote vai autokouluille lisensoitava työkalu? Vastaus muuttaa E15:n ja E16:n prioriteetteja.
- [ ] Millä lisenssillä Väyläviraston liikennemerkkikuvia saa käyttää, vai piirretäänkö merkit itse?
- [ ] Tarvitaanko manuaalivaihteet aiemmin? Automaatilla suoritettu ajokoe tuo korttiin automaattirajoituksen, joten osa kohderyhmästä harjoittelee manuaalilla. Rajoituksen nykytila on tarkistettava.
- [ ] Mitä kilpailevat teoriasovellukset ja autokoulujen simulaattorit jo tarjoavat, ja riittääkö ajokoetyylinen arviointi erottautumiseen?
- [ ] Tavoitellaanko koskaan Traficomin simulaattorivaatimusten täyttämistä? Kuljettajaopetusmääräys on luettava ennen päätöstä.
- [ ] EAS:n ja ajo-opetuksen tuntimäärät ja lakiviitteet varmistettava Finlexistä.

**Lähteet**

- [Traficom: Driving examination](https://traficom.fi/en/drivers-and-vehicles/driving-licenses/driving-examination): teoriakokeen ja ajokokeen rakenne
- [Traficom: Ajokoeohje, voimaan 1.7.2026](https://traficom.fi/files/media/file/Ajokoeohje_1.7.2026.pdf): reittivaatimukset, tehtävät, arviointi, hylkäys
- [Traficom: lokakuussa 2026 voimaan tulevat muutokset](https://traficom.fi/en/news/planning-obtain-driving-licence-take-note-these-changes-entering-force-october): RTK 12 tuntia, simulaattorirajaus
- [Traficom: ajokorttilain uudistus](https://www.traficom.fi/en/news/driving-licence-act-reform-stricter-conditions-age-exception-permits-and-new-restrictions-underage-drivers): alaikäisen yöajokielto
