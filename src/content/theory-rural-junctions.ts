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
    prompt:'Miksi kuljettaja odottaa sinisen auton ohitusta ennen oikeaa käännöstä?',
    choices:['Jotta kiihdytyksen voisi aloittaa vasta 80-merkin kohdalla.','Sininen auto kulkee juuri sitä kaistaa pitkin, jolle kuljettaja aikoo liittyä.','Kärkikolmio velvoittaa pysähtymään jokaisella ajokerralla.'], correct:1,
    explanation:'Lähikaistalla ajava saapuisi liittymän kohdalle kesken käännöksen. Odottamalla kuljettaja antaa sen jatkaa samalla nopeudella.', section:yieldSign,
  },
  {
    id:'riski-harjuntie-kauempi', kind:'risk', scene:{clip:'harjuntie-kauempi-kaista',description:'Sininen auto ohittaa sivutien vasemmalta. Kuljettaja kääntää katseen oikealle, mistä lähestyy punaruskea auto. Kuljettaja jatkaa vasemmalle sen kaistalle, ja autot osuvat yhteen.'},
    prompt:'Mikä teki vasemmasta käännöksestä vaarallisen sinisen auton ohituksen jälkeen?',
    choices:['Vain ylitettävä lähikaista oli vapautunut. Oikealta tullut auto tarvitsi edelleen kaistan, jolle kuljettaja kääntyi.','Sininen auto oli kääntymässä takaisin sivutielle.','Vasen suuntamerkki olisi pitänyt sammuttaa heti sinisen auton ohitettua.'], correct:0,
    explanation:'Väistämisvelvollisuus koski myös oikealta tulevaa liikennettä. Punaruskea auto saavutti liittymän ennen kuin käännöksen olisi voinut tehdä häiritsemättä sen kulkua.', section:yieldSign,
  },
]
