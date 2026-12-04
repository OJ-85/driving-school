import type { TheoryQuestion } from './theory'

const red = {driveId:'koivula-signals-red', driveGoal:'Seuraa oman suunnan opastinta ja pysäytä auto ennen viivaa.'}
const green = {driveId:'koivula-signals-red', driveGoal:'Tarkista risteyksen vapautuminen, kun oma valo vaihtuu vihreäksi.'}
const amber = {driveId:'koivula-signals-amber', driveGoal:'Arvioi pysähtymistila sillä hetkellä, kun vihreä valo vaihtuu keltaiseksi.'}
const arrow = {driveId:'koivula-protected-left', driveGoal:'Tunnista vasemman käännöksen nuoli ja ajoita merkinanto sekä käännös.'}
const left = {driveId:'koivula-left-turn', driveGoal:'Arvioi vastaantulevien liikettä ennen vasenta käännöstä.'}
const cycle = {driveId:'koivula-cycle-turn', driveGoal:'Tarkista oikea katve ja anna suoraan ajavan pyöräilijän edetä ennen käännöstä.'}
const yieldJunction = {driveId:'koivula-yield', driveGoal:'Ratkaise ajovuoro kärkikolmion ja risteävän liikenteen perusteella.'}
const controller = {driveId:'koivula-roadworks-controller', driveGoal:'Erota liikenteenohjaajan pysäytysmerkki hänen antamastaan ajoluvasta.'}

