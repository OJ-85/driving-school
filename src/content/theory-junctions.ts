import type { TheoryQuestion } from './theory'

type TextQuestion = Extract<TheoryQuestion,{kind:'text'}>

const equalJunction = {driveId:'koivula-right', driveGoal:'Tarkista sivukadut ja päästä oikealta tuleva auto ensin.'}
const yieldJunction = {driveId:'koivula-yield', driveGoal:'Valitse kärkikolmion takaa väli, jossa risteävä liikenne voi jatkaa.'}
const snowbankJunction = {driveId:'koivula-snowbank-yield', driveGoal:'Tarkista lumivallin peittämä sivukatu ennen ajolinjojen risteämistä.'}
const stopJunction = {driveId:'koivula-stop', driveGoal:'Pysähdy viivalle ja tarkista näkyvyys ennen liikkeellelähtöä.'}
const priorityRoad = {driveId:'koivula-priority-road', driveGoal:'Seuraa etuajo-oikeuden muuttumista kahden risteyksen välillä.'}
const leftTurn = {driveId:'koivula-left-turn', driveGoal:'Ryhmittäydy vasemmalle ja ajoita käännös vastaantulevan liikenteen mukaan.'}
const cycleCrossing = {driveId:'koivula-cycle-turn', driveGoal:'Tarkista pyörätie ennen kuin käännät auton sen yli.'}
const crosswalk = {driveId:'koivula-pedestrian', driveGoal:'Sovita lähestyminen kävelijän liikkeeseen ja jätä suojatie vapaaksi.'}
const screenedCrosswalk = {driveId:'koivula-stopped-at-crossing', driveGoal:'Pysähdy suojatien eteen pysähtyneen pakettiauton rinnalle ja tarkista katve.'}
const duskCrosswalk = {driveId:'koivula-pedestrian-dusk', driveGoal:'Hae hämärässä katseella suojatien molemmat päät ja sovita nopeutesi näkyvyyteen.'}
const schoolZone = {driveId:'koivula-school-zone', driveGoal:'Seuraa lasten liikkeitä ja valitse nopeus, josta ehdit pysähtyä.'}
const roundaboutReading = {title:'Liikenneturva · Aja oikein liikenneympyrässä',url:'https://www.liikenneturva.fi/ajankohtaista/aja-oikein-liikenneympyrassa/'}
const thirdExit = {driveId:'koivula-roundabout-third',driveGoal:'Liity vapaaseen väliin ja ajoita oikea vilkku kolmatta poistumishaaraa varten.',reading:roundaboutReading}
const roundabout = {reading:roundaboutReading,driveId:'koivula-roundabout', driveGoal:'Harjoittele erikseen ympyrään liittymistä ja sieltä poistumista.'}
const firstExit = {reading:roundaboutReading,driveId:'koivula-roundabout-first', driveGoal:'Ilmoita ensimmäisestä poistumisesta riittävän aikaisin.'}
const curbDeparture = {driveId:'koivula-departure', driveGoal:'Tarkista muu liikenne ja valitse turvallinen väli liikkeellelähtöön.'}

