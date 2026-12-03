import type { TheoryQuestion } from './theory'

const passenger = {driveId:'koivula-stop-passenger', driveGoal:'Valitse Kauppakadulta paikka, jossa matkustaja voi poistua turvallisesti.'}
const shop = {driveId:'koivula-park-shopping', driveGoal:'Etsi kauppakäynnille sallittu reunapaikka Kauppakadun merkkien perusteella.'}
const crosswalk = {driveId:'koivula-parking-crosswalk', driveGoal:'Arvioi auton etuosan ja suojatien reunan väli ennen pysäköimistä.'}
const junction = {driveId:'koivula-parking-junction', driveGoal:'Valitse paikka T-risteyksen lähellä ja tarkista etäisyys uusinnasta.'}
const disc = {driveId:'koivula-parking-disc', driveGoal:'Pysäköi lisäkilvellä merkitylle paikalle ja aseta pysäköintikiekko.'}
const square = {driveId:'koivula-parking-square', driveGoal:'Aja etuperin ruutuun ja tarkista koko auton sijainti.'}
const angled = {driveId:'koivula-parking-angled', driveGoal:'Seuraa vinoruudun viivoja ja suorista auto ruudun suuntaan.'}
const parallel = {driveId:'koivula-parking-parallel', driveGoal:'Tarkista tila takana ja peruuta kadun varressa olevaan taskuun.'}
const exit = {driveId:'course-safe-exit', driveGoal:'Varmista auton paikallaan pysyminen ja tarkista pyöräliikenne ennen oven avaamista.'}

