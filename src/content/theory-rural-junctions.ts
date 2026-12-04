import type { TheoryQuestion } from './theory'

const right = 'koivula-rural-right', left = 'koivula-rural-left'
const yieldSign = 'liite 3.2, B5'

export const ruralJunctionQuestions: TheoryQuestion[] = [
  {
    id:'kuva-harjuntie-vasemmalta', kind:'picture', scene:{scenarioId:right,description:'Kuljettaja katsoo Myllytieltä vasemmalle. Sinisen auton keula näkyy maantien lähikaistalla. Oma auto on pysähdyksissä ja oikea vilkku on päällä.'},
    prompt:'Vähentääkö oikea vilkkusi velvollisuuttasi väistää vasemmalta lähestyvää autoa kärkikolmion takaa lähtiessäsi?', correct:1,
    explanation:'Vilkku kertoo kääntymisaikeesta. Kolmio velvoittaa antamaan lähestyvän auton jatkaa esteettä.', section:'48 § ja liite 3.2, B5',
  },
  {
    id:'kuva-harjuntie-sivutien-suu', kind:'picture', scene:{scenarioId:right,description:'Sininen auto kulkee sivutien suun poikki vasemmalta oikealle. Edessä on valkoisten kolmioiden rivi ja oikealla kärkikolmio. Nopeusmittari näyttää nollaa.'},
    prompt:'Onko tässä perusteltua odottaa kolmiorivin takana, kun sininen auto ajaa juuri sen kaistan kautta, jolle haluat kääntyä?', correct:0,
    explanation:'Sininen auto on jo liittymän kohdalla. Anna sen ohittaa ja tarkista vapaa väli ennen liikkeellelähtöä.', section:'25 § ja liite 3.2, B5',
  },
  {
    id:'kuva-harjuntie-oma-kaista', kind:'picture', scene:{scenarioId:right,description:'Oikea käännös on tehty. Harjuntien katkoviiva on vasemmalla, valkoinen reunaviiva oikealla ja 80-merkki edessä. Nopeusmittari näyttää 21 km/h.'},
    prompt:'Velvoittaako 80-merkki saavuttamaan 80 km/h välittömästi käännöksen jälkeen?', correct:1,
    explanation:'Merkki kertoo suurimman sallitun nopeuden. Sovita kiihdytys näkyvyyteen, tiehen ja muuhun liikenteeseen.', section:'5 § ja liite 3.3, C32',
  },
  {
    id:'kuva-harjuntie-ensimmainen', kind:'picture', scene:{scenarioId:left,description:'Sininen auto kulkee lähikaistalla vasemmalta oikealle. Oman auton nopeus on 11 km/h, vasen vilkku on päällä ja väistämisviivan kolmiot näkyvät edessä.'},
    prompt:'Riittääkö vasemman käännöksen aloittamiseen tieto, että sininen auto on kohta poissa lähikaistalta?', correct:1,
    explanation:'Käännöksessä ylität ensin lähikaistan ja liityt kauemmalle kaistalle. Varmista ennen käännöstä riittävä väli kummassakin suunnassa.', section:yieldSign,
  },
  {
    id:'kuva-harjuntie-oikealta', kind:'picture', scene:{scenarioId:left,description:'Katse on oikealle. Sinisen auton takavalot näkyvät toisella kaistalla ja punaruskean auton ajovalot sen vieressä toisella kaistalla. Oma vilkku osoittaa vasemmalle.'},
    prompt:'Onko punaruskean auton lähestyminen otettava huomioon, vaikka sininen auto jatkaa poispäin liittymästä?', correct:0,
    explanation:'Punaruskea auto lähestyy juuri sitä kaistaa pitkin, jolle aiot kääntyä. Arvioi, jääkö liittymiseen aikaa sen kulkua häiritsemättä.', section:yieldSign,
  },
  {
    id:'kuva-harjuntie-pieni-vali', kind:'picture', scene:{scenarioId:left,description:'Oikean olan yli näkyy lähellä punaruskean auton keula. Sininen auto loittonee toisella kaistalla. Oma auto liikkuu edelleen vasemmalle kääntyen.'},
    prompt:'Olisiko kuljettajan pitänyt antaa punaruskean auton ohittaa sivutie ennen siirtymistä sen kaistalle?', correct:0,
    explanation:'Lähestyvä auto joutuu jarruttamaan tämän käännöksen vuoksi. Riittävä väli olisi pitänyt valita jo sivutieltä.', section:yieldSign,
  },
  {
    id:'riski-harjuntie-lahikaista', kind:'risk', scene:{clip:'harjuntie-lahikaista',description:'Oikealle vilkuttava kuljettaja odottaa kärkikolmion takana. Sininen auto tulee vasemmalta ja ohittaa sivutien. Kuljettaja tarkistaa vielä oikean suunnan ja liittyy sinisen auton taakse.'},
    translations:{
      sv:{prompt:'Varför väntar föraren tills den blå bilen har passerat innan föraren svänger höger?',
        description:'Föraren blinkar åt höger och väntar vid väjningspliktsmärket. En blå bil kommer från vänster och passerar sidovägen. Föraren kontrollerar trafiken åt höger igen och kör ut bakom den blå bilen.',
        choices:['För att kunna börja accelerera först vid 80-skylten.', 'Den blå bilen kör i just det körfält som föraren tänker svänga in i.', 'Väjningspliktsmärket innebär att man alltid måste stanna.'],
        explanation:'Bilen i det närmaste körfältet skulle nå korsningen under svängen. Genom att vänta låter föraren den fortsätta med samma hastighet.'},
      en:{prompt:'Why does the driver wait for the blue car to pass before turning right?',
        description:'The driver signals right and waits at the give-way sign. A blue car passes the side road from the left. The driver checks to the right again and joins behind the blue car.',
        choices:['So that acceleration can begin only at the 80 km/h sign.', 'The blue car is in the very lane the driver intends to join.', 'A give-way sign requires a stop every time.'],
        explanation:'The car in the near lane would reach the junction during the turn. Waiting lets it continue at the same speed.'},
    },
    prompt:'Miksi kuljettaja odottaa sinisen auton ohitusta ennen oikeaa käännöstä?',
    choices:['Jotta kiihdytyksen voisi aloittaa vasta 80-merkin kohdalla.','Sininen auto kulkee juuri sitä kaistaa pitkin, jolle kuljettaja aikoo liittyä.','Kärkikolmio velvoittaa pysähtymään jokaisella ajokerralla.'], correct:1,
    explanation:'Lähikaistalla ajava saapuisi liittymän kohdalle kesken käännöksen. Odottamalla kuljettaja antaa sen jatkaa samalla nopeudella.', section:yieldSign,
  },
  {
    id:'riski-harjuntie-kauempi', kind:'risk', scene:{clip:'harjuntie-kauempi-kaista',description:'Sininen auto ohittaa sivutien vasemmalta. Kuljettaja kääntää katseen oikealle, mistä lähestyy punaruskea auto. Kuljettaja jatkaa vasemmalle sen kaistalle, ja autot osuvat yhteen.'},
    translations:{
      sv:{prompt:'Vad gjorde vänstersvängen farlig när den blå bilen hade passerat?',
        description:'En blå bil passerar sidovägen från vänster. Föraren tittar åt höger, där en rödbrun bil närmar sig. Föraren svänger vänster in i dess körfält och bilarna kolliderar.',
        choices:['Bara det närmaste körfältet som föraren skulle korsa var fritt. Bilen från höger behövde fortfarande det körfält som föraren svängde in i.', 'Den blå bilen var på väg att svänga tillbaka in på sidovägen.', 'Föraren borde ha stängt av vänster blinkers så snart den blå bilen hade passerat.'],
        explanation:'Väjningsplikten gällde också trafiken från höger. Den rödbruna bilen hann fram innan föraren kunde svänga utan att hindra den.'},
      en:{prompt:'What made the left turn dangerous after the blue car passed?',
        description:'A blue car passes the side road from the left. The driver looks right and sees a reddish-brown car approaching. The driver turns left into its lane and the cars collide.',
        choices:['Only the near lane to be crossed was clear. The car from the right still needed the lane the driver turned into.', 'The blue car was about to turn back into the side road.', 'The left indicator should have been switched off as soon as the blue car passed.'],
        explanation:'The driver also had to give way to traffic from the right. The reddish-brown car reached the junction before the driver could turn without impeding it.'},
    },
    prompt:'Mikä teki vasemmasta käännöksestä vaarallisen sinisen auton ohituksen jälkeen?',
    choices:['Vain ylitettävä lähikaista oli vapautunut. Oikealta tullut auto tarvitsi edelleen kaistan, jolle kuljettaja kääntyi.','Sininen auto oli kääntymässä takaisin sivutielle.','Vasen suuntamerkki olisi pitänyt sammuttaa heti sinisen auton ohitettua.'], correct:0,
    explanation:'Väistämisvelvollisuus koski myös oikealta tulevaa liikennettä. Punaruskea auto saavutti liittymän ennen kuin käännöksen olisi voinut tehdä häiritsemättä sen kulkua.', section:yieldSign,
  },
]
