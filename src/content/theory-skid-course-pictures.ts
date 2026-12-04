import type { TheoryQuestion } from './theory'
import { driverAssistsSource } from './braking-surfaces'
import { standardAssists } from '../sim/driver-assists'

const withoutAbs = {abs:false,esc:true}
const withoutEsc = {abs:true,esc:false}

const brakingBegins = {
  id:'kuva-course-driver-assists-on-24',
  description:'Nopeus on 27 km/h. Mittaristossa lukee ABS säätää ja ESC korjaa. Kartiorivi on edessä lumiradalla.',
}
const brakingTurn = {
  id:'kuva-course-driver-assists-on-52',
  description:'Näytössä on 23 km/h, ABS säätää ja ESC korjaa. Kartiorivi on siirtynyt näkymässä vasemmalle, ja sen oikealla puolella on aukko.',
}
const countersteering = {
  id:'kuva-course-driver-assists-on-81',
  description:'Lumiradan mittarissa näkyvät 20 km/h, ABS valmiina ja ESC korjaa. Kartioportti on yhä edessä.',
}
const dryApproach = {
  id:'kuva-course-avoidance-dry-160',
  description:'Kuivalla asfaltilla on useita lähekkäisiä kartioita. Niiden oikealla puolella on leveämpi aukko, jonka oikean reunan merkitsee erillinen kartio. Vauhti on 26 km/h.',
}
const dryReturn = {
  id:'kuva-course-avoidance-dry-292',
  description:'Ensimmäinen kartiorivi ei enää ole keulan edessä. Kauempana kuivalla radalla on kaksi kartiota talon edustalla. Mittari näyttää 22 km/h.',
}
const dryCornerEntry = {
  id:'kuva-course-corner-dry-209',
  description:'Asfaltin oikea reunaviiva kaartuu jyrkästi kohti edessä näkyvää taloa. Peileissä radan reunat ovat vielä suorat. Vauhti on 30 km/h.',
}
const dryOuterEdge = {
  id:'kuva-course-corner-dry-293',
  description:'Kuivan radan vasen valkoinen reunaviiva kaartuu tuulilasin vasemmasta alareunasta oikealle. Asfaltin ulkopuolella on nurmikkoa. Mittari näyttää 30 km/h.',
}