export const parkingQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...passenger, id:'pysakointi-matkustaja', section:'2 § ja liite 3.3, C38',
    prompt:'Matkustaja on kyydissä ja valmis nousemaan pois. Kadun reunassa vaikuttaa C38, ja siinä on turvallista pysähtyä. Miten voit jättää matkustajan?',
    choices:[
      'Jätän hänet seuraavaan pysäköintiruutuun, sillä C38 kieltää myös lyhyen pysähdyksen.',
      'Pysähdyn siksi lyhyeksi ajaksi, jonka kyydistä poistuminen vaatii.',
      'Voin jäädä samaan paikkaan odottamaan hänen paluutaan.',
    ],
    correct:1, explanation:'Välitön kyydistä jättäminen on pysäyttämistä. C38 kieltää pysäköinnin.',
  },
  {
    kind:'text', ...passenger, id:'pysakointi-odotus', section:'2 § ja liite 3.3, C38',
    prompt:'Odotat autossa ystävääsi, joka on vielä ravintolassa tilaamassa jälkiruokaa. Paikalla on C38. Mikä ratkaisee, saatko jäädä odottamaan?',
    choices:[
      'Se, pysytkö itse ratin takana.',
      'Se, jätätkö moottorin käyntiin.',
      'Se, että kyse on odottamisesta ja siten pysäköinnistä.',
    ],
    correct:2, explanation:'Ystävän aterian päättymisen odottaminen ei kuulu kyytiin nousemisen vaatimaan lyhyeen pysähdykseen.',
  },
  {
    kind:'text', ...shop, id:'pysakointi-ostos', section:'2 § ja liite 3.3, C38',
    prompt:'Kaupan edustalla on pysäköintikielto. Aiot hakea valmiiksi maksetun kahvin tiskiltä. Vieressäsi istuu matkustaja. Minne jätät auton?',
    choices:[
      'Paikkaan, jossa pysäköinti on sallittu.',
      'Kiellon kohdalle, kunhan matkustaja jää autoon.',
      'Kiellon kohdalle, jos palaan kahdessa minuutissa.',
    ],
    correct:0, explanation:'Kaupassa asiointi on pysäköintiä asioinnin lyhyydestä ja autossa istuvasta matkustajasta riippumatta.',
  },
  {
    kind:'text', ...passenger, id:'pysakointi-punaristi', section:'liite 3.3, C37',
    prompt:'Kauppakadun oikealla puolella on sininen pyöreä merkki, jossa on punainen vinoristi. Matkustaja pyytää jättämään hänet heti merkin jälkeen. Miten toimit?',
    choices:[
      'Pysähdyn, jos matkustaja lupaa olla avaamatta tavaratilaa.',
      'Jatkan sellaiseen paikkaan, jossa saan pysähtyä matkustajan jättämistä varten.',
      'Pysähdyn, jos kytken hätävilkut poistumisen ajaksi.',
    ],
    correct:1, explanation:'C37 kieltää vapaaehtoisen pysäyttämisen tällä puolella katua. Matkustajan nopea poistuminen tai hätävilkkujen käyttö ei muuta kieltoa.',
  },
  {
    kind:'text', ...passenger, id:'pysakointi-pakollinen', section:'37 § ja liite 3.3, C37',
    prompt:'Edellä ajava jono pysähtyy C37-merkin jälkeen. Mitä teet omalla kaistallasi?',
    choices:[
      'Minun on vaihdettava kaistaa, koska pysähtymiskielto koskee myös liikenteen pakottamaa pysähdystä.',
      'Kytken hätävilkut, koska vain silloin pysähtyminen kiellon kohdalla on sallittu.',
      'Pysähdyn liikenteen vaatimalla tavalla ja jätän välin edellä olevaan.',
    ],
    correct:2, explanation:'Liikenteen pakottama pysähtyminen on sallittua. Merkin kohdalla jonottava ajoneuvo ei ole valinnut paikkaa vapaaehtoiseen pysähdykseen.',
  },
  {
    kind:'text', ...shop, id:'pysakointi-vaikutuspuoli', section:'liite 3.3, C38',
    prompt:'Vastakkaisella reunalla on C38 kulkusuunnassaan. Mitä pelkästään tuo merkki kertoo oman reunasi pysäköinnistä?',
    choices:[
      'Merkki koskee sitä tien puolta, jolle se on asetettu.',
      'Merkki kieltää pysäköinnin molemmilla reunoilla seuraavaan risteykseen.',
      'Merkki sallii minun reunallani vain matkustajan jättämisen.',
    ],
    correct:0, explanation:'Tavallinen C38 koskee merkin puoleista tien reunaa. Oman reunan merkit ja yleiset pysäköintisäännöt on tarkistettava erikseen.',
  },
  {
    kind:'text', ...shop, id:'pysakointi-e2', section:'liite 3.3, C38 ja liite 3.5, E2',
    prompt:'Ensin ohitat C38-merkin. Sen jälkeen oikealla alkaa E2-merkillä osoitettu pysäköintipaikka. Missä voit pysäköidä kauppakäynnille, kun muita rajoituksia ei ole?',
    choices:[
      'Missä tahansa näiden kahden merkin välillä.',
      'E2-merkillä osoitetulla pysäköintipaikalla.',
      'Vasta E2-merkkiä seuraavan kadunristeyksen jälkeen.',
    ],
    correct:1, explanation:'Merkitty pysäköintipaikka päättää edeltävän C38-kiellon vaikutuksen. Aja auto kokonaan paikalle.',
  },
  {
    kind:'text', ...crosswalk, id:'pysakointi-etupuskuri', section:'37 §',
    prompt:'Auton eturenkaista on suojatiehen 5,2 metriä. Etupuskuri on 0,8 metriä renkaita lähempänä ensimmäistä raitaa. Saatko jättää auton tähän ennen suojatietä?',
    choices:[
      'Saan, sillä eturenkaat ovat yli viiden metrin päässä.',
      'Saan, jos auton sivupeilit eivät peitä jalankulkijaa.',
      'En. Puskurista jää vain 4,4 metriä.',
    ],
    correct:2, explanation:'Koko auton on jäätävä vaaditun etäisyyden päähän. Tässä ratkaisee etupuskuri.',
  },
  {
    kind:'text', ...crosswalk, id:'pysakointi-jalkipuoli', section:'37 §',
    prompt:'Olet ajanut kokonaan suojatien yli. Haluat pysäköidä kaksi metriä sen jälkeen oikeaan reunaan. Katuosuudella ei ole risteystä, muita kieltoja, vaaraa eikä haittaa. Mitä suojatien sääntö merkitsee tässä?',
    choices:[
      'Suojatien viiden metrin kielto koskee lähestymispuolta.',
      'Viisi metriä on jätettävä myös suojatien jälkeen.',
      'Kaksi metriä riittää vain, jos jätän hätävilkut päälle.',
    ],
    correct:0, explanation:'Ennen suojatietä jätetään vapaata tilaa, jotta lähestyvä kuljettaja voi havaita jalankulkijan. Kysymyksen auto on jo kokonaan ylittänyt suojatien.',
  },
  {
    kind:'text', ...crosswalk, id:'pysakointi-kyydista', section:'37 §',
    prompt:'Pysähtyisit neljä metriä ennen suojatietä jättämään matkustajan. Hän avaisi oven jalkakäytävän puolelle. Miten valitset pysähtymispaikan?',
    choices:[
      'Tämä käy, sillä ovi ei aukea ajoradalle.',
      'Jatkan paikkaan, jossa matkustajan voi jättää turvallisesti ja luvallisesti.',
      'Tämä käy, jos suojatielle ei juuri nyt ole tulossa ketään.',
    ],
    correct:1, explanation:'Viiden metrin kielto ennen suojatietä koskee pysäyttämistäkin. Oven avautumissuunta ei poista näkemäestettä.',
  },
  {
    kind:'text', ...crosswalk, id:'pysakointi-vasen-reuna', section:'36 ja 37 §',
    reading:{title:'Liikenneturva – Pysäköinti suojatien eteen vasemmalle puolelle',url:'https://www.liikenneturva.fi/kysymykset-ja-vastaukset/pysakointi-suojatien-eteen-vasemmalle-puolelle/'},
    prompt:'Taajaman kaksisuuntaisella kadulla harkitset muuten sallittua pysäköintiä vasemmalle. Auto olisi omasta ajosuunnastasi suojatien jälkeen mutta vastakkaisen suunnan liikenteelle kolme metriä ennen suojatietä. Miten toimit?',
    choices:[
      'Pysäköin, koska olen itse jo ylittänyt suojatien.',
      'Pysäköin, jos käännän pyörät reunakiveä kohti.',
      'Valitsen toisen paikan, jotta vastasuunnan lähestymispuoli jää vapaaksi.',
    ],
    correct:2, explanation:'Vasemman reunan pysäköinti ei vapauta suojatien viiden metrin säännöstä. Auto peittäisi näkymää kyseistä reunaa lähestyvältä liikenteeltä.',
  },
  {
    kind:'text', ...junction, id:'pysakointi-jatko', section:'37 §',
    prompt:'T-risteyksessä sivukatu liittyy vasemmalta. Oikealla reunakivi jatkuu suorana. Mistä määrität risteysetäisyyden oikealla?',
    choices:[
      'Sivukadun lähimmän ajoradan reunan ajatellusta jatkosta pääkadun yli.',
      'Oikean puolen ensimmäisestä valaisinpylväästä.',
      'Sivukadun keskiviivan jatkosta.',
    ],
    correct:0, explanation:'Suorakin kadunreuna voi olla risteysalueella. Jatkamalla sivukadun ajoradan reunoja mielessäsi näet, mistä etäisyys mitataan.',
  },
  {
    kind:'text', ...junction, id:'pysakointi-takapuskuri', section:'37 §',
    prompt:'Olet ohittanut risteyksen. Auton perä jäisi neljän metrin päähän risteävän ajoradan lähimmästä reunasta. Saako siihen pysäköidä?',
    choices:[
      'Saa, sillä risteys näkyy enää taustapeilistä.',
      'Ei. Myös risteyksen jälkeen tarvitaan vähintään viisi metriä.',
      'Saa, jos auton etuosa on vähintään viisi metriä reunasta.',
    ],
    correct:1, explanation:'Risteävästä ajoradasta on jätettävä tilaa molemmin puolin. Tässä etäisyyden ratkaisee auton takaosa.',
  },
  {
    kind:'text', ...junction, id:'pysakointi-kahden-ehdon-paikka', section:'37 §',
    prompt:'Paikka on kuusi metriä risteyksen jälkeen, mutta auton keula jäisi kolme metriä ennen seuraavaa suojatietä. Mitä teet?',
    choices:[
      'Pysäköin, sillä ensimmäinen kohtaamani rajoitus täyttyy.',
      'Pysäköin, jos olen jättänyt risteykseen ylimääräisen metrin.',
      'Etsin paikan, jossa etäisyys riittää myös suojatiehen.',
    ],
    correct:2, explanation:'Risteyksen ja suojatien etäisyydet arvioidaan erikseen. Risteyksen puolelle jäävää lisätilaa ei voi vähentää suojatien turvaetäisyydestä.',
  },
  {
    kind:'text', ...junction, id:'pysakointi-risteysalue', section:'37 §',
    prompt:'Pienen sivukadun suu on tyhjä, ja pääkadun vastakkaisella reunalla olisi tilaa autolle suoraan kadunsuun kohdalla. Mitä teet matkustajaa jättäessäsi?',
    choices:[
      'Jatkan risteysalueen ja sitä ympäröivän viiden metrin alueen ulkopuolelle.',
      'Pysähdyn kadunsuun kohdalle, koska en sulje sisäänajoa.',
      'Pysähdyn, kunhan matkustaja nousee heti autosta.',
    ],
    correct:0, explanation:'Risteyksessä vapaaehtoinen pysäyttäminen on kielletty. Kielto koskee myös T-risteyksen läpi jatkuvaa reunaa.',
  },
  {
    kind:'text', ...disc, id:'pysakointi-kaksi-aikaa', section:'40 §',
    prompt:'Saavut henkilöautolla klo 10.17 kiekkopaikalle. Aikarajoitus on voimassa. Mitkä kaksi aikaa hyväksytään alkamisajaksi?',
    choices:[
      '10.00 ja 10.17.',
      '10.17 ja 10.30.',
      '10.30 ja 11.00.',
    ],
    correct:1, explanation:'Voit ilmoittaa todellisen saapumisajan tai lähimmän sitä seuraavan tasa- tai puolitunnin.',
  },
  {
    kind:'text', ...disc, id:'pysakointi-tunninvaihde', section:'40 §',
    prompt:'Saavut klo 13.48 ja käytät puolen tunnin välein merkittyä kiekkoa. Mikä asetus vastaa sallittua pyöristystä?',
    choices:[
      '13.30.',
      '14.30.',
      '14.00.',
    ],
    correct:2, explanation:'Saapumista seuraava tasatunti on 14.00. Edellinen puolitunti oli ennen saapumista.',
  },
  {
    kind:'text', ...disc, id:'pysakointi-paattyminen', section:'40 § ja liite 3.8, H19',
    prompt:'Saavut klo 9.11. H19-lisäkilvessä lukee 30 min eikä siinä ole kellonaikoja. Ilmoitat tarkan saapumisajan. Milloin sallittu pysäköintiaika päättyy?',
    choices:[
      'Klo 10.00.',
      'Klo 9.41.',
      'Klo 10.11.',
    ],
    correct:0, explanation:'Aikarajoitus lasketaan tässä klo 9.30 alkaen. Siksi 30 minuutin määräaika päättyy klo 10.00 myös tarkkaa saapumisaikaa käytettäessä.',
  },
  {
    kind:'text', ...disc, id:'pysakointi-vain-iltana', section:'40 §',
    prompt:'Lisäkilven mukaan saapumisaika on ilmoitettava arkisin klo 8–17. Pysäköit tavallisena tiistaina klo 18 ja poistut klo 19. Mitä velvollisuutta tämä lisäkilpi aiheuttaa käynnillesi?',
    choices:[
      'Kiekkoon asetetaan seuraavan aamun klo 8.',
      'Alkamisaikaa ei tarvitse ilmoittaa tämän käynnin ajaksi.',
      'Kiekkoon asetetaan klo 17.',
    ],
    correct:1, explanation:'Koko pysäköinti ajoittuu velvollisuuden voimassaolon ulkopuolelle.',
  },
  {
    kind:'text', ...disc, id:'pysakointi-ennen-voimassaoloa', section:'40 § ja liite 3.8, H19',
    prompt:'Saavut tavallisena maanantaina klo 7.42 ja aiot viipyä klo 8:n jälkeen. Paikka on rajoitettu arkisin klo 8–18 kahteen tuntiin. Mitkä ovat sallittu pyöristetty alkamisaika ja viimeinen lähtöaika?',
    choices:[
      '7.30 ja 9.30.',
      '8.30 ja 10.30.',
      '8.00 ja 10.00.',
    ],
    correct:2, explanation:'Alkamisaika merkitään myös ennen rajoituksen alkua saavuttaessa, jos auto jää paikalle rajoituksen ajaksi. Tässä kaksi tuntia lasketaan klo 8:sta.',
  },
  {
    kind:'text', ...disc, id:'pysakointi-siirretty-kiekko', section:'40 § ja liite 3.8, H19',
    prompt:'Käyntisi venyy. Palaat autolle ennen määräajan loppua ja haluaisit jatkaa samalla paikalla siirtämällä kiekkoa tunnin eteenpäin. Miten toimit?',
    choices:[
      'Päätän pysäköinnin määräajassa.',
      'Siirrän kiekkoa, koska en ole vielä ylittänyt määräaikaa.',
      'Siirrän kiekkoa, kunhan istun ensin kuljettajan paikalle.',
    ],
    correct:0, explanation:'Kiekko ilmoittaa tämän pysäköinnin alkamisajan. Uusi lukema ei aloita uutta pysäköintiä auton pysyessä paikallaan.',
  },
  {
    kind:'text', ...disc, id:'pysakointi-nakyy', section:'40 §',
    prompt:'Olet merkinnyt oikean saapumisajan paperille, mutta lappu putoaa etuistuimelle tekstipuoli alaspäin. Mitä teet ennen autolta lähtemistä?',
    choices:[
      'Jätän lapun paikalleen, koska aika on oikein.',
      'Asetan merkinnän niin, että saapumisaika on selvästi havaittavissa ulkoa.',
      'Kirjoitan saman ajan itselleni puhelimeen.',
    ],
    correct:1, explanation:'H19-paikalla velvollisuus on ilmoittaa alkamisaika selkeästi havaittavalla tavalla. Muistiin tallennettu tai piilossa oleva aika ei täytä tarkoitusta.',
  },
  {
    kind:'text', ...square, id:'pysakointi-paikan-rajat', section:'38 §',
    prompt:'Ruutu on merkitty liikenteenohjauslaitteella. Kaikki renkaat ovat viivojen sisällä, mutta auton takakulma ulottuu ruudun ulkopuolelle. Miten päätät pysäköinnin?',
    choices:[
      'Varmistan vain, että viiva näkyy sivupeilistä.',
      'Jätän auton siihen, jos viereinen ruutu on tyhjä.',
      'Korjaan asentoa niin, että koko auto mahtuu paikkaan.',
    ],
    correct:2, explanation:'Pysäköidyn ajoneuvon tulee mahtua kokonaan sille osoitettuun paikkaan. Myös korin kulmat kuuluvat autoon.',
  },
  {
    kind:'text', ...angled, id:'pysakointi-vinoruutu', section:'36 ja 38 §',
    prompt:'Vinoruudut on osoitettu valkoisin viivoin. Jos jätät auton kadun suuntaisesti, sen etuosa ulottuu seuraavaan ruutuun. Miten sijoitat auton?',
    choices:[
      'Suoristan auton vinoruudun mukaisesti kokonaan yhden paikan sisään.',
      'Jätän auton kadun suuntaisesti, koska se on aina pakollinen suunta.',
      'Valitsen suunnan vain sen mukaan, kummalta puolelta aion poistua.',
    ],
    correct:0, explanation:'Merkityn paikan rajat määräävät tässä auton sijoituksen. Kadun suuntainen auto jäisi osittain ruudun ulkopuolelle.',
  },
  {
    kind:'text', ...parallel, id:'pysakointi-tila-peruutettaessa', section:'34 §',
    prompt:'Peruutat taskuun. Matala este katosi näkyvistä, etkä enää pysty arvioimaan tilaa takana. Miten jatkat?',
    choices:[
      'Peruutan, kunnes pysäköintitutkan ääni muuttuu jatkuvaksi.',
      'Keskeytän liikkeen ja varmistan vapaan tilan ennen jatkamista.',
      'Luotan siihen, että vieressä kävelevä varoittaa osumasta.',
    ],
    correct:1, explanation:'Peruuttaja vastaa liikkeensä turvallisuudesta. Epävarma tila tarkistetaan pysähdyksissä.',
  },
  {
    kind:'text', ...parallel, id:'pysakointi-keulan-kaari', section:'34 §',
    prompt:'Peruutat kadun oikealla puolella olevaan taskuun ja käännät rattia oikealle. Vasemmalta lähestyy pyöräilijä autosi rinnalle. Mitä seuraat auton perän lisäksi?',
    choices:[
      'Vain oikean takapyörän etäisyyttä reunakivestä.',
      'Ainoastaan peruutuskameran keskellä näkyvää aluetta.',
      'Vasemmalle heilahtavan keulan ja pyöräilijän väliä.',
    ],
    correct:2, explanation:'Oikealle peruutettaessa auton etuosa siirtyy vasemmalle. Turvallinen peruutus edellyttää tilaa myös tälle liikkeelle.',
  },
  {
    kind:'text', ...shop, id:'pysakointi-pihaliittyma', section:'38 §',
    prompt:'Kadun reunassa olisi tila kauppakäynnille, mutta auto jäisi talon ajoliittymän eteen ja estäisi pihasta lähdön. Kieltomerkkiä ei näy. Miten toimit?',
    choices:[
      'Valitsen toisen paikan.',
      'Pysäköin, jos jätän puhelinnumeroni ikkunaan.',
      'Pysäköin, jos pihalla ei juuri nyt ole liikkuvaa autoa.',
    ],
    correct:0, explanation:'Ajoliittymä on jätettävä vapaaksi. Puhelinnumero tai senhetkinen liikenteen määrä ei avaa tukittua kulkureittiä.',
  },
  {
    kind:'text', ...parallel, id:'pysakointi-naapuri-ulos', section:'38 §',
    prompt:'Taskussa olisi juuri tilaa autollesi, mutta sen eteen pysäköity auto ei enää pääsisi lainkaan pois. Mitä teet?',
    choices:[
      'Jätän autoni siihen, jos puskureiden väliin jää muutama senttimetri.',
      'Valitsen paikan, jossa toinenkin auto pääsee lähtemään.',
      'Pysäköin, jos viivyn vähemmän kuin edellä olevan auton kuljettaja.',
    ],
    correct:1, explanation:'Pysäköinti ei saa estää toisen ajoneuvon kuljettamista pois paikalta. Pelkän kosketuksen välttäminen ei vielä takaa lähtötilaa.',
  },
  {
    kind:'text', ...shop, id:'pysakointi-rinnakkain', section:'38 §',
    prompt:'Kadun oikea reuna on täynnä pysäköityjä henkilöautoja. Kaupan ovi on aivan kohdallasi. Voitko pysäköidä ajoradalle toisen auton rinnalle kaupassa käynnin ajaksi?',
    choices:[
      'Voin, jos vastakkaiselle kaistalle pääsee kiertämään.',
      'Voin, jos jätän auton avaimen matkustajalle.',
      'En. Etsin vapaan, sallitun pysäköintipaikan.',
    ],
    correct:2, explanation:'Reunan suuntaisesti pysäköidyn henkilöauton rinnalle ei saa pysäköidä.',
  },
  {
    kind:'text', ...shop, id:'pysakointi-kadun-puoli', section:'36 §',
    prompt:'Taajaman kaksisuuntaisella kadulla on tilaa vasemmalla. Paikalla ei ole rajoittavia merkkejä tai muita pysäköintikieltoja. Millä ehdolla voit käyttää vasenta reunaa?',
    choices:[
      'Kun pysäyttäminen tai pysäköinti siihen ei vaaranna eikä haittaa liikennettä.',
      'Vain kun myös oikealla on jokin vapaa paikka.',
      'Vain jos katu muuttuu seuraavassa risteyksessä yksisuuntaiseksi.',
    ],
    correct:0, explanation:'Taajamassa vasemman reunan käyttö voi olla sallittua myös kaksisuuntaisella kadulla. Arvioi erityisesti vastakkaisen suunnan liikenne.',
  },
  {
    kind:'text', ...shop, id:'pysakointi-reunakivi', section:'36 §',
    prompt:'Olet pysäköimässä tavalliselle kadunvarsipaikalle, jossa ei ole ruutuja eikä poikkeavaa ohjausta. Miten sijoitat auton?',
    choices:[
      'Jätän auton vinoon niin, että kuljettajan oven saa täysin auki.',
      'Jätän auton tien suuntaisesti mahdollisimman lähelle reunaa.',
      'Asetan oikeat pyörät jalkakäytävälle, jotta ohittajille jää enemmän tilaa.',
    ],
    correct:1, explanation:'Kadun suuntainen, reunaa lähellä oleva auto jättää ajoradalle tilaa muille. Jalkakäytävä on jalankulkua varten.',
  },
  {
    kind:'text', ...exit, id:'pysakointi-ovi-pyorailija', section:'41 §',
    prompt:'Olet pysäköinyt ja pyöräilijä lähestyy takaasi kuljettajan oven vierestä. Milloin avaat oven?',
    choices:[
      'Heti raolleen, jotta pyöräilijä muuttaa ajolinjaansa.',
      'Heti kun olet sammuttanut auton moottorin.',
      'Kun pyöräilijä on ohittanut ja olet tarkistanut tilan uudelleen.',
    ],
    correct:2, explanation:'Oven avaajalla on vastuu tarkistaa sivu ja tausta. Avautuva ovi voi viedä pyöräilijältä koko kulkutilan.',
  },
  {
    kind:'text', ...exit, id:'pysakointi-matkustajan-ovi', section:'41 §',
    prompt:'Oikealla on pyörätie aivan pysähtyneen auton vieressä. Takapenkin matkustaja kurottaa ovenkahvaan. Mitä sanot hänelle?',
    choices:[
      'Odota ja tarkista pyörätien liikenne ennen oven avaamista.',
      'Avaa ovi heti, koska se on jalkakäytävän puolella autoa.',
      'Näytä ensin kättä ikkunasta ja avaa ovi heti perään.',
    ],
    correct:0, explanation:'Myös matkustajan on avattava ovi ja poistuttava turvallisesti. Pientareen puoleinen ovi voi avautua suoraan pyöräliikenteen eteen.',
  },
  {
    kind:'text', ...exit, id:'pysakointi-makeen', section:'41 §',
    prompt:'Olet jättämässä automaattivaihteisen harjoitusauton kaltevalle paikalle. Mittari näyttää nollaa, kun pidät käyttöjarrua pohjassa. Mitä varmistat ennen kuin nouset autosta?',
    choices:[
      'Että takana oleva auto estää tarvittaessa vierimisen.',
      'Että auto pysyy paikallaan myös jalkajarrun vapauttamisen jälkeen.',
      'Että pyörät ovat suorassa, jolloin vaihteen voi jättää vapaalle.',
    ],
    correct:1, explanation:'Pysäköijän on estettävä auton hallitsematon liikkeellelähtö. Harjoitusautossa tähän käytetään seisontajarrua ja P-asentoa.',
  },
  {
    kind:'text', ...square, id:'pysakointi-ostoskeskus', section:'38 §',
    prompt:'Pysäköintialueen kaikki osoitetut autopaikat ovat täynnä. Ruuduston päässä on leveä, merkitsemätön kaistale. Mihin jätät auton?',
    choices:[
      'Kaistaleelle, jos toinen auto jää viereeni.',
      'Kaistaleelle, jos en tuki ajoväylää kokonaan.',
      'Etsin pysäköintiin osoitetun vapaan paikan.',
    ],
    correct:2, explanation:'Pysäköintialueella auto pysäköidään liikenteenohjauslaitteella osoitetulle paikalle. Pelkkä vapaa pinta ei tee kaistaleesta paikkaa.',
  },
  {
    kind:'text', ...parallel, id:'pysakointi-aikomus', section:'48 §',
    prompt:'Lähestyt vapaata taskua oikealla ja aiot siirtyä sivusuunnassa kadun reunaan. Miten kerrot aikeestasi takana ajavalle?',
    choices:[
      'Näytän oikeaa vilkkua ennen sivuttaisliikkeen aloittamista.',
      'Näytän vasenta vilkkua varatakseni tilan keulan liikkeelle.',
      'Sytytän peruutusvalot jo lähestymisen aikana vilkun sijaan.',
    ],
    correct:0, explanation:'Ajoissa annettu suuntamerkki auttaa takana ajavaa ennakoimaan reunaan siirtymisen. Peruutusvalot kertovat myöhemmästä liikesuunnasta.',
  },
]
