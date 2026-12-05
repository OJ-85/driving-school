import type { TheoryQuestion } from './theory'

const right = 'koivula-rural-right', left = 'koivula-rural-left'
const yieldSign = 'liite 3.2, B5'

export const ruralJunctionQuestions: TheoryQuestion[] = [
  {
    id:'kuva-harjuntie-vasemmalta', kind:'picture', scene:{scenarioId:right,description:'Kuljettaja katsoo Myllytieltä vasemmalle. Sinisen auton keula näkyy maantien lähikaistalla. Oma auto on pysähdyksissä ja oikea vilkku on päällä.'},
    translations:{
      sv:{prompt:'Minskar din skyldighet att väja för bilen från vänster om du blinkar åt höger vid väjningspliktsmärket?',
        description:'Föraren tittar åt vänster från Myllytie. Fronten på en blå bil syns i landsvägens närmaste körfält. Den egna bilen står stilla med höger blinkers på.',
        explanation:'Blinkersen visar vart du tänker svänga. Väjningspliktsmärket innebär att du ska låta den annalkande bilen fortsätta obehindrat.'},
      en:{prompt:'Does signalling right at the give-way sign reduce your duty to give way to the car approaching from the left?',
        description:'The driver looks left from Myllytie. The front of a blue car is visible in the near lane of the main road. Your car is stationary with its right indicator on.',
        explanation:'The indicator shows which way you intend to turn. The give-way sign requires you to let the approaching car continue unhindered.'},
    },
    prompt:'Vähentääkö oikea vilkkusi velvollisuuttasi väistää vasemmalta lähestyvää autoa kärkikolmion takaa lähtiessäsi?', correct:1,
    explanation:'Vilkku kertoo kääntymisaikeesta. Kolmio velvoittaa antamaan lähestyvän auton jatkaa esteettä.', section:'48 § ja liite 3.2, B5',
  },
  {
    id:'kuva-harjuntie-sivutien-suu', kind:'picture', scene:{scenarioId:right,description:'Sininen auto kulkee sivutien suun poikki vasemmalta oikealle. Edessä on valkoisten kolmioiden rivi ja oikealla kärkikolmio. Nopeusmittari näyttää nollaa.'},
    translations:{
      sv:{prompt:'Bör du vänta bakom raden av trianglar medan den blå bilen passerar i det körfält du tänker svänga in i?',
        description:'En blå bil passerar sidovägens mynning från vänster till höger. Framför dig finns en rad vita trianglar och till höger står ett väjningspliktsmärke. Hastighetsmätaren visar noll.',
        explanation:'Den blå bilen är redan framme vid korsningen. Låt den passera och kontrollera att luckan är tillräcklig innan du kör ut.'},
      en:{prompt:'Should you wait behind the row of triangles while the blue car passes through the lane you intend to join?',
        description:'A blue car passes the mouth of the side road from left to right. A row of white triangles lies ahead, with a give-way sign on the right. The speedometer reads zero.',
        explanation:'The blue car has already reached the junction. Let it pass and check that there is a sufficient gap before moving off.'},
    },
    prompt:'Onko tässä perusteltua odottaa kolmiorivin takana, kun sininen auto ajaa juuri sen kaistan kautta, jolle haluat kääntyä?', correct:0,
    explanation:'Sininen auto on jo liittymän kohdalla. Anna sen ohittaa ja tarkista vapaa väli ennen liikkeellelähtöä.', section:'25 § ja liite 3.2, B5',
  },
  {
    id:'kuva-harjuntie-oma-kaista', kind:'picture', scene:{scenarioId:right,description:'Oikea käännös on tehty. Harjuntien katkoviiva on vasemmalla, valkoinen reunaviiva oikealla ja 80-merkki edessä. Nopeusmittari näyttää 21 km/h.'},
    translations:{
      sv:{prompt:'Måste du komma upp i 80 km/h direkt efter svängen när du ser 80-skylten?',
        description:'Högersvängen är avslutad. Harjunties streckade mittlinje syns till vänster, en vit kantlinje till höger och en 80-skylt längre fram. Hastighetsmätaren visar 21 km/h.',
        explanation:'Märket anger högsta tillåtna hastighet. Anpassa accelerationen till sikten, vägen och den övriga trafiken.'},
      en:{prompt:'Does the 80 km/h sign require you to reach 80 km/h immediately after the turn?',
        description:'You have completed the right turn. The broken centre line on Harjuntie is on your left, a white edge line is on your right and an 80 km/h sign is ahead. The speedometer reads 21 km/h.',
        explanation:'The sign gives the maximum permitted speed. Adjust your acceleration to the visibility, the road and the surrounding traffic.'},
    },
    prompt:'Velvoittaako 80-merkki saavuttamaan 80 km/h välittömästi käännöksen jälkeen?', correct:1,
    explanation:'Merkki kertoo suurimman sallitun nopeuden. Sovita kiihdytys näkyvyyteen, tiehen ja muuhun liikenteeseen.', section:'5 § ja liite 3.3, C32',
  },
  {
    id:'kuva-harjuntie-ensimmainen', kind:'picture', scene:{scenarioId:left,description:'Sininen auto kulkee lähikaistalla vasemmalta oikealle. Oman auton nopeus on 11 km/h, vasen vilkku on päällä ja väistämisviivan kolmiot näkyvät edessä.'},
    translations:{
      sv:{prompt:'Räcker det att veta att den blå bilen snart har passerat i det närmaste körfältet för att börja svänga vänster?',
        description:'En blå bil kör från vänster till höger i det närmaste körfältet. Din bil kör i 11 km/h med vänster blinkers på. Väjningslinjens trianglar syns framför dig.',
        explanation:'Du korsar först det närmaste körfältet och svänger sedan in i det bortre. Kontrollera att det finns en tillräcklig lucka åt båda hållen innan du börjar svänga.'},
      en:{prompt:'Is it enough to know that the blue car will soon be clear of the junction before you start your left turn?',
        description:'A blue car travels from left to right in the near lane. Your speed is 11 km/h, your left indicator is on and the triangles of the give-way line are ahead.',
        explanation:'You cross the near lane before joining the far lane. Check for a sufficient gap in both directions before starting the turn.'},
    },
    prompt:'Riittääkö vasemman käännöksen aloittamiseen tieto, että sininen auto on kohta poissa lähikaistalta?', correct:1,
    explanation:'Käännöksessä ylität ensin lähikaistan ja liityt kauemmalle kaistalle. Varmista ennen käännöstä riittävä väli kummassakin suunnassa.', section:yieldSign,
  },
  {
    id:'kuva-harjuntie-oikealta', kind:'picture', scene:{scenarioId:left,description:'Katse on oikealle. Sinisen auton takavalot näkyvät toisella kaistalla ja punaruskean auton ajovalot sen vieressä toisella kaistalla. Oma vilkku osoittaa vasemmalle.'},
    translations:{
      sv:{prompt:'Måste du ta hänsyn till den rödbruna bilen som närmar sig även om den blå bilen kör bort från korsningen?',
        description:'Du tittar åt höger. Den blå bilens baklyktor syns i det ena körfältet och den rödbruna bilens strålkastare i det andra. Din vänstra blinkers är på.',
        explanation:'Den rödbruna bilen närmar sig i det körfält du ska svänga in i. Bedöm om du hinner köra ut utan att hindra den.'},
      en:{prompt:'Do you need to account for the approaching reddish-brown car even though the blue car is moving away from the junction?',
        description:'You are looking right. The rear lights of the blue car are visible in one lane and the headlights of the reddish-brown car in the other. Your left indicator is on.',
        explanation:'The reddish-brown car is approaching in the lane you intend to join. Judge whether you have enough time to pull out without impeding it.'},
    },
    prompt:'Onko punaruskean auton lähestyminen otettava huomioon, vaikka sininen auto jatkaa poispäin liittymästä?', correct:0,
    explanation:'Punaruskea auto lähestyy juuri sitä kaistaa pitkin, jolle aiot kääntyä. Arvioi, jääkö liittymiseen aikaa sen kulkua häiritsemättä.', section:yieldSign,
  },
  {
    id:'kuva-harjuntie-pieni-vali', kind:'picture', scene:{scenarioId:left,description:'Oikean olan yli näkyy lähellä punaruskean auton keula. Sininen auto loittonee toisella kaistalla. Oma auto liikkuu edelleen vasemmalle kääntyen.'},
    translations:{
      sv:{prompt:'Borde föraren ha låtit den rödbruna bilen passera sidovägen innan föraren svängde in i dess körfält?',
        description:'Över höger axel ser du fronten på en rödbrun bil på nära håll. En blå bil kör bort i det andra körfältet. Din bil är fortfarande på väg genom vänstersvängen.',
        explanation:'Den rödbruna bilen måste bromsa på grund av svängen. Föraren borde ha väntat på en tillräcklig lucka på sidovägen.'},
      en:{prompt:'Should the driver have let the reddish-brown car pass the side road before turning into its lane?',
        description:'Looking over your right shoulder, you can see the front of a reddish-brown car close by. A blue car is moving away in the other lane. Your car is still making the left turn.',
        explanation:'The reddish-brown car has to brake because of the turn. The driver should have waited on the side road for a sufficient gap.'},
    },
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