export const skidCoursePictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-course-driver-assists-on-4', kind:'picture', scene:{scenarioId:'course-driver-assists',assists:standardAssists,
      description:'Kartiorivi näkyy kaukana vaalealla lumiradalla. Mittari näyttää 30 km/h. Molempien avustimien kohdalla lukee valmiina.'},
    prompt:'Tarkoittaako sana valmiina, että auto jarruttaa jo itsestään ennen kartioita?', correct:1,
    explanation:'Valmius kertoo, että järjestelmät ovat käytössä. Kuljettaja valitsee ajolinjan ja aloittaa jarrutuksen. Tässä kuvassa kumpikaan avustin ei puutu ajoon.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:brakingBegins.id, kind:'picture', scene:{scenarioId:'course-driver-assists',assists:standardAssists,
      description:brakingBegins.description},
    prompt:'Voivatko jarrupaineen säätö ja ajonvakautuksen korjaus olla käynnissä samalla hetkellä?', correct:0,
    explanation:'Näytössä on kaksi erillistä toimintatietoa. ABS ehkäisee pyörien lukkiutumista jarrutuksessa, ja ESC hillitsee samalla harjoitusauton luistoa.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:brakingTurn.id, kind:'picture', scene:{scenarioId:'course-driver-assists',assists:standardAssists,
      description:brakingTurn.description},
    prompt:'Onko sinun edelleen ohjattava vapaaseen aukkoon, vaikka molemmat avustimet toimivat?', correct:0,
    explanation:'Avustimet tukevat auton hallintaa jarrutuksen ja luiston aikana. Ne eivät valitse porttia. Katso aukkoon ja sovita ohjaus jäljellä olevaan tilaan.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:countersteering.id, kind:'picture', scene:{scenarioId:'course-driver-assists',assists:standardAssists,
      description:countersteering.description},
    prompt:'Onko ajonvakautuksen korjaus jo päättynyt, koska ABS on palannut valmiustilaan?', correct:1,
    explanation:'ESC korjaa yhä auton liikettä. ABS:n tilan muuttuminen kertoo vain jarrutuksen säädöstä. Lue järjestelmien tilat erikseen.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:'kuva-course-driver-assists-on-118', kind:'picture', scene:{scenarioId:'course-driver-assists',assists:standardAssists,
      description:'Molemmat järjestelmät ovat jälleen valmiina. Mittari näyttää 19 km/h. Portin kartiot ja tumma poikkiviiva ovat yhä tuulilasin edessä.'},
    prompt:'Osoittaako avustimien paluu valmiustilaan, että olet jo läpäissyt portin?', correct:1,
    explanation:'Valmiustila kertoo säätelyn päättymisestä. Edessä näkyvä portti on vielä ajettava. Tarkista auton suunta ja tila molemmille sivuille.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:'kuva-course-driver-assists-no-abs-24', kind:'picture', scene:{scenarioId:'course-driver-assists',assists:withoutAbs,
      description:'Mittari näyttää 27 km/h. Jarrujen kohdalla lukee Pyörät lukossa ja ajonvakautuksen kohdalla ESC valmiina.'},
    comparison:{primaryLabel:'ABS pois',referenceLabel:'ABS käytössä',reference:brakingBegins},
    prompt:'Kertooko sama nopeuslukema, että pyörät käyttäytyvät kummassakin jarrutuksessa samalla tavalla?', correct:1,
    explanation:'Molemmissa kuvissa auto liikkuu 27 km/h. Ilman ABS:ää harjoitusauton pyörät lukkiutuvat. Vertailukuvassa ABS säätää jarrutusta.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:'kuva-course-driver-assists-no-abs-52', kind:'picture', scene:{scenarioId:'course-driver-assists',assists:withoutAbs,
      description:'Mittari näyttää 23 km/h ja Pyörät lukossa. Talo näkyy lähes suoraan edessä ja kartiorivi sen oikealla puolella.'},
    comparison:{primaryLabel:'Lukkiutuneet pyörät',referenceLabel:'ABS säätää',reference:brakingTurn},
    prompt:'Näkyykö kuvaparissa ero auton suunnassa, vaikka kuljettaja on jarruttanut ja ohjannut samalla tavalla?', correct:0,
    explanation:'Oikealle ohjattaessa talo siirtyy ABS-ajossa selvemmin vasemmalle tuulilasissa. Lukkiutuneilla pyörillä harjoitusauto vastaa ohjaukseen heikommin.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:'kuva-course-driver-assists-no-abs-81', kind:'picture', scene:{scenarioId:'course-driver-assists',assists:withoutAbs,
      description:'Mittarissa näkyvät ABS pois, ESC korjaa ja 21 km/h. Aiempi Pyörät lukossa -ilmoitus on poistunut.'},
    prompt:'Voiko ajonvakautus korjata luistoa tässä harjoituksessa, vaikka ABS on kytketty pois?', correct:0,
    explanation:'ABS ja ESC valitaan vertailuradalla erikseen. Jarru on vapautettu, pyörät eivät enää ole lukossa ja käytössä oleva ESC korjaa luistoa.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:'kuva-course-driver-assists-no-esc-24', kind:'picture', scene:{scenarioId:'course-driver-assists',assists:withoutEsc,
      description:'Lumiradan mittaristossa lukee ABS säätää ja ESC pois. Nopeus on 27 km/h.'},
    prompt:'Estääkö ESC pois -asetus tässä ajossa myös ABS:ää säätämästä jarrutusta?', correct:1,
    explanation:'Jarrujen tilatieto osoittaa ABS:n toimivan. Vain ajonvakautus kytkettiin pois vertailua varten.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:'kuva-course-driver-assists-no-esc-52', kind:'picture', scene:{scenarioId:'course-driver-assists',assists:withoutEsc,
      description:'Luminen kartiorivi näkyy vasemmalla ja portin ulompi kartio lähempänä näkymän keskustaa. Mittarissa näkyvät 23 km/h, ABS säätää ja ESC pois.'},
    comparison:{primaryLabel:'ESC pois',referenceLabel:'ESC korjaa',reference:brakingTurn},
    prompt:'Riittääkö kuvien sama 23 km/h:n nopeus osoittamaan, että auto osoittaa molemmissa täsmälleen samaan suuntaan?', correct:1,
    explanation:'Vertaa portin paikkaa tuulilasissa. Samalla ohjauksella ja jarrutuksella näkymä kiertyy tässä enemmän, kun ajonvakautus on pois. Nopeusmittari ei näytä auton suuntaa.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:'kuva-course-driver-assists-no-esc-81', kind:'picture', scene:{scenarioId:'course-driver-assists',assists:withoutEsc,
      description:'Portti on edessä ja nopeus on 20 km/h. Näytössä lukee ABS valmiina ja ESC pois.'},
    comparison:{primaryLabel:'Ajonvakautus pois',referenceLabel:'Ajonvakautus käytössä',reference:countersteering},
    prompt:'Kertooko ABS valmiina -teksti, että jokin järjestelmä juuri nyt korjaa auton sivuluistoa?', correct:1,
    explanation:'ABS:n näyttö koskee jarrutusta. Tässä ajossa ESC on pois käytöstä. Vertailuajossa ESC korjaa vielä samalla hetkellä, vaikka kummassakin mittarissa näkyy 20 km/h.', section:'5 §', reading:driverAssistsSource,
  },
  {
    id:dryApproach.id, kind:'picture', scene:{scenarioId:'course-avoidance-dry',
      description:dryApproach.description},
    prompt:'Kulkeeko radan väistöreitti leveästä aukosta kartiorivin oikealla puolella?', correct:0,
    explanation:'Rivi rajaa esteen. Valitse rivin ja oikean reunakartion välinen portti ja suuntaa katse sen läpi seuraavalle osuudelle.', section:'5 §',
  },
  {
    id:'kuva-course-avoidance-dry-212', kind:'picture', scene:{scenarioId:'course-avoidance-dry',
      description:'Asfaltin poikkiviiva yhdistää portin reunat heti auton edessä. Useita kartioita jää vasemmalle ja yksi on oikealla. Nopeus on 24 km/h.'},
    prompt:'Voitko oikaista heti vasemman reunakartion päälle, koska keula on jo aukon kohdalla?', correct:1,
    explanation:'Varmista tila myös auton kyljelle ja takaosalle. Kulje portista ennen kuin palaat väistön jälkeiselle ajolinjalle.', section:'5 §',
  },
  {
    id:dryReturn.id, kind:'picture', scene:{scenarioId:'course-avoidance-dry',
      description:dryReturn.description},
    prompt:'Auttaako seuraavan kartioparin käyttäminen tähtäyspisteenä palaamaan väistöstä hallitusti?', correct:0,
    explanation:'Tähtää kartioiden väliseen tilaan. Kun näet seuraavan portin ajoissa, ehdit oikaista ajolinjan ilman tarpeettoman jyrkkää vastaliikettä.', section:'5 §',
  },
  {
    id:'kuva-course-avoidance-ice-12', kind:'picture', scene:{scenarioId:'course-avoidance-ice',
      description:'Vaalea sinertävä rata avautuu kohti kaukaista kartioriviä. Mittarissa näkyy 30 km/h.'},
    prompt:'Onko jäällä syytä etsiä vapaa väistötila jo tässä vaiheessa, kun kartiot ovat vielä kaukana?', correct:0,
    explanation:'Jäällä renkaiden pito rajoittaa suunnanmuutosta. Varhainen havainto jättää enemmän tilaa vauhdin ja ajolinjan sovittamiseen.', section:'5 §',
  },
  {
    id:'kuva-course-avoidance-ice-160', kind:'picture', scene:{scenarioId:'course-avoidance-ice',
      description:'Jääradalla kartiorivi on edessä ja reunakartio kauempana oikealla. Mittarissa on 26 km/h.'},
    comparison:{primaryLabel:'Jäärata',referenceLabel:'Kuiva rata',reference:dryApproach},
    prompt:'Voitko päätellä näiden samanaikaisten kuvien nopeusmittareista, että myös sivuttaispito on yhtä hyvä?', correct:1,
    explanation:'Mittarit näyttävät etenemisnopeuden. Radan pinta ja kartioiden sijainti tuulilasissa auttavat arvioimaan, miten auto on reagoinut samaan alkuohjaukseen.', section:'5 §',
  },
  {
    id:'kuva-course-avoidance-ice-212', kind:'picture', scene:{scenarioId:'course-avoidance-ice',
      description:'Vasemmalla näkyy tiheä kartiorivi. Sen oikealla puolella on tumma poikkiviiva ja erillinen reunakartio. Auto lähestyy porttia 24 km/h.'},
    prompt:'Onko leveä aukko edelleen kulkureitti, vaikka poikkiviiva näyttää tummalta jäätä vasten?', correct:0,
    explanation:'Poikkiviiva merkitsee portin kohtaa. Seuraa kartioiden välistä tilaa ja jätä reunakartio oikealle. Viivaa ei tarvitse kiertää portin ulkopuolelta.', section:'5 §',
  },
  {
    id:'kuva-course-avoidance-ice-292', kind:'picture', scene:{scenarioId:'course-avoidance-ice',
      description:'Jäisen radan ensimmäinen este on jäänyt pois etunäkymästä. Kaksi seuraavaa kartiota näkyy talon edessä. Nopeus on 22 km/h.'},
    comparison:{primaryLabel:'Paluu jäällä',referenceLabel:'Paluu asfaltilla',reference:dryReturn},
    prompt:'Voitko päättää oikean paluuohjauksen ajoituksen pelkästään siitä, että tässä ja kuivalla radalla nopeus on nyt sama?', correct:1,
    explanation:'Katso auton suunta ja viimeisen portin paikka. Näissä ajoissa paluuohjaus aloitettiin jäällä myöhemmin kuin kuivalla, vaikka nopeusmittarit näyttävät tässä samaa.', section:'5 §',
  },
  {
    id:'kuva-course-corner-dry-35', kind:'picture', scene:{scenarioId:'course-corner-dry',
      description:'Kuiva asfaltti jatkuu ensin suoraan, ja reunaviivat kaartuvat kauempana oikealle. Auto kulkee 30 km/h.'},
    prompt:'Kannattaako tulevan kaarteen jyrkkyyttä arvioida jo kuvan suoralla osuudella?', correct:0,
    explanation:'Seuraa molempia reunaviivoja kaarteeseen. Arvioi tulonopeus ajoissa, jotta ajolinjan muuttamiseen jää riittävästi pitoa.', section:'5 §',
  },
  {
    id:dryCornerEntry.id, kind:'picture', scene:{scenarioId:'course-corner-dry',
      description:dryCornerEntry.description},
    prompt:'Riittääkö peileissä näkyvä suora rata perusteeksi jatkaa tämänhetkiseen suuntaan kääntämättä?', correct:1,
    explanation:'Peilit näyttävät kuljetun osuuden. Tuulilasista näkyvät reunaviivat osoittavat edessä olevan oikean kaarteen. Valmistaudu seuraamaan sitä.', section:'5 §',
  },
  {
    id:dryOuterEdge.id, kind:'picture', scene:{scenarioId:'course-corner-dry',
      description:dryOuterEdge.description},
    prompt:'Onko vasen reunaviiva tässä oikeassa kaarteessa se raja, jota kohti auto ajautuisi, jos sen ajolinja jäisi liian suoraksi?', correct:0,
    explanation:'Vasen reuna on oikean kaarteen ulkoreuna. Vertaa auton kulkusuuntaa viivan kaareen, jotta havaitset ajolinjan levenemisen ajoissa.', section:'5 §',
  },
  {
    id:'kuva-course-corner-dry-410', kind:'picture', scene:{scenarioId:'course-corner-dry',
      description:'Asfaltin reunaviivat avautuvat suoraksi osuudeksi. Talo on vasemmalla ja edessä on maaliviiva. Mittarissa on 30 km/h.'},
    prompt:'Onko tässä tarkoituksenmukaista vähentää oikealle kääntävää ohjausta, kun rata suoristuu?', correct:0,
    explanation:'Seuraa kaarteen ulostuloa ja oikaise ohjausta sen mukana. Jos pidät saman ohjauskulman suoralla, auto jatkaa kääntymistä.', section:'5 §',
  },
  {
    id:'kuva-course-corner-ice-209', kind:'picture', scene:{scenarioId:'course-corner-ice',
      description:'Jäisen radan tummat reunaviivat kaartuvat oikealle. Ulkopuoli on lumen peitossa. Mittarissa on 30 km/h.'},
    comparison:{primaryLabel:'Jäinen kaarre',referenceLabel:'Kuiva kaarre',reference:dryCornerEntry},
    prompt:'Osoittaako sama tulonopeus, että kuivalla toimiva ohjaus riittää myös tähän jäiseen kaarteeseen?', correct:1,
    explanation:'Kaarre on samanmuotoinen, mutta jäinen pinta antaa vähemmän sivuttaispitoa. Tulonopeus on sovitettava käytettävissä olevaan pitoon jo ennen kaarretta.', section:'5 §',
  },
  {
    id:'kuva-course-corner-ice-293', kind:'picture', scene:{scenarioId:'course-corner-ice',
      description:'Jääradan tumma ulkoreunaviiva kulkee läheltä keulaa. Lunta näkyy tuulilasin vasemmalla puolella aivan auton edessä. Nopeus on 30 km/h.'},
    comparison:{primaryLabel:'Ulkoreuna jäällä',referenceLabel:'Ulkoreuna asfaltilla',reference:dryOuterEdge},
    prompt:'Onko jääradan auto näillä samoilla ohjausliikkeillä lähempänä ulkoreunaa kuin kuivan radan auto?', correct:0,
    explanation:'Jäällä ajolinja on tässä vaiheessa leventynyt. Kuivan radan auton eteen jää enemmän asfalttia. Pienempi tulonopeus antaa lisää mahdollisuuksia pysyä jääradan rajojen sisällä.', section:'5 §',
  },
]