export const signalQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...red, id:'liikennevalo-viiva', section:'74 § ja liite 2, kohta 1',
    prompt:'Punainen valo palaa. Pysäytysviiva on muutaman metrin ennen pääopastinta. Mihin asti ajat odottamaan?',
    choices:[
      'Pääopastimen kohdalle, jotta näen poikittaisen liikenteen.',
      'Pysähdyn niin, että auton keula jää ennen viivaa.',
      'Viivan yli, kunhan etupyörät eivät vielä ole risteyksessä.',
    ],
    correct:1, explanation:'Punaisella myös pysäytysviiva on sitova. Jätä koko auto viivan taakse, vaikka opastin olisi kauempana.',
  },
  {
    kind:'text', ...red, id:'liikennevalo-viivaton', section:'74 § ja liite 2, kohta 1',
    prompt:'Lähestyt punaista valoa paikassa, jossa ei ole pysäytysviivaa. Oikealla ennen risteystä on oman tulosuuntasi pääopastin. Minne pysähdyt?',
    choices:[
      'Ennen pääopastinta.',
      'Heti pääopastimen jälkeen.',
      'Risteyksen keskelle, jos poikittainen tie näyttää tyhjältä.',
    ],
    correct:0, explanation:'Ilman maalattua viivaakin punainen kieltää pääopastimen sivuuttamisen. Valitse pysähtymispaikka sen tulopuolelta.',
  },
  {
    kind:'text', ...red, id:'liikennevalo-punakeltainen', section:'74 § ja liite 2, kohta 1',
    prompt:'Odotat pysäytysviivalla. Punaisen rinnalle syttyy keltainen ja edellä oleva auto lähtee. Milloin saat ylittää viivan?',
    choices:[
      'Heti kun edellä oleva auto liikkuu.',
      'Heti kun keltainen syttyy punaisen rinnalle.',
      'Vasta kun oma valo vaihtuu vihreäksi ja tie on vapaa.',
    ],
    correct:2, explanation:'Punaisen ja keltaisen yhdistelmä ennakoi vihreää. Valmistaudu lähtöön ja tarkista tilanne viivan takaa.',
  },
  {
    kind:'text', ...red, id:'liikennevalo-oikealle', section:'74 § ja liite 2, kohdat 1 ja 4',
    prompt:'Aiot kääntyä oikealle. Oma opastimesi näyttää punaista, erillistä vihreää nuolta ei ole ja suojatie on tyhjä. Mitä teet?',
    choices:[
      'Pysähdyn, tarkistan tien ja käännyn punaisella.',
      'Odotan viivan takana omaa ajolupaa.',
      'Käännyn pysähtymättä, jos vilkutan hyvissä ajoin.',
    ],
    correct:1, explanation:'Punainen koskee tässä myös oikealle kääntyvää. Tyhjä suojatie tai näkyvyys risteävälle tielle ei anna lupaa ylittää viivaa.',
  },
  {
    kind:'text', ...red, id:'liikennevalo-kaistakohtainen', section:'74 §',
    prompt:'Jokaisen kaistan yläpuolella on oma opastin. Sinun kaistallasi palaa punainen ja viereisen kaistan yläpuolella vihreä. Kumpaa seuraat?',
    choices:[
      'Oman kaistani yläpuolella olevaa punaista.',
      'Oikeanpuoleisinta vihreää, koska se sijaitsee lähempänä tien reunaa.',
      'Ensin vaihtunutta valoa, jos liikenne on vähäistä.',
    ],
    correct:0, explanation:'Kaistoittain sijoitettu opastin koskee juuri sen alla ajavaa. Viereisen kaistan liikkeellelähtö ei muuta omaa valoasi.',
  },
  {
    kind:'text', ...green, id:'liikennevalo-jono', section:'28 ja 74 § sekä liite 2, kohta 2',
    prompt:'Vihreä palaa, mutta risteyksen takana seisova jono jättäisi autosi keskelle poikittaisen liikenteen ajolinjaa. Miten toimit?',
    choices:[
      'Ajan jonon perään, jotta ehdin mukaan tähän vihreään.',
      'Ajan keskelle ja kytken hätävilkut, jos jono pysähtyy.',
      'Odotan ennen risteystä, kunnes pääsen ylittämään sen tukkimatta poikittaista tietä.',
    ],
    correct:2, explanation:'Vihreä sallii opastimen ohittamisen. Kuljettajan on silti arvioitava, mihin auto mahtuu, jos jono pysähtyy uudelleen.',
  },
  {
    kind:'text', ...green, id:'liikennevalo-jalankulkija', section:'27 ja 74 § sekä liite 2, kohta 2',
    prompt:'Valosi vaihtuu vihreäksi. Kävelijä, joka lähti omalla vihreällään, on yhä edessäsi suojatiellä. Miten toimit lähtiessäsi liikkeelle?',
    choices:[
      'Annan kävelijän jatkaa ylitystään esteettä.',
      'Lähden heti, sillä jalankulkijan vihreä on jo päättynyt.',
      'Ajan ensin, jos kävelijä on suojatien jälkimmäisellä puoliskolla.',
    ],
    correct:0, explanation:'Valon vaihtuminen ei keskeytä aloitettua ylitystä. Odota niin, että jalankulkija voi edetä muuttamatta kulkuaan autosi vuoksi.',
  },
  {
    kind:'text', ...left, id:'liikennevalo-vastaan', section:'24 ja 74 § sekä liite 2, kohta 2',
    prompt:'Käännyt vasemmalle tavallisella pyöreällä vihreällä. Vastaan tulee suoraan jatkava auto. Miten ajoitat käännöksen?',
    choices:[
      'Käännyn heti, koska vihreä takaa vapaan kääntymisreitin.',
      'Annan vastaantulijan mennä ja käännyn turvalliseen väliin.',
      'Käännyn ensin, jos oma vilkkuni ehti päälle ennen vastaantulijan saapumista.',
    ],
    correct:1, explanation:'Pyöreä vihreä voi palaa samanaikaisesti vastakkaisiin suuntiin. Vasemmalle kääntyessä väistät suoraan jatkavaa vastaantulijaa.',
  },
  {
    kind:'text', ...cycle, id:'liikennevalo-risteava', section:'24 ja 74 § sekä liite 2, kohta 2',
    prompt:'Käännyt oikealle pyöreällä vihreällä. Oikealla rinnallasi ajanut pyöräilijä jatkaa suoraan risteävän kadun yli omalla vihreällään. Mitä teet?',
    choices:[
      'Kiihdytän pyöräilijän edestä, koska hänen on ylitettävä ajorata.',
      'Ajan ensin, jos pyöräilijä ei ole vielä kohdallani etuikkunan vieressä.',
      'Tarkistan oikean sivun ja annan pyöräilijän ylittää ennen käännöstäni.',
    ],
    correct:2, explanation:'Kääntyvän ajolinja leikkaa pyöräilijän reitin. Vihreä ei poista kääntyvän velvollisuutta väistää risteävää tietä ylittävää pyöräilijää.',
  },
  {
    kind:'text', ...amber, id:'liikennevalo-pysaytys', section:'74 § ja liite 2, kohta 3',
    prompt:'Vihreä vaihtuu keltaiseksi hyvissä ajoin ennen pysäytysviivaa. Voit pysäyttää auton turvallisesti ja muuta liikennettä haittaamatta. Mitä teet?',
    choices:[
      'Jatkan, jos arvelen ehtiväni viivalle ennen punaista.',
      'Pysähdyn ennen viivaa.',
      'Jatkan, jos takanani ei ole ketään.',
    ],
    correct:1, explanation:'Yksin palava kiinteä keltainen velvoittaa pysähtymään, kun se on valon vaihtuessa turvallisesti mahdollista. Laskelma siitä, ehtisitkö punaisen alta, ei ratkaise tilannetta.',
  },
  {
    kind:'text', ...amber, id:'liikennevalo-lahella', section:'74 § ja liite 2, kohta 3',
    prompt:'Valo vaihtuu vihreästä keltaiseksi niin lähellä viivaa, ettet voi enää pysäyttää autoa vaaratta ja haitatta. Risteyksessä on tilaa. Miten toimit?',
    choices:[
      'Jatkan hallitusti risteyksen läpi ja tarkkailen muuta liikennettä.',
      'Pysäytän auton viivan yli poikittaisen liikenteen eteen.',
      'Peruutan viivan taakse heti risteykseen päästyäni.',
    ],
    correct:0, explanation:'Keltaisella saa tällöin sivuuttaa viivan ja opastimen. Ratkaisun peruste on auton sijainti ja turvallinen pysähtymismahdollisuus valon vaihtuessa.',
  },
  {
    kind:'text', ...amber, id:'liikennevalo-kiihdytys', section:'5 ja 74 § sekä liite 2, kohta 3',
    prompt:'Näet vihreän vaihtuvan keltaiseksi niin kaukaa, että voit pysähtyä. Jos kiihdytät, pysähtyminen ei kohta enää onnistu. Miten arvioit tilanteen?',
    choices:[
      'Arvioin pysähtymistä vasta, kun olen aivan viivalla.',
      'Kiihdytän, jos nopeusrajoitus ei vielä ylity.',
      'Arvioin tilanteen valon vaihtuessa ja käytän siinä olevaa pysähtymistilaa.',
    ],
    correct:2, explanation:'Myöhempi kiihdytys ei tee turvallisesta pysähtymisestä alun perin mahdotonta. Aloita hidastaminen ajoissa.',
  },
  {
    kind:'text', ...arrow, id:'liikennevalo-nuolensuunta', section:'74 § ja liite 2, kohta 4',
    prompt:'Oman tulosuuntasi yleisopastin on punainen ja erillisessä opastimessa palaa vihreä nuoli vasemmalle. Mihin nuoli antaa ajoluvan?',
    choices:[
      'Myös suoraan ajoon, jos vasemmalla ei näy kääntyjiä.',
      'Vasemmalle nuolen osoittamaan suuntaan.',
      'Kaikkiin suuntiin, jos pysähdyn ensin.',
    ],
    correct:1, explanation:'Nuoli koskee vain kuvaamaansa ajosuuntaa. Muiden suuntien liikenne odottaa omaa ajolupaansa.',
  },
  {
    kind:'text', ...arrow, id:'liikennevalo-punainen-nuoli', section:'74 § ja liite 2, kohdat 1 ja 4',
    prompt:'Olet vasemmalle kääntyvien kaistalla. Vasemman käännöksen nuolivalo on punainen, mutta suoraan menevä jono lähtee liikkeelle. Miten toimit?',
    choices:[
      'Pysyn viivan takana ja seuraan vasemman käännöksen opastinta.',
      'Seuraan suoraan menevää jonoa ja käännyn sen rinnalta.',
      'Käännyn heti, jos en näe vastaantulijaa.',
    ],
    correct:0, explanation:'Eri liikesuunnille voidaan antaa ajolupa eri aikaan. Vastaantulijoiden puuttuminen ei kumoa punaisen nuolen kieltoa.',
  },
  {
    kind:'text', ...arrow, id:'liikennevalo-vilkku', section:'48 ja 74 § sekä liite 2, kohta 4',
    prompt:'Vasemmalle kääntyvien oma nuolivalo vaihtuu vihreäksi. Tarvitseeko sinun näyttää suuntamerkkiä käännöksessä?',
    choices:[
      'Vain jos suoraan ajavilla on samaan aikaan vihreä.',
      'Vain jos käännyn useamman kuin yhden kaistan yli.',
      'Kyllä. Näytän vasenta vilkkua hyvissä ajoin ja käännöksen ajan.',
    ],
    correct:2, explanation:'Nuolivalo ohjaa liikennettä. Auton suuntamerkki kertoo muille sinun aikomuksestasi ja liikkeestäsi.',
  },
  {
    kind:'text', ...yieldJunction, id:'liikennevalo-vilkkuva', section:'8 ja 74 § sekä liite 2, kohta 7 ja liite 3.2, B5',
    prompt:'Risteyksen opastimet vilkkuvat keltaista. Sinun tulosuunnassasi on kärkikolmio. Risteävää tietä lähestyy auto vasemmalta. Miten ajat?',
    choices:[
      'Varon erityisesti ja annan vasemmalta tulevan jatkaa kolmion mukaisesti.',
      'Jatkan ensin, koska vilkkuva valo syrjäyttää kärkikolmion.',
      'Odotan vihreää, vaikka valot jäisivät vilkkumaan keltaista.',
    ],
    correct:0, explanation:'Vilkkuva keltainen kehottaa erityiseen varovaisuuteen. Ajovuoro määräytyy tässä väistämismerkin perusteella, myös vasemmalta tulevan suhteen.',
  },
  {
    kind:'text', ...controller, id:'liikennevalo-ohjaajan-merkki', section:'8 ja 65 §',
    prompt:'Risteyksen valot näyttävät sinulle vihreää. Liikenteenohjaaja näyttää sinulle pysäytysmerkkiä. Minkä mukaan toimit?',
    choices:[
      'Seuraan vihreää, kunnes ohjaaja sulkee tien puomilla.',
      'Pysähdyn ohjaajan merkin mukaisesti.',
      'Jatkan hitaasti, jos edellä menevä jatkaa.',
    ],
    correct:1, explanation:'Ohjaajan sinulle antama merkki on ensisijainen. Odota hänen lupaansa jatkaa.',
  },
  {
    kind:'text', ...yieldJunction, id:'liikennevalo-pimeat-valot', section:'8 ja 74 § sekä liite 3.2, B5',
    prompt:'Kaikki liikennevalot ovat pimeinä. Tulosuunnassasi on kärkikolmio. Miten ratkaiset ajovuoron?',
    choices:[
      'Noudatan edellisen vihreän vuoron mukaista järjestystä.',
      'Päästän vain oikealta tulevat ennen minua.',
      'Noudatan kärkikolmiota ja tarkistan liikenteen molemmista suunnista.',
    ],
    correct:2, explanation:'Kun valot eivät ohjaa, ratkaise ajovuoro merkkien ja liikennesääntöjen mukaan. Kärkikolmio velvoittaa väistämään risteävän tien liikennettä.',
  },
]