export const junctionQuestions: TextQuestion[] = [
  {
    kind:'text', ...equalJunction, id:'risteys-leveys', section:'24 §',
    prompt:'Tavallinen sivukatu liittyy oikealta leveään katuusi. Risteyksessä ei ole valoja eikä etuajo-oikeutta osoittavia merkkejä. Mikä ratkaisee ajojärjestyksen?',
    choices:[
      'Väistän oikealta lähestyvää ajoneuvoa.',
      'Leveämmällä kadulla ajava saa mennä ensin.',
      'Ensin risteyksen reunalle ehtinyt saa mennä ensin.',
    ],
    correct:0, explanation:'Katujen leveysero ei anna etuajo-oikeutta. Tässä risteyksessä ratkaisee tulosuunta.',
  },
  {
    kind:'text', ...equalJunction, id:'risteys-t-haara', section:'24 §',
    prompt:'Ajat suoraan T-risteyksessä. Oikealta tuleva katu päättyy risteykseen. Sieltä lähestyvä auto aikoo kääntyä eteesi. Kadut ovat tasa-arvoisia. Miten toimit?',
    choices:[
      'Ajan ensin, koska oma katuni jatkuu suoraan.',
      'Annan oikealta tulevan kääntyä ensin.',
      'Edellytän oikealta tulevalta pysähdystä, koska hänen katunsa päättyy.',
    ],
    correct:1, explanation:'T-risteyksen muoto ei tee päättyvästä kadusta väistämisvelvollista. Oikealta tulevan auton reitti risteää omasi kanssa.',
  },
  {
    kind:'text', ...yieldJunction, id:'risteys-kolmio-vasen', section:'liite 3.2, B5',
    prompt:'Tulet kärkikolmion takaa. Risteävää katua vasemmalta tuleva auto jatkaa suoraan. Mitä teet?',
    choices:[
      'Ajan ensin, sillä olen toisen auton oikealla puolella.',
      'Odotan vain, jos vasemmalta tuleva näyttää vilkkua.',
      'Jätän vasemmalta tulevalle tilaa ja odotan tarvittaessa.',
    ],
    correct:2, explanation:'Kärkikolmio velvoittaa väistämään risteävän tien liikennettä myös vasemmalta.',
  },
  {
    kind:'text', ...yieldJunction, id:'risteys-kolmio-vapaa', section:'liite 3.2, B5',
    prompt:'Näet kärkikolmion takaa molemmat sivukadut hyvin. Risteys ja ylityspaikat ovat vapaita. Miten voit edetä?',
    choices:[
      'Voin jatkaa tilanteeseen sopivalla nopeudella.',
      'Jokaisen auton on pysähdyttävä aina merkin kohdalle.',
      'Voin nostaa nopeutta jo ennen sivukatujen tarkastamista.',
    ],
    correct:0, explanation:'Kärkikolmio asettaa väistämisvelvollisuuden. Kun väistettävää ei ole ja näkyvyys riittää, pysähdystä ei edellytetä.',
  },
  {
    kind:'text', ...stopJunction, id:'risteys-stop-viiva', section:'liite 3.2, B6',
    prompt:'STOP-merkki on useita metrejä ennen maalattua pysäytysviivaa. Missä auton on pysähdyttävä?',
    choices:[
      'Ainoastaan liikennemerkin vieressä.',
      'Pysäytysviivan kohdalla.',
      'Ensimmäisessä kohdassa, jossa näen sivukadulle, vaikka ohittaisin viivan.',
    ],
    correct:1, explanation:'Pysäytysviiva määrää pysähdyksen paikan. Tarkista sen jälkeen, pääsetkö risteykseen turvallisesti.',
  },
  {
    kind:'text', ...stopJunction, id:'risteys-stop-ei-viivaa', section:'liite 3.2, B6',
    prompt:'Lähestyt tavallista katuristeystä, jossa on STOP-merkki mutta ei pysäytysviivaa. Minkä paikan valitset pysähdykseen?',
    choices:[
      'Aina merkin kohdan riippumatta siitä, mitä siitä näkee.',
      'Vasta risteävän tien keskikohdan, jotta näen molemmat suunnat.',
      'Juuri ennen risteystä kohdan, josta näen hyvin risteävälle tielle.',
    ],
    correct:2, explanation:'Kun viivaa ei ole, pysähdy ennen risteystä ja valitse paikka risteävän liikenteen näkyvyyden perusteella.',
  },
  {
    kind:'text', ...stopJunction, id:'risteys-stop-jono', section:'liite 3.2, B6',
    prompt:'Odotit paikallasi STOP-risteyksessä autonmitan päässä pysäytysviivasta. Edessäsi ollut auto lähti. Mitä sinun pitää vielä tehdä?',
    choices:[
      'Pysäytän oman autoni viivan kohdalle ja arvioin vapaan välin.',
      'Seuraan edellistä autoa viivan yli pysähtymättä.',
      'Pysähdyn viivalle vain, jos sivukadulta näkyy ajoneuvo.',
    ],
    correct:0, explanation:'Edellisen auton pysähdys tai jonossa odottaminen ennen viivaa ei täytä oman ajoneuvosi pysäyttämisvelvollisuutta viivalla.',
  },
  {
    kind:'text', ...priorityRoad, id:'risteys-etuajo-paattyy', section:'24 § ja liite 3.2, B2',
    prompt:'Ohitit etuajo-oikeutetun tien päättymismerkin. Seuraava tavallinen risteys on merkitön. Oikealta tulee auto. Kumman on väistettävä?',
    choices:[
      'Oikealta tulevan, koska ajoin aiemmin etuajo-oikeutettua tietä.',
      'Minun, koska risteys on nyt tasa-arvoinen.',
      'Sen, jonka kadulla on alempi nopeusrajoitus.',
    ],
    correct:1, explanation:'Päättymismerkin jälkeen aiempi etuajo-oikeus ei jatku. Seuraavassa kuvatussa risteyksessä sovelletaan oikealta tulevan väistämistä.',
  },
  {
    kind:'text', ...yieldJunction, id:'risteys-osoita', section:'25 §',
    prompt:'Risteävää tietä ajava lähestyy ja sinun pitää väistää. Miten teet aikomuksesi hänelle ajoissa selväksi?',
    choices:[
      'Jatkan muuttumattomalla nopeudella mahdollisimman lähelle.',
      'Väläytän ajovaloja ja jatkan suoraan hidastamatta.',
      'Vähennän nopeutta selvästi tai pysähdyn.',
    ],
    correct:2, explanation:'Ajoissa näkyvä hidastaminen tai pysähtyminen kertoo muille, että olet antamassa tietä.',
  },
  {
    kind:'text', ...snowbankJunction, id:'risteys-katve', section:'5 ja 25 §',
    prompt:'Kärkikolmion luona lumivalli peittää vasemman sivukadun. Oikea puoli on vapaa. Miten etenet?',
    choices:[
      'Hidastan niin, että voin tarkistaa myös vasemman suunnan ja väistää.',
      'Päätän välin oikean puolen perusteella ja kiihdytän.',
      'Luotan peilissä näkyvään takana ajavaan ja seuraan hänen merkkiään.',
    ],
    correct:0, explanation:'Näkemäeste kasvattaa aikaa, jonka tarvitset tilanteen varmistamiseen. Säilytä mahdollisuus pysähtyä ennen risteävän liikenteen ajolinjaa.',
  },
  {
    kind:'text', ...equalJunction, id:'risteys-ruuhka', section:'28 §',
    prompt:'Vastapäisen kadun jono seisoo heti risteyksen jälkeen. Autosi jäisi poikittaisen liikenteen eteen, vaikka saisit nyt muuten ajaa. Mitä teet?',
    choices:[
      'Ajan keskelle risteystä varaamaan paikan jonosta.',
      'Odotan ennen risteystä, kunnes sen toisella puolella on tilaa.',
      'Ajan poikittaisen kaistan päälle ja näytän hätävilkkua.',
    ],
    correct:1, explanation:'Arvioi myös poistumistila. Risteävän tien liikennettä ei saa tukkia ajamalla ruuhkassa risteykseen.',
  },
  {
    kind:'text', ...curbDeparture, id:'risteys-piha', section:'24 §',
    prompt:'Ajan pysäköintialueen liittymästä kadulle. Vasemmalta lähestyy auto eikä liittymässä ole kärkikolmiota. Kumpi odottaa?',
    choices:[
      'Kadulla ajava odottaa, koska tulen hänen oikealtaan.',
      'Se odottaa, jonka nopeusrajoitus on pienempi.',
      'Minä odotan pysäköintialueelta tulevana.',
    ],
    correct:2, explanation:'Pysäköintialueelta tielle tulevan on väistettävä tien liikennettä. Erillistä väistämismerkkiä ei tähän tarvita.',
  },
  {
    kind:'text', ...leftTurn, id:'kaannos-vastaan', section:'24 §',
    prompt:'Olet kääntymässä vasemmalle. Vastapäätä tuleva auto jatkaa suoraan, ja ajolinjanne leikkaavat. Valoja tai väistämismerkkejä ei ole. Mitä teet?',
    choices:[
      'Odotan väliä, jossa vastaantulija voi jatkaa esteettä.',
      'Käännyn edestä, jos oma vilkkuni oli päällä ensin.',
      'Käännyn ensin, koska vastaantulija on jo hidastanut risteystä varten.',
    ],
    correct:0, explanation:'Vasemmalle kääntyvä väistää vastaantulevaa liikennettä. Vilkun käyttö tai vastaantulijan varovainen nopeus ei siirrä väistämisvelvollisuutta.',
  },
  {
    kind:'text', ...leftTurn, id:'kaannos-ryhmitys-vasen', section:'21 §',
    prompt:'Tavallisella kaksisuuntaisella kadulla on yksi kaista kumpaankin suuntaan ja keskiviiva. Miten ryhmityt vasempaan käännökseen?',
    choices:[
      'Siirryn keskiviivan yli vastaantulijoiden kaistalle.',
      'Siirryn hyvissä ajoin lähelle keskiviivaa omalle puolelleni.',
      'Ryhmityn oikeaan reunaan, jotta voin ottaa vauhtia käännökseen.',
    ],
    correct:1, explanation:'Vasemman käännöksen lähtöpaikka on keskiviivan oikealla puolella. Tarkista muu liikenne ennen siirtymistä.',
  },
  {
    kind:'text', ...leftTurn, id:'kaannos-yksisuuntainen', section:'21 §',
    prompt:'Yksisuuntaisella kadulla ei ole ryhmitysnuolia tai poikkeavia liikennemerkkejä. Mistä henkilöauto lähtee kääntymään vasemmalle?',
    choices:[
      'Ajoradan keskeltä kuten kaksisuuntaisella kadulla.',
      'Oikeasta reunasta riippumatta kääntymissuunnasta.',
      'Ajoradan vasemmasta reunasta.',
    ],
    correct:2, explanation:'Yksisuuntaisella ajoradalla vasen reuna on vasemmalle kääntyvän ryhmittymispaikka. Siirry sinne ajoissa ja turvallisesti.',
  },
  {
    kind:'text', ...cycleCrossing, id:'kaannos-oikea-reuna', section:'21 §',
    prompt:'Käännyt oikealle tavallisella kadulla. Kaistanuolia, pyöräkaistaa tai muita ryhmittymistä muuttavia järjestelyjä ei ole. Miten sijoitat auton?',
    choices:[
      'Ryhmittäydyn hyvissä ajoin ajoradan oikeaan reunaan.',
      'Ryhmittäydyn keskiviivan tuntumaan ja koukkaan oikealle.',
      'Pysyn keskellä risteystä, kunnes näen poistumiskaistan.',
    ],
    correct:0, explanation:'Oikealle kääntyvän paikka on ennen risteystä ajoradan oikeassa reunassa. Tarkista myös rinnalle mahdollisesti tulevat liikkujat.',
  },
  {
    kind:'text', ...leftTurn, id:'kaannos-kaistanvalinta', section:'22 §',
    prompt:'Käännyt kadulle, jolla on kaksi ajokaistaa sinun ajosuuntaasi. Liikennemerkit ja tiemerkinnät eivät ohjaa valintaa. Miten päätät poistumiskaistan?',
    choices:[
      'Saan valita kumman tahansa myös pakottamalla vieressä ajavan väistämään.',
      'Voin valita sopivan kaistan ottaen muun liikenteen huomioon.',
      'Minun on aina valittava vasen kaista riippumatta muusta liikenteestä.',
    ],
    correct:1, explanation:'Usean samansuuntaisen kaistan tilanteessa laki sallii sopivan kaistan valinnan. Valinnan turvallisuus riippuu myös muiden ajolinjoista.',
  },
  {
    kind:'text', ...cycleCrossing, id:'kaannos-pyora', section:'24 §',
    prompt:'Käännyt oikealle ja samaan suuntaan pyörätietä ajava pyöräilijä jatkaa suoraan uuden ajosuuntasi yli. Miten ajat?',
    choices:[
      'Käännyn ensin, koska ajan autolla ajoradalla.',
      'Käännyn pyöräilijän eteen, kunhan näytän vilkkua.',
      'Annan pyöräilijän jatkaa ennen kuin ylitän hänen ajolinjansa.',
    ],
    correct:2, explanation:'Kääntyvän auton kuljettaja väistää risteävää tietä ylittävää pyöräilijää. Tarkista oikea puoli myös juuri ennen käännöstä.',
  },
  {
    kind:'text', ...crosswalk, id:'kaannos-jalankulkija', section:'24 §',
    prompt:'Käännyt sivukadulle, jonka ajorataa jalankulkija on ylittämässä risteyksessä. Suojatietä ei ole merkitty. Mikä on velvollisuutesi?',
    choices:[
      'Väistän jalankulkijaa kääntyvänä kuljettajana.',
      'Väistän vain, jos jalankulkijan kohdalla on suojatie.',
      'Jatkan jalankulkijan eteen, jos olen aloittanut käännöksen.',
    ],
    correct:0, explanation:'Kääntyvällä on väistämisvelvollisuus risteävää tietä ylittävään jalankulkijaan nähden myös ilman suojatiemerkintää.',
  },
  {
    kind:'text', ...cycleCrossing, id:'kaannos-pihaan', section:'24 §',
    prompt:'Käännyt ajoradalta pihaan. Piennarta suoraan ajava pyöräilijä on saavuttamassa liittymän vierelläsi. Kuka antaa tilaa?',
    choices:[
      'Pyöräilijä antaa tilaa, koska oma reittini päättyy pihaan.',
      'Minä annan pyöräilijän jatkaa ennen kuin käännyn hänen eteensä.',
      'Ensimmäisenä suuntamerkin antanut pääsee ensin.',
    ],
    correct:1, explanation:'Kun poistut kääntyen ajoradalta, väistä myös piennarta käyttävää pyöräilijää. Tarkista auton sivu ja katve.',
  },
  {
    kind:'text', ...leftTurn, id:'kaannos-vilkku', section:'48 §',
    prompt:'Milloin annat suuntamerkin vasemmasta käännöksestä?',
    choices:[
      'Vasta kun auton etupyörät ovat jo kääntyneet.',
      'Vain jos takana on toinen moottoriajoneuvo.',
      'Niin ajoissa, että muut ehtivät ymmärtää aikomukseni, ja pidän sen päällä käännöksen ajan.',
    ],
    correct:2, explanation:'Suuntamerkin tehtävä on kertoa tulevasta liikkeestä. Myös sivulta ja vastaan tulevien pitää voida havaita se ajoissa.',
  },
  {
    kind:'text', ...roundabout, id:'puistoympyra-vapaa-tulo', section:'25 § ja liite 3.2, B5',
    prompt:'Ympyrän tulossa on kärkikolmio. Olet hidastanut, näet kaikki ajolinjasi ylittävät suunnat ja ne ovat vapaat. Pitääkö auton pysähtyä kokonaan ennen ympyrää?',
    choices:[
      'Pitää, koska väistämisviiva tarkoittaa aina pakollista pysäytystä.',
      'Ei tarvitse. Voin jatkaa tilanteeseen sopivalla nopeudella, kun olen varmistanut vapaan välin.',
      'Vain, jos aion poistua toisesta tai kolmannesta liittymästä.',
    ],
    correct:1, explanation:'Kärkikolmio velvoittaa väistämään. Nopeutta vähentämällä voit sekä havainnoida liikenteen että pysähtyä, jos joku lähestyy.',
  },
  {
    kind:'text', ...thirdExit, id:'puistoympyra-kiertosuunta', section:'8 § ja liite 3.4, D2',
    prompt:'Määränpääsi näkyy keskisaarekkeen vasemmalla puolella. Tulossa on sininen merkki, jonka valkoiset nuolet muodostavat kehän. Miten ajat määränpäähäsi?',
    choices:[
      'Käännyn suoraan vasemmalle saarekkeen etupuolelta, jos ketään ei tule vastaan.',
      'Valitsen kiertosuunnan sen mukaan, kummalta puolelta matka on lyhyempi.',
      'Liityn nuolten suuntaan ja kierrän saarekkeen oikealta, kunnes saavutan oman poistumistieni.',
    ],
    correct:2, explanation:'D2 määrää kiertosuunnan. Vasemmalla sijaitseva määränpää saavutetaan tässä ympyrässä kolmannesta poistumisliittymästä.',
  },
  {
    kind:'text', ...firstExit, id:'puistoympyra-toisen-vilkku', section:'4 ja 25 § sekä liite 3.2, B5',
    prompt:'Odotat kolmion takana. Kiertävän auton oikea vilkku palaa, mutta auton ajolinja jatkuu yhä kohti tulokohtaasi. Milloin lähdet?',
    choices:[
      'Kun auton liike ja käytettävissä oleva tila osoittavat, että ehdin liittyä häiritsemättä sitä.',
      'Heti ensimmäisen välähdyksen jälkeen, koska vilkku vahvistaa auton jo poistuneen.',
      'Heti, jos itsekin näytän oikeaa vilkkua ensimmäistä poistumista varten.',
    ],
    correct:0, explanation:'Vilkku kertoo aikeesta. Tarkkaile myös pyörien suuntaa, ajolinjaa ja nopeutta ennen kuin käytät välin.',
  },
  {
    kind:'text', ...thirdExit, id:'puistoympyra-kolmas-vilkku', section:'48 §',
    prompt:'Ajat yksikaistaisessa ympyrässä kolmanteen poistumishaaraan. Milloin oikea vilkku kertoo muille selkeimmin juuri tästä poistumisesta?',
    choices:[
      'Jo tulotiellä, ja annan vilkun olla päällä kaikki kolme haaraa.',
      'Toisen poistumishaaran ohitettuani, hyvissä ajoin ennen kolmatta haaraa.',
      'Vasta kolmannen haaran jälkeen, kun ratti on suorassa.',
    ],
    correct:1, explanation:'Liian aikainen merkki voi saada toisessa haarassa odottavan kuljettajan luulemaan, että poistut jo hänen kohdaltaan.',
  },
  {
    kind:'text', ...roundabout, id:'puistoympyra-suoraan', section:'48 §',
    prompt:'Puistotie jatkuu ympyrän vastakkaiselta puolelta lähes samaan ilmansuuntaan kuin tulokatusi. Mitä merkkiä näytät sieltä poistuessasi?',
    choices:[
      'En mitään, koska kartalta katsottuna reittini jatkuu suoraan.',
      'Vasenta vilkkua, koska ohitan ensimmäisen poistumishaaran.',
      'Oikeaa vilkkua, koska jätän kiertävän ajokaistan.',
    ],
    correct:2, explanation:'Merkinanto liittyy poistumiseen. Myös vastapäiseen haaraan jatkava lähtee kiertotilasta oikealle.',
  },
  {
    kind:'text', ...firstExit, id:'puistoympyra-ulosmenojono', section:'28 §',
    prompt:'Ensimmäinen poistumistie on täynnä seisovia autoja. Jos liittyisit nyt, autosi jäisi poikittain kiertävien ajolinjalle. Miten toimit tulossa?',
    choices:[
      'Odotan ennen kiertotilaa, kunnes voin edetä tukkimatta risteävää liikennettä.',
      'Ajan kiertotilaan varaamaan paikan, koska juuri nyt vasemmalta ei tule autoa.',
      'Ajan keskisaarekkeen reunaan odottamaan, että jonossa vapautuu paikka.',
    ],
    correct:0, explanation:'Tarkista myös poistumissuunnan tila. Hetkellinen aukko vasemmalta tulevassa liikenteessä ei yksin riitä, jos joudut heti pysähtymään muiden tielle.',
  },
  {
    kind:'text', ...roundabout, id:'puistoympyra-vilkku-sammui', section:'48 §',
    prompt:'Aloitit oikean suuntamerkin ennen poistumista. Vilkku palautuu itsestään jo ennen kuin olet ajanut pois kiertotilasta. Mitä teet?',
    choices:[
      'Jätän vilkun pois, koska yksi välähdys riittää aina.',
      'Kytken oikean vilkun uudelleen, jotta merkki näkyy poistumisen ajan.',
      'Korvaan oikean vilkun lyhyellä vasemmalla merkillä.',
    ],
    correct:1, explanation:'Poistumista seuraavien on voitava havaita merkki koko toimenpiteen ajan. Tarkista mittariston ilmaisin, jos vilkku palautuu aikaisin.',
  },
  {
    kind:'text', ...thirdExit, id:'puistoympyra-vauhti', section:'5 ja 25 §',
    prompt:'Kiertävä auto on lähestymässä ja takanasi ajava on lähellä. Miten osoitat ajoissa aikovasi antaa kiertävän auton jatkaa?',
    choices:[
      'Ajan samaa vauhtia väistämisviivalle ja jarrutan vasta aivan sen edessä.',
      'Näytän oikeaa vilkkua jarruttamisen sijasta, vaikka jatkan kolmanteen haaraan.',
      'Kevennän kaasua ja hidastan hyvissä ajoin niin, että tarvittaessa pysähdyn ennen kiertotilaa.',
    ],
    correct:2, explanation:'Ajoissa aloitettu hidastus tekee väistämisaikeesi näkyväksi kiertävälle autolle ja antaa takana ajavalle aikaa reagoida.',
  },
  {
    kind:'text', ...roundabout, id:'ympyra-sisaan', section:'liite 3.2, B5',
    prompt:'Ympyrän tulossa on kärkikolmio. Ympyrässä ajava auto lähestyy juuri sinun liittymääsi. Miten liityt?',
    choices:[
      'Valitsen välin, jossa ympyrässä ajavan ei tarvitse jarruttaa vuokseni.',
      'Ajan ensin, koska tulen ympyrässä ajavan oikealta.',
      'Liityn heti, jos autoni on jo ylittänyt liikennemerkin kohdan.',
    ],
    correct:0, explanation:'Tämän tulosuunnan kärkikolmio määrää sinut väistämään. Arvioi vapaa väli ennen kuin ajat kiertävälle kaistalle.',
  },
  {
    kind:'text', ...firstExit, id:'ympyra-vilkku', section:'48 §',
    prompt:'Aiot poistua liikenneympyrästä heti ensimmäisestä liittymästä. Miten kerrot suunnastasi muille?',
    choices:[
      'Näytän vasenta vilkkua koko ajan sekä sisään että ulos ajaessani.',
      'Näytän oikeaa vilkkua niin ajoissa, että ensimmäinen poistuminen on ennakoitavissa.',
      'Jätän vilkun pois, koska käytän vain lyhyen osan ympyrästä.',
    ],
    correct:1, explanation:'Poistumisesta annetaan suuntamerkki. Ensimmäisen liittymän kohdalla muutoin aikaa merkin havaitsemiseen voi jäädä hyvin vähän.',
  },
  {
    kind:'text', ...roundabout, id:'ympyra-poistumispyora', section:'24 §',
    prompt:'Olet poistumassa liikenneympyrästä. Pyöräilijä ylittää poistumishaaran pyörätien jatketta pitkin. Miten toimit?',
    choices:[
      'Jatkan ensin, koska minulla oli ympyrän sisällä etuajo-oikeus tulijoihin nähden.',
      'Väistän ainoastaan silloin, kun pyöräilijä taluttaa pyöräänsä.',
      'Väistän pyöräilijää myös ympyrästä poistuessani.',
    ],
    correct:2, explanation:'Poistumishaaran ylittävä pyöräilijä on otettava huomioon erikseen. Ympyrään liittyvän ajoneuvon väistämisvelvollisuus on eri tilanne.',
  },
  {
    kind:'text', ...screenedCrosswalk, id:'suojatie-paku-rinnalla', section:'27 §',
    prompt:'Viereisen kaistan pakettiauto seisoo juuri suojatien edessä. Välissänne ei ole suojakoroketta eikä vapaata kaistaa. Kuinka sivuutat auton?',
    choices:[
      'Pysähdyn ennen ohittamista ja tarkistan suojatien.',
      'Ajan ohi kävelyvauhtia, koska oma kaistani on vapaa.',
      'Ajan ohi pysähtymättä, jos pakettiauton jarruvalot sammuvat.',
    ],
    correct:0, explanation:'Pakettiauto peittää näkymän suojatielle. Tässä tilanteessa pysähdys on pakollinen, vaikka et vielä näkisi jalankulkijaa.',
  },
  {
    kind:'text', ...screenedCrosswalk, id:'suojatie-koroke', section:'27 §',
    prompt:'Suojatien eteen pysähtyneen auton ja sinun ajolinjasi välissä on suojakoroke. Mitä koroke muuttaa?',
    choices:[
      'Voin sivuuttaa myös suojatielle astuvan jalankulkijan pysähtymättä.',
      'Auton pysähdys ei yksin velvoita minua pysähtymään, mutta varmistan jalankulkijoiden esteettömän kulun.',
      'Minun on aina pysähdyttävä, vaikka välissä on koroke ja koko suojatie näkyy vapaana.',
    ],
    correct:1, explanation:'Suojakoroke on poikkeus pysähtyneen ajoneuvon ohittamista koskevaan pysäyttämisvelvollisuuteen. Suojatietä lähestytään silti varoen.',
  },
  {
    kind:'text', ...duskCrosswalk, id:'suojatie-hamara', section:'27 §',
    prompt:'Hämärässä pensas peittää kadunkulman ja osan suojatiestä. Suojatien edessä ei ole pysähtynyttä autoa. Mikä on oikea lähestymistapa?',
    choices:[
      'Jatkan rajoituksen mukaista nopeutta, kunnes näen jalankulkijan.',
      'Pelkkä ajovalojen vaihto riittää pitämään ajotavan turvallisena.',
      'Hidastan ja tarvittaessa pysähdyn ennen suojatietä.',
    ],
    correct:2, explanation:'Myös muu näkemäeste kuin pysähtynyt ajoneuvo vaatii hidastamista. Pysähdy tarvittaessa, jotta voit varmistaa ylityksen turvallisuuden.',
  },
  {
    kind:'text', ...crosswalk, id:'suojatie-taluttaja', section:'2 ja 27 §',
    prompt:'Henkilö on noussut polkupyöränsä päältä ja taluttaa sitä suojatielle. Miten kohtelet häntä?',
    choices:[
      'Annan hänelle jalankulkijana esteettömän kulun.',
      'Sovellan pyörätiellä ajavan pyöräilijän väistämissääntöä.',
      'Odotan vain, jos hän jättää pyörän kadun reunaan.',
    ],
    correct:0, explanation:'Polkupyörää taluttava henkilö on laissa jalankulkija. Talutettava pyörä ei muuta hänen asemaansa suojatiellä.',
  },
  {
    kind:'text', driveId:'koivula-parking-crosswalk', driveGoal:'Valitse reunapaikka, josta jää vähintään viisi metriä suojatien alkuun.', id:'suojatie-jatto', section:'37 §',
    prompt:'Matkustaja pyytää jäämään pois kolme metriä ennen suojatietä. Paikalla ei ole liikenne-estettä eikä hätätilannetta. Mitä teet?',
    choices:[
      'Pysähdyn siihen, jos pidän moottorin käynnissä.',
      'Valitsen pysäyttämiseen sallitun paikan.',
      'Pysähdyn siihen hetkeksi hätävilkut päällä.',
    ],
    correct:1, explanation:'Matkustajan jättämistä varten ei saa pysäyttää viiden metrin matkalla ennen suojatietä. Vapaa tila parantaa näkyvyyttä ylityskohtaan.',
  },
  {
    kind:'text', ...crosswalk, id:'suojatie-velvollisuus-pysahdys', section:'27 ja 37 §',
    prompt:'Jalankulkija astuu suojatielle, kun lähestyt sitä. Pysähtyisit alle viiden metrin päähän suojatiestä. Miten toimit?',
    choices:[
      'Jatkan pysähtymättä, koska viiden metrin alueella ei saa koskaan seistä.',
      'Pysähdyn vasta suojatien päälle, jotta viiden metrin alue jää tyhjäksi.',
      'Pysähdyn tarvittaessa antamaan jalankulkijalle tietä.',
    ],
    correct:2, explanation:'Väistämisvelvollisuuden täyttäminen on sallittu syy pysähtyä. Jätä jalankulkijan ylitysreitti vapaaksi.',
  },
  {
    kind:'text', ...crosswalk, id:'suojatie-hidas-kavely', section:'27 §',
    prompt:'Jalankulkija ylittää suojatietä hitaasti kepin avulla. Autosi voisi juuri ehtiä pujottautumaan hänen editseen. Miten ajat?',
    choices:[
      'Annan hänen ylittää ajolinjani omaan tahtiinsa.',
      'Pujottaudun eteen, jos ehdin ennen hänen seuraavaa askeltaan.',
      'Annan äänimerkin, jotta hän nopeuttaisi ylitystä.',
    ],
    correct:0, explanation:'Esteetön kulku tarkoittaa, että jalankulkija saa edetä ilman tarvetta varoa eteen ajavaa autoa. Sovita lähestyminen hänen vauhtiinsa.',
  },
  {
    kind:'text', ...schoolZone, id:'koulu-lapsi-pallo', section:'29 §',
    prompt:'Lapsi juoksee jalkakäytävällä kohti ajoradan reunaa pallon perässä. Miten valmistaudut?',
    choices:[
      'Pidän nopeuden ennallaan, kunnes lapsi koskettaa ajorataa.',
      'Hiljennän ajoissa ja varaudun pysähtymään.',
      'Siirryn lähemmäs reunaa, jotta lapsi huomaa auton.',
    ],
    correct:1, explanation:'Lapsen liikesuunta voi muuttua nopeasti. Lapsia lähestyvän kuljettajan on oltava erityisen varovainen.',
  },
  {
    kind:'text', ...cycleCrossing, id:'pyora-jatkeen-merkki', section:'liite 3.2, B7',
    prompt:'Ajat suoraan ja ennen pyörätien jatketta on merkki B7, väistämisvelvollisuus pyöräilijän tienylityspaikassa. Pyöräilijä on ylittämässä ajorataa jatkeella. Mitä teet?',
    choices:[
      'Vaadin pyöräilijää taluttamaan, jotta minun tarvitsisi väistää.',
      'Väistän vain, jos olen kääntymässä.',
      'Annan pyöräilijälle tietä.',
    ],
    correct:2, explanation:'B7 osoittaa autoilijan väistämisvelvollisuuden jatkeella ylittävään pyöräilijään nähden. Huomaa merkki myös suoraan ajaessa.',
  },
  {
    kind:'text', ...cycleCrossing, id:'pyora-suoraan-ilman-merkkia', section:'24 §',
    prompt:'Ajat suoraan. Pyöräilijä on tulossa pyörätieltä ajoradan yli. Et poistu liikenneympyrästä, tulet tavallista katua eikä mikään merkki tai valo ohjaa väistämistä. Kenellä on väistämisvelvollisuus?',
    choices:[
      'Pyörätieltä ajoradalle tulevalla pyöräilijällä.',
      'Aina sillä, jonka oikealla puolella pyöräilijä on.',
      'Aina autolla, kun pyörätie kohtaa ajoradan.',
    ],
    correct:0, explanation:'Kun kuljettajalla ei ole muuta väistämisperustetta, pyörätieltä ajoradalle tuleva väistää. Kuljettajan on silti ennakoitava ja ehkäistävä törmäys.',
  },
  {
    kind:'text', ...curbDeparture, id:'piha-jalkakaytava', section:'24 §',
    prompt:'Tulet pihasta jalkakäytävän yli ajoradalle. Jalankulkija lähestyy jalkakäytävällä oikealta ja ajoradalla on tilaa. Milloin ajat jalkakäytävän yli?',
    choices:[
      'Heti, sillä vapaa ajoväli ajoradalla menee muuten ohi.',
      'Kun voin ylittää sen antamalla jalankulkijan jatkaa esteettä.',
      'Heti, jos auton keula ehtii jalkakäytävälle ennen jalankulkijaa.',
    ],
    correct:1, explanation:'Pihasta tielle tulevan on huomioitava myös liittymän poikki kulkeva jalkakäytävä. Sopiva aukko autoliikenteessä ei yksin riitä.',
  },
  {
    kind:'text', ...curbDeparture, id:'liikkeelle-vilkku', section:'35 ja 48 §',
    prompt:'Haluat lähteä tien reunasta. Näytät vilkkua, mutta lähestyvä auto joutuisi väistämään sinua äkillisesti. Mitä teet?',
    choices:[
      'Lähden heti, koska vilkku siirtää väistämisvelvollisuuden muille.',
      'Lähden liikkeelle katsomatta taakse, jos olen odottanut jo pitkään.',
      'Odotan turvallista väliä ja tarkistan liikenteen uudelleen.',
    ],
    correct:2, explanation:'Suuntamerkki ilmoittaa aikomuksesta. Reunasta saa lähteä vasta, kun liike on turvallinen muun liikenteen kannalta.',
  },
]
