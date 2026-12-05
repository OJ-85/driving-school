import { cycleCrossingId, cycleCrossingText, unsignedCycleId, unsignedCycleText } from './cycle-crossing-practice'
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

const equalJunctionGoal = {sv:'Kontrollera sidogatorna och låt bilen från höger köra först.', en:'Check the side streets and let the car from the right go first.'}
const yieldJunctionGoal = {sv:'Välj en lucka vid väjningspliktsmärket så att den korsande trafiken kan fortsätta.', en:'Choose a gap at the give-way sign that allows crossing traffic to continue.'}
const snowbankJunctionGoal = {sv:'Kontrollera sidogatan bakom snövallen innan du korsar den andra bilens färdväg.', en:'Check the side street hidden by the snowbank before your paths cross.'}
const stopJunctionGoal = {sv:'Stanna vid linjen och kontrollera sikten innan du kör vidare.', en:'Stop at the line and check the view before moving off.'}
const priorityRoadGoal = {sv:'Följ hur förkörsrätten ändras mellan de två korsningarna.', en:'Track how priority changes between the two junctions.'}
const curbDepartureGoal = {sv:'Kontrollera den övriga trafiken och välj en säker lucka innan du kör ut.', en:'Check the other traffic and choose a safe gap to pull out.'}

const leftTurnGoal = {sv:'Placera bilen inför vänstersvängen och välj tidpunkten med hänsyn till mötande trafik.', en:'Position the car for a left turn and time it around oncoming traffic.'}
const cycleCrossingGoal = {sv:'Kontrollera cykelbanan innan du svänger över den.', en:'Check the cycle path before turning across it.'}
const crosswalkGoal = {sv:'Anpassa farten efter den gående och lämna övergångsstället fritt.', en:'Adjust your approach to the pedestrian’s movement and keep the crossing clear.'}
const screenedCrosswalkGoal = {sv:'Stanna bredvid skåpbilen som står före övergångsstället och kontrollera området den skymmer.', en:'Stop alongside the van waiting before the crossing and check the area it hides.'}
const duskCrosswalkGoal = {sv:'Kontrollera båda ändarna av övergångsstället i skymningen och anpassa farten efter sikten.', en:'Look at both ends of the crossing at dusk and adjust your speed to the visibility.'}
const schoolZoneGoal = {sv:'Följ barnens rörelser och håll en fart som gör att du hinner stanna.', en:'Watch the children’s movements and choose a speed that allows you to stop in time.'}
const thirdExitGoal = {sv:'Kör in i en säker lucka och blinka höger i rätt tid för tredje avfarten.', en:'Enter in a clear gap and time your right signal for the third exit.'}
const roundaboutGoal = {sv:'Öva både på att köra in i rondellen och på att lämna den.', en:'Practise entering the roundabout and leaving it as two separate manoeuvres.'}
const firstExitGoal = {sv:'Visa i god tid att du tänker ta första avfarten.', en:'Signal early enough for others to anticipate your first exit.'}

export const junctionQuestions: TextQuestion[] = [
  {
    kind:'text', ...equalJunction, id:'risteys-leveys', section:'24 §',
    translations:{
      sv:{prompt:'En vanlig sidogata ansluter från höger till den breda gata där du kör. Korsningen har varken trafikljus eller märken som anger förkörsrätt. Vad avgör körordningen?',
        choices:['Jag väjer för fordon som närmar sig från höger.', 'Den som kör på den bredare gatan får köra först.', 'Den som först kommer fram till korsningen får köra först.'],
        explanation:'Skillnaden i gatubredd ger ingen förkörsrätt. Här är det riktningen som fordonet kommer från som avgör.', driveGoal:equalJunctionGoal.sv},
      en:{prompt:'An ordinary side street joins your wider street from the right. There are no traffic lights or priority signs. What determines who goes first?',
        choices:['I give way to a vehicle approaching from the right.', 'The driver on the wider street goes first.', 'Whoever reaches the junction first goes first.'],
        explanation:'The difference in street widths does not give priority. At this junction the direction the vehicle comes from matters.', driveGoal:equalJunctionGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du kör rakt fram i en T-korsning. Gatan från höger slutar vid korsningen. En bil därifrån tänker svänga in framför dig. Gatorna är likvärdiga. Hur gör du?',
        choices:['Jag kör först eftersom min gata fortsätter rakt fram.', 'Jag låter bilen från höger svänga först.', 'Jag förväntar mig att bilen från höger stannar eftersom den gatan tar slut.'],
        explanation:'T-korsningens form ger inte automatiskt väjningsplikt åt trafiken på gatan som tar slut. Bilen från höger korsar din färdlinje.', driveGoal:equalJunctionGoal.sv},
      en:{prompt:'You are going straight through a T-junction. The street on your right ends here, and a car approaching from that street intends to turn across your path. The streets have equal priority. What do you do?',
        choices:['I go first because my street continues straight ahead.', 'I let the car from my right turn first.', 'I expect the car from my right to stop because its street ends.'],
        explanation:'The shape of the T-junction does not give the terminating street an automatic duty to give way. The car from your right crosses your path.', driveGoal:equalJunctionGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du närmar dig en korsning med väjningsplikt utmärkt med triangel. En bil på den korsande gatan kommer från vänster och fortsätter rakt fram. Vad gör du?',
        choices:['Jag kör först eftersom jag är till höger om den andra bilen.', 'Jag väntar bara om bilen från vänster blinkar.', 'Jag ger bilen från vänster plats och väntar vid behov.'],
        explanation:'Väjningsmärket gäller också trafik som närmar sig från vänster på den korsande vägen.', driveGoal:yieldJunctionGoal.sv},
      en:{prompt:'You approach a give-way sign. A car on the cross street is coming from the left and going straight on. What do you do?',
        choices:['I go first because I am on the other car’s right.', 'I wait only if the car from the left is indicating.', 'I leave room for the car from the left and wait if necessary.'],
        explanation:'The give-way sign also requires you to yield to traffic approaching from the left on the crossing road.', driveGoal:yieldJunctionGoal.en},
    },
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
    translations:{
      sv:{prompt:'Vid ett väjningsmärke ser du bra längs båda sidogatorna. Korsningen och passagerna är fria. Hur kan du fortsätta?',
        choices:['Jag kan fortsätta med en fart som passar situationen.', 'Varje bil måste alltid stanna i höjd med märket.', 'Jag kan öka farten redan innan jag kontrollerar sidogatorna.'],
        explanation:'Märket anger väjningsplikt. När sikten räcker och det inte finns någon att väja för krävs inget stopp.', driveGoal:yieldJunctionGoal.sv},
      en:{prompt:'At a give-way sign you have a clear view along both side streets. The junction and crossing points are clear. How may you proceed?',
        choices:['I may continue at a speed suited to the situation.', 'Every car must always stop level with the sign.', 'I can accelerate before checking the side streets.'],
        explanation:'The sign imposes a duty to give way. With adequate visibility and nobody to yield to, a stop is not required.', driveGoal:yieldJunctionGoal.en},
    },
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
    translations:{
      sv:{prompt:'Ett STOP-märke står flera meter före den målade stopplinjen. Var måste bilen stanna?',
        choices:['Enbart intill vägmärket.', 'Vid stopplinjen.', 'På första platsen där jag ser längs sidogatan, även om jag kör förbi linjen.'],
        explanation:'Stopplinjen bestämmer var du ska stanna. Kontrollera sedan att du kan köra in i korsningen säkert.', driveGoal:stopJunctionGoal.sv},
      en:{prompt:'A STOP sign stands several metres before a painted stop line. Where must you stop the car?',
        choices:['Only beside the sign.', 'At the stop line.', 'At the first point where I can see along the side street, even if I pass the line.'],
        explanation:'The stop line determines where you must stop. Then check that you can enter the junction safely.', driveGoal:stopJunctionGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du närmar dig en vanlig gatukorsning med STOP-märke men utan stopplinje. Var stannar du?',
        choices:['Alltid i höjd med märket oavsett vad jag ser därifrån.', 'Först mitt på den korsande vägen så att jag ser åt båda hållen.', 'Strax före korsningen på en plats där jag har god sikt längs den korsande vägen.'],
        explanation:'När stopplinje saknas ska du stanna före korsningen och välja plats utifrån sikten längs den korsande vägen.', driveGoal:stopJunctionGoal.sv},
      en:{prompt:'You approach an ordinary street junction with a STOP sign but no stop line. Where do you stop?',
        choices:['Always level with the sign regardless of the view from there.', 'Only in the middle of the crossing road so I can see both directions.', 'Just before the junction at a point with a good view along the crossing road.'],
        explanation:'Without a line, stop before the junction and choose the position according to your view of the crossing traffic.', driveGoal:stopJunctionGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du har väntat stillastående vid en STOP-korsning, en billängd före stopplinjen. Bilen framför kör iväg. Vad måste du fortfarande göra?',
        choices:['Stanna med min egen bil vid linjen och bedöma om luckan räcker.', 'Följa den andra bilen över linjen utan att stanna.', 'Stanna vid linjen bara om jag ser ett fordon på sidogatan.'],
        explanation:'Att bilen framför stannade eller att du väntade i kön före linjen uppfyller inte kravet att stanna med din egen bil vid linjen.', driveGoal:stopJunctionGoal.sv},
      en:{prompt:'You waited in a queue at a STOP junction one car length before the stop line. The car ahead moves off. What must you still do?',
        choices:['Stop my own car at the line and assess the gap.', 'Follow the other car across the line without stopping.', 'Stop at the line only if I see a vehicle on the side street.'],
        explanation:'Neither the other car’s stop nor your wait in the queue before the line fulfils your obligation to stop your own vehicle at the line.', driveGoal:stopJunctionGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du har passerat märket som anger att en väg med förkörsrätt upphör. Nästa vanliga korsning saknar märken. En bil kommer från höger. Vem ska väja?',
        choices:['Bilen från höger eftersom jag nyss körde på en väg med förkörsrätt.', 'Jag, eftersom korsningen nu är likvärdig.', 'Den förare vars gata har lägre hastighetsgräns.'],
        explanation:'Den tidigare förkörsrätten upphör vid märket. I den här korsningen gäller skyldigheten att väja för trafik från höger.', driveGoal:priorityRoadGoal.sv},
      en:{prompt:'You passed the sign marking the end of a priority road. The next ordinary junction is unsigned. A car is coming from the right. Who must give way?',
        choices:['The car from the right, because I was on the priority road earlier.', 'I must, because this junction has equal priority.', 'The driver whose street has the lower speed limit.'],
        explanation:'Your previous priority ends at the sign. At the junction described here you must give way to traffic from the right.', driveGoal:priorityRoadGoal.en},
    },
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
    translations:{
      sv:{prompt:'Ett fordon närmar sig på den korsande vägen och du ska väja. Hur gör du din avsikt tydlig för föraren i god tid?',
        choices:['Jag håller oförändrad fart så nära korsningen som möjligt.', 'Jag blinkar med strålkastarna och fortsätter utan att sakta ner.', 'Jag sänker farten tydligt eller stannar.'],
        explanation:'Genom att i god tid sakta ner tydligt eller stanna visar du andra att du tänker väja.', driveGoal:yieldJunctionGoal.sv},
      en:{prompt:'A vehicle is approaching on the crossing road and you must give way. How do you make your intention clear to its driver in good time?',
        choices:['I maintain my speed until I am as close as possible.', 'I flash my headlights and continue without slowing.', 'I slow down noticeably or stop.'],
        explanation:'Slowing clearly in good time or stopping shows other road users that you intend to give way.', driveGoal:yieldJunctionGoal.en},
    },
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
    translations:{
      sv:{prompt:'Vid ett väjningsmärke skymmer en snövall sidogatan till vänster. Det är fritt till höger. Hur fortsätter du?',
        choices:['Jag saktar ner så att jag också kan kontrollera åt vänster och väja.', 'Jag bedömer luckan enbart utifrån vyn åt höger och accelererar.', 'Jag litar på föraren bakom mig i spegeln och följer den förarens tecken.'],
        explanation:'När sikten är skymd behöver du mer tid för att bedöma situationen. Se till att du kan stanna innan du korsar den andra trafikens färdlinje.', driveGoal:snowbankJunctionGoal.sv},
      en:{prompt:'At a give-way sign a snowbank blocks your view along the left side street. The right side is clear. How do you proceed?',
        choices:['I slow down so I can check the left as well and give way.', 'I choose a gap based only on the view to the right and accelerate.', 'I rely on the driver behind me in the mirror and follow their signal.'],
        explanation:'Restricted visibility increases the time you need to assess the situation. Keep enough room to stop before the path of crossing traffic.', driveGoal:snowbankJunctionGoal.en},
    },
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
    translations:{
      sv:{prompt:'På andra sidan korsningen står kön stilla direkt efter korsningen. Din bil skulle blockera den korsande trafiken även om det annars är din tur att köra. Vad gör du?',
        choices:['Jag kör in i korsningen för att reservera en plats i kön.', 'Jag väntar före korsningen tills det finns plats på andra sidan.', 'Jag kör ut i det korsande körfältet och slår på varningsblinkers.'],
        explanation:'Bedöm också utrymmet efter korsningen. Kör inte in i en kö så att du spärrar vägen för korsande trafik.', driveGoal:equalJunctionGoal.sv},
      en:{prompt:'A stationary queue starts immediately beyond the junction. You would block crossing traffic even though you could otherwise go now. What do you do?',
        choices:['I enter the junction to reserve a place in the queue.', 'I wait before the junction until there is room on the other side.', 'I drive into the crossing lane and switch on the hazard lights.'],
        explanation:'Check the space on the exit side as well. Do not enter a congested junction if doing so would block the crossing road.', driveGoal:equalJunctionGoal.en},
    },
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
    translations:{
      sv:{prompt:'Jag kör ut från en parkeringsplats till en gata. En bil närmar sig från vänster och det finns inget väjningsmärke vid utfarten. Vem väntar?',
        choices:['Bilen på gatan eftersom jag kommer från höger.', 'Den förare som har lägre hastighetsgräns.', 'Jag väntar eftersom jag kör ut från en parkeringsplats.'],
        explanation:'Den som kör ut från ett parkeringsområde till en väg ska väja för trafiken på vägen. Den skyldigheten gäller även utan väjningsmärke.', driveGoal:curbDepartureGoal.sv},
      en:{prompt:'I am leaving a car park to enter a street. A car approaches from the left and there is no give-way sign at the exit. Who waits?',
        choices:['The driver on the street because I am on their right.', 'The driver with the lower speed limit.', 'I wait because I am leaving a car park.'],
        explanation:'A driver entering a road from a parking area must give way to traffic on the road. No separate give-way sign is needed.', driveGoal:curbDepartureGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du ska svänga vänster. En mötande bil fortsätter rakt fram och era färdvägar korsas. Det finns varken trafikljus eller väjningspliktsmärken. Hur gör du?',
        choices:['Jag väntar på en lucka där den mötande bilen kan fortsätta obehindrat.', 'Jag svänger framför bilen om jag slog på blinkern först.', 'Jag svänger först eftersom den mötande bilen redan har saktat in före korsningen.'],
        explanation:'När du svänger vänster ska du väja för mötande trafik. Det gäller även om du blinkar eller den mötande föraren saktar in.', driveGoal:leftTurnGoal.sv},
      en:{prompt:'You want to turn left. An oncoming car is going straight ahead and your paths cross. There are no traffic lights or give-way signs. What do you do?',
        choices:['I wait for a gap that lets the oncoming car continue unhindered.', 'I turn across its path if I started indicating first.', 'I turn first because the oncoming driver has already slowed for the junction.'],
        explanation:'When turning left you must give way to oncoming traffic. Your indicator and the other driver’s cautious speed do not change who gives way.', driveGoal:leftTurnGoal.en},
    },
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
    translations:{
      sv:{prompt:'En tvåvägsgata har ett körfält i vardera riktningen och en mittlinje. Var placerar du bilen före en vänstersväng?',
        choices:['Jag kör över mittlinjen till de mötandes körfält.', 'Jag placerar mig i god tid intill mittlinjen på min egen sida.', 'Jag håller till höger för att kunna ta fart inför svängen.'],
        explanation:'Placera bilen strax till höger om mittlinjen före vänstersvängen. Kontrollera övrig trafik innan du flyttar dig.', driveGoal:leftTurnGoal.sv},
      en:{prompt:'A two-way street has one lane in each direction and a centre line. Where do you position the car before turning left?',
        choices:['I cross the centre line into the oncoming lane.', 'I move up to the centre line on my own side in good time.', 'I keep to the right edge to build up speed for the turn.'],
        explanation:'Approach a left turn just to the right of the centre line. Check other traffic before moving across.', driveGoal:leftTurnGoal.en},
    },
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
    translations:{
      sv:{prompt:'En enkelriktad gata saknar körfältspilar och märken som anvisar annan placering. Var placerar du personbilen före en vänstersväng?',
        choices:['Mitt på körbanan som på en dubbelriktad gata.', 'Vid högra kanten oavsett åt vilket håll jag ska svänga.', 'Vid körbanans vänstra kant.'],
        explanation:'På en enkelriktad körbana ska du placera dig vid vänster kant inför en vänstersväng. Ta dig dit i god tid när det är säkert.', driveGoal:leftTurnGoal.sv},
      en:{prompt:'A one-way street has no lane arrows or signs directing where to position your car. Where do you start a left turn?',
        choices:['From the middle of the carriageway as on a two-way street.', 'From the right edge regardless of which way I am turning.', 'From the left edge of the carriageway.'],
        explanation:'On a one-way carriageway, approach a left turn from the left edge. Move into position safely and in good time.', driveGoal:leftTurnGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du ska svänga höger på en vanlig gata. Det finns inga körfältspilar, cykelfält eller andra arrangemang som påverkar placeringen. Var placerar du bilen?',
        choices:['Jag placerar mig vid körbanans högra kant i god tid.', 'Jag kör nära mittlinjen och gör en vid högersväng.', 'Jag stannar mitt i korsningen tills jag ser vilket körfält jag ska in i.'],
        explanation:'Placera dig vid körbanans högra kant före korsningen. Kontrollera också om någon närmar sig längs sidan av bilen.', driveGoal:cycleCrossingGoal.sv},
      en:{prompt:'You are turning right on an ordinary street. There are no lane arrows, cycle lanes or other markings affecting your approach. Where do you position the car?',
        choices:['I move to the right edge of the carriageway in good time.', 'I keep near the centre line and swing out to the right.', 'I stay in the middle of the junction until I can see my exit lane.'],
        explanation:'Approach the right turn from the right edge of the carriageway. Check for anyone coming up alongside you.', driveGoal:cycleCrossingGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du svänger in på en gata med två körfält i din färdriktning. Inga märken eller vägmarkeringar styr valet. Vilket körfält väljer du?',
        choices:['Jag får välja vilket som helst även om bilen bredvid måste väja.', 'Jag väljer ett lämpligt körfält med hänsyn till övrig trafik.', 'Jag måste alltid välja vänster körfält oavsett övrig trafik.'],
        explanation:'När flera körfält leder åt samma håll får du välja ett lämpligt körfält. Ta hänsyn till de andra fordonens färdvägar när du väljer.', driveGoal:leftTurnGoal.sv},
      en:{prompt:'You are turning onto a street with two lanes in your direction. No signs or markings direct your choice. Which lane do you turn into?',
        choices:['I can choose either lane even if I force the driver beside me to give way.', 'I can choose a suitable lane, taking other traffic into account.', 'I must always take the left lane regardless of other traffic.'],
        explanation:'When several lanes lead in your direction you may select a suitable one. Consider the paths of other vehicles when choosing.', driveGoal:leftTurnGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du ska svänga höger. En cyklist på cykelbanan i samma riktning fortsätter rakt fram över gatan du ska svänga in på. Hur gör du?',
        choices:['Jag svänger först eftersom jag kör bil på körbanan.', 'Jag svänger framför cyklisten så länge jag blinkar.', 'Jag låter cyklisten fortsätta innan jag korsar cyklistens färdväg.'],
        explanation:'Som svängande förare ska du väja för cyklisten som korsar gatan. Kontrollera höger sida också precis före svängen.', driveGoal:cycleCrossingGoal.sv},
      en:{prompt:'You are turning right. A cyclist travelling in the same direction on a cycle path continues straight across the street you are turning into. What do you do?',
        choices:['I turn first because I am driving on the carriageway.', 'I turn in front of the cyclist as long as I indicate.', 'I let the cyclist continue before crossing their path.'],
        explanation:'As the turning driver you must give way to the cyclist crossing the road. Check your right side again just before turning.', driveGoal:cycleCrossingGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du ska svänga in på en sidogata. En gående korsar dess körbana i korsningen och det finns inget markerat övergångsställe. Vad är du skyldig att göra?',
        choices:['Jag väjer för den gående när jag svänger.', 'Jag väjer bara om den gående befinner sig på ett övergångsställe.', 'Jag kör framför den gående om jag redan har börjat svänga.'],
        explanation:'När du svänger ska du väja för en gående som korsar vägen du svänger in på, även där det saknas ett övergångsställe.', driveGoal:crosswalkGoal.sv},
      en:{prompt:'You are turning into a side street. A pedestrian is crossing its carriageway at the junction, where there is no marked crossing. What is your duty?',
        choices:['I give way to the pedestrian as I turn.', 'I give way only if the pedestrian is on a marked crossing.', 'I drive in front of the pedestrian if I have already started turning.'],
        explanation:'When turning you must give way to a pedestrian crossing the road you are entering, even without a marked pedestrian crossing.', driveGoal:crosswalkGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du svänger av körbanan in på en gård. En cyklist på vägrenen bredvid dig fortsätter rakt fram och närmar sig infarten. Vem ska väja?',
        choices:['Cyklisten ska väja eftersom jag ska in på gården.', 'Jag låter cyklisten fortsätta innan jag svänger över cyklistens färdväg.', 'Den som gav tecken först får köra först.'],
        explanation:'När du svänger av körbanan ska du också väja för en cyklist på vägrenen. Kontrollera sidan och döda vinkeln.', driveGoal:cycleCrossingGoal.sv},
      en:{prompt:'You are turning off the carriageway into a property. A cyclist riding straight along the shoulder beside you is approaching the entrance. Who gives way?',
        choices:['The cyclist gives way because I am entering the property.', 'I let the cyclist continue before turning across their path.', 'Whoever signalled first goes first.'],
        explanation:'When turning off the carriageway you must also give way to a cyclist using the shoulder. Check beside the car and in the blind spot.', driveGoal:cycleCrossingGoal.en},
    },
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
    translations:{
      sv:{prompt:'När ger du tecken för en vänstersväng?',
        choices:['Först när bilens framhjul redan har vridits åt vänster.', 'Bara om det finns ett annat motorfordon bakom mig.', 'I så god tid att andra förstår min avsikt, och jag fortsätter blinka under svängen.'],
        explanation:'Tecknet berättar vad du tänker göra. Också mötande och trafikanter från sidan ska hinna uppfatta det.', driveGoal:leftTurnGoal.sv},
      en:{prompt:'When do you signal for a left turn?',
        choices:['Only once the front wheels have already turned.', 'Only if there is another motor vehicle behind me.', 'Early enough for others to understand my intention, keeping the signal on throughout the turn.'],
        explanation:'The signal tells others what you intend to do. Road users approaching from the side or from ahead also need time to see it.', driveGoal:leftTurnGoal.en},
    },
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
    translations:{
      sv:{prompt:'Vid infarten till en rondell står ett väjningspliktsmärke. Du har saktat in och ser att det är fritt i alla riktningar som korsar din färdväg. Måste du stanna helt före rondellen?',
        choices:['Ja, en väjningslinje innebär alltid att jag måste stanna.', 'Nej. När jag har kontrollerat att luckan är fri kan jag fortsätta med lämplig fart.', 'Bara om jag ska ta andra eller tredje avfarten.'],
        explanation:'Märket anger väjningsplikt. Genom att sakta in hinner du både kontrollera trafiken och stanna om någon närmar sig.', driveGoal:roundaboutGoal.sv},
      en:{prompt:'There is a give-way sign at a roundabout entrance. You have slowed down and can see that all approaches crossing your path are clear. Must you come to a complete stop?',
        choices:['Yes. A give-way line always requires a full stop.', 'No. Once I have checked the gap is clear I can continue at a suitable speed.', 'Only if I am taking the second or third exit.'],
        explanation:'The sign requires you to give way. Slowing down lets you check traffic and stop if someone is approaching.', driveGoal:roundaboutGoal.en},
    },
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
    translations:{
      sv:{prompt:'Ditt mål syns till vänster om rondellens mittö. Vid infarten finns ett blått märke med vita pilar i en cirkel. Hur kör du dit?',
        choices:['Jag svänger direkt vänster framför ön om ingen kommer emot.', 'Jag väljer den riktning runt ön som ger kortast väg.', 'Jag följer pilarna, passerar till höger om ön och fortsätter runt till min avfart.'],
        explanation:'Märke D2 anger den påbjudna körriktningen. I den här rondellen når du målet till vänster via tredje avfarten.', driveGoal:thirdExitGoal.sv},
      en:{prompt:'Your destination is to the left of the roundabout’s central island. At the entrance a blue sign shows white arrows in a circle. How do you reach it?',
        choices:['I turn directly left in front of the island if no one is coming towards me.', 'I go whichever way around the island is shorter.', 'I follow the arrows, passing to the right of the island and continuing around to my exit.'],
        explanation:'Sign D2 sets the compulsory direction. At this roundabout the third exit takes you to the destination on your left.', driveGoal:thirdExitGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du väntar vid ett väjningspliktsmärke. En bil i rondellen blinkar höger men är fortfarande på väg mot din infart. När kör du in?',
        choices:['När bilens rörelse och luckan visar att jag kan köra in utan att hindra den.', 'Så snart blinkern lyser första gången eftersom det betyder att bilen redan har kört ut.', 'Genast om jag också blinkar höger för att ta första avfarten.'],
        explanation:'Blinkern visar en avsikt. Bedöm också hjulens riktning, bilens färdväg och hastigheten innan du använder luckan.', driveGoal:firstExitGoal.sv},
      en:{prompt:'You are waiting at a give-way sign. A car on the roundabout is indicating right but is still heading towards your entrance. When do you enter?',
        choices:['When its movement and the available space show I can enter without impeding it.', 'At the first flash because the signal confirms the car has already left.', 'Immediately if I am also indicating right for the first exit.'],
        explanation:'The indicator tells you the driver’s intention. Check the direction of the wheels, the car’s path and its speed before taking the gap.', driveGoal:firstExitGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du ska ta tredje avfarten i en enfilig rondell. När visar höger blinkers tydligast vilken avfart du ska ta?',
        choices:['Jag börjar redan på tillfartsvägen och blinkar förbi alla tre avfarterna.', 'När jag har passerat andra avfarten, i god tid före den tredje.', 'Först efter tredje avfarten när ratten är rak.'],
        explanation:'Om du blinkar för tidigt kan den som väntar vid andra avfarten tro att du ska lämna rondellen där.', driveGoal:thirdExitGoal.sv},
      en:{prompt:'You are taking the third exit from a single-lane roundabout. When does signalling right make your intended exit clearest?',
        choices:['I start on the approach and leave the indicator on past all three exits.', 'After passing the second exit, in good time before the third.', 'Only after the third exit when the steering wheel is straight.'],
        explanation:'If you signal too early a driver waiting at the second exit may think you are leaving there.', driveGoal:thirdExitGoal.en},
    },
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
    translations:{
      sv:{prompt:'Puistotie fortsätter på motsatta sidan av rondellen i nästan samma riktning som gatan du kom från. Vilket tecken ger du när du kör ut där?',
        choices:['Inget eftersom min väg fortsätter rakt fram på kartan.', 'Jag blinkar vänster eftersom jag passerar första avfarten.', 'Jag blinkar höger eftersom jag lämnar rondellens körfält.'],
        explanation:'Du ger tecken för att visa att du lämnar rondellen. Också avfarten på motsatt sida innebär att du kör ut åt höger.', driveGoal:roundaboutGoal.sv},
      en:{prompt:'Puistotie continues on the opposite side of the roundabout, almost straight ahead from your approach. How do you signal when leaving there?',
        choices:['I do not signal because my route goes straight on the map.', 'I signal left because I am passing the first exit.', 'I signal right because I am leaving the circulating lane.'],
        explanation:'The signal announces your exit. Even when the exit is opposite your entrance, you leave the roundabout to the right.', driveGoal:roundaboutGoal.en},
    },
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
    translations:{
      sv:{prompt:'Första avfarten är full av stillastående bilar. Om du kör in nu blir du stående i vägen för trafiken i rondellen. Hur gör du vid infarten?',
        choices:['Jag väntar utanför rondellen tills jag kan fortsätta utan att blockera korsande trafik.', 'Jag kör in och tar en plats eftersom det just nu är fritt från vänster.', 'Jag kör fram till mittön och väntar där tills det blir plats i kön.'],
        explanation:'Kontrollera också utrymmet vid avfarten. En tillfällig lucka från vänster räcker inte om du sedan måste stanna i vägen för andra.', driveGoal:firstExitGoal.sv},
      en:{prompt:'The first exit is full of stationary cars. If you enter now you will stop across the path of circulating traffic. What do you do at the entrance?',
        choices:['I wait outside until I can proceed without blocking crossing traffic.', 'I enter to claim a place because no car is coming from the left just now.', 'I drive up to the central island and wait for room in the queue.'],
        explanation:'Check the space at your exit too. A gap to the left is of little use if you will immediately have to stop in someone’s path.', driveGoal:firstExitGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du började blinka höger inför avfarten. Blinkern slås av automatiskt innan du har lämnat rondellen. Vad gör du?',
        choices:['Jag låter den vara av eftersom en blinkning alltid räcker.', 'Jag slår på höger blinkers igen så att tecknet syns medan jag kör ut.', 'Jag ersätter högertecknet med en kort vänsterblinkning.'],
        explanation:'Andra ska kunna se tecknet under hela manövern. Kontrollera lampan på instrumentpanelen om blinkern slås av tidigt.', driveGoal:roundaboutGoal.sv},
      en:{prompt:'You started signalling right for your exit. The indicator cancels before you have left the roundabout. What do you do?',
        choices:['I leave it off because one flash is always enough.', 'I switch the right indicator back on so it remains visible as I leave.', 'I replace the right signal with a brief left signal.'],
        explanation:'Other road users need to see the signal throughout the manoeuvre. Check the dashboard indicator if it cancels early.', driveGoal:roundaboutGoal.en},
    },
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
    translations:{
      sv:{prompt:'En bil i rondellen närmar sig och bilen bakom dig ligger nära. Hur visar du i god tid att du tänker väja för bilen i rondellen?',
        choices:['Jag håller samma fart till väjningslinjen och bromsar alldeles framför den.', 'Jag blinkar höger i stället för att bromsa trots att jag ska ta tredje avfarten.', 'Jag lättar på gasen och saktar in i god tid så att jag vid behov kan stanna före rondellen.'],
        explanation:'Om du saktar in tidigt ser föraren i rondellen att du tänker väja och föraren bakom får tid att reagera.', driveGoal:thirdExitGoal.sv},
      en:{prompt:'A car on the roundabout is approaching and another driver is following you closely. How do you show in good time that you intend to give way?',
        choices:['I maintain my speed up to the give-way line and brake just before it.', 'I signal right instead of slowing even though I am taking the third exit.', 'I ease off the accelerator and slow early enough to stop before the roundabout if needed.'],
        explanation:'Slowing early shows the circulating driver you intend to give way and gives the driver behind time to react.', driveGoal:thirdExitGoal.en},
    },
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
    translations:{
      sv:{prompt:'Vid infarten finns ett väjningspliktsmärke. En bil i rondellen närmar sig just din infart. Hur kör du in?',
        choices:['Jag väljer en lucka där föraren i rondellen inte behöver bromsa för mig.', 'Jag kör först eftersom jag kommer från höger om bilen i rondellen.', 'Jag kör in direkt om min bil redan är förbi märket.'],
        explanation:'Väjningspliktsmärket vid din infart gäller dig. Bedöm luckan innan du kör in i rondellens körfält.', driveGoal:roundaboutGoal.sv},
      en:{prompt:'There is a give-way sign at your entrance. A car on the roundabout is approaching your entry point. How do you enter?',
        choices:['I choose a gap that allows the circulating driver to continue without braking for me.', 'I go first because I am on the circulating driver’s right.', 'I enter straight away if my car has already passed the sign.'],
        explanation:'The give-way sign at this entrance applies to you. Assess the gap before entering the circulating lane.', driveGoal:roundaboutGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du tänker lämna rondellen vid första avfarten. Hur visar du andra vart du ska?',
        choices:['Jag blinkar vänster hela tiden både in i och ut ur rondellen.', 'Jag blinkar höger så tidigt att andra hinner förstå att jag tar första avfarten.', 'Jag låter bli att blinka eftersom jag bara kör en kort sträcka i rondellen.'],
        explanation:'Ge tecken när du ska lämna rondellen. Vid första avfarten kan det annars bli mycket lite tid för andra att uppfatta tecknet.', driveGoal:firstExitGoal.sv},
      en:{prompt:'You plan to leave the roundabout at the first exit. How do you tell others where you are going?',
        choices:['I signal left continuously both on entry and on exit.', 'I signal right early enough for others to anticipate my first exit.', 'I leave the indicator off because I am only on the roundabout briefly.'],
        explanation:'Signal to leave the roundabout. At the first exit others may otherwise have very little time to see your signal.', driveGoal:firstExitGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du lämnar en rondell. En cyklist korsar avfarten längs en fortsättning på en cykelbana. Hur gör du?',
        choices:['Jag kör först eftersom de som kör in i rondellen ska väja för mig.', 'Jag väjer bara om cyklisten leder sin cykel.', 'Jag väjer för cyklisten när jag lämnar rondellen.'],
        explanation:'Kontrollera cyklister som korsar avfarten särskilt. Skyldigheten att väja vid infarten gäller en annan trafiksituation.', driveGoal:roundaboutGoal.sv},
      en:{prompt:'You are leaving a roundabout. A cyclist is riding across your exit on the continuation of a cycle path. What do you do?',
        choices:['I continue first because drivers entering the roundabout have to give way to me.', 'I give way only if the cyclist dismounts and walks the bike.', 'I give way to the cyclist as I leave the roundabout.'],
        explanation:'Look specifically for cyclists crossing your exit. The duty of drivers entering the roundabout to give way concerns a different situation.', driveGoal:roundaboutGoal.en},
    },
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
    translations:{
      sv:{prompt:'En skåpbil i körfältet bredvid står stilla precis före ett övergångsställe. Det finns varken en refug eller ett fritt körfält mellan er. Hur passerar du bilen?',
        choices:['Jag stannar innan jag passerar och kontrollerar övergångsstället.', 'Jag passerar i gångfart eftersom mitt körfält är fritt.', 'Jag passerar utan att stanna om skåpbilens bromsljus slocknar.'],
        explanation:'Skåpbilen skymmer sikten över övergångsstället. Här måste du stanna även om du ännu inte ser någon gående.', driveGoal:screenedCrosswalkGoal.sv},
      en:{prompt:'A van in the next lane has stopped immediately before a pedestrian crossing. There is no refuge island or clear lane between you. How do you pass it?',
        choices:['I stop before passing and check the crossing.', 'I pass at walking speed because my lane is clear.', 'I pass without stopping if the van’s brake lights go out.'],
        explanation:'The van blocks your view of the crossing. In this situation you must stop even if you cannot yet see a pedestrian.', driveGoal:screenedCrosswalkGoal.en},
    },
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
    translations:{
      sv:{prompt:'Mellan din färdväg och en bil som har stannat före ett övergångsställe finns en refug. Vad innebär refugen?',
        choices:['Jag får köra förbi en gående som stiger ut på övergångsstället utan att stanna.', 'Den andra bilens stopp kräver inte i sig att jag stannar, men jag ska ge de gående fri passage.', 'Jag måste alltid stanna även om det finns en refug mellan oss och jag ser att hela övergångsstället är fritt.'],
        explanation:'En refug mellan fordonen är ett undantag från skyldigheten att stanna innan du passerar det stillastående fordonet. Närma dig ändå övergångsstället försiktigt.', driveGoal:screenedCrosswalkGoal.sv},
      en:{prompt:'A refuge island separates your path from a vehicle stopped before a pedestrian crossing. What difference does the island make?',
        choices:['I may drive past a pedestrian stepping onto the crossing without stopping for them.', 'The other vehicle’s stop alone does not require me to stop, but I must give pedestrians clear passage.', 'I must always stop even with an island between us and the entire crossing visibly clear.'],
        explanation:'An island between the vehicles is an exception to the duty to stop before passing the stopped vehicle. Still approach the crossing with care.', driveGoal:screenedCrosswalkGoal.en},
    },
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
    translations:{
      sv:{prompt:'I skymningen skymmer en buske gathörnet och en del av övergångsstället. Inget fordon står stilla framför det. Hur närmar du dig?',
        choices:['Jag håller hastighetsgränsen tills jag ser en gående.', 'Det räcker att byta strålkastarläge för att körningen ska vara säker.', 'Jag saktar in och stannar vid behov före övergångsstället.'],
        explanation:'Också andra sikthinder än ett stillastående fordon kräver att du saktar in. Stanna vid behov så att du kan kontrollera att det är säkert att passera.', driveGoal:duskCrosswalkGoal.sv},
      en:{prompt:'At dusk a bush hides the street corner and part of the pedestrian crossing. No vehicle is stopped in front of it. How do you approach?',
        choices:['I keep driving at the speed limit until I see a pedestrian.', 'Changing my headlight setting alone makes it safe to continue.', 'I slow down and, if necessary, stop before the crossing.'],
        explanation:'Other obstructions to visibility also require you to slow down. Stop if needed so you can check that it is safe to pass.', driveGoal:duskCrosswalkGoal.en},
    },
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
    translations:{
      sv:{prompt:'En person har stigit av cykeln och leder den ut på övergångsstället. Hur ska du behandla personen?',
        choices:['Jag ger personen fri passage som gående.', 'Jag tillämpar väjningsregeln för någon som cyklar på en cykelbana.', 'Jag väntar bara om personen lämnar cykeln vid vägkanten.'],
        explanation:'Den som leder en cykel är enligt lagen gående. Att personen har cykeln med sig ändrar inte vad som gäller vid övergångsstället.', driveGoal:crosswalkGoal.sv},
      en:{prompt:'Someone has dismounted and is walking their bicycle onto a pedestrian crossing. How do you treat them?',
        choices:['I give them clear passage as a pedestrian.', 'I apply the give-way rule for someone riding on a cycle path.', 'I wait only if they leave the bicycle at the roadside.'],
        explanation:'The law treats a person walking a bicycle as a pedestrian. Taking the bicycle with them does not change their status on the crossing.', driveGoal:crosswalkGoal.en},
    },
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
    translations:{
      sv:{prompt:'En passagerare vill stiga av tre meter före ett övergångsställe. Det finns inget trafikhinder och ingen nödsituation. Vad gör du?',
        choices:['Jag stannar där om jag lämnar motorn i gång.', 'Jag väljer en plats där det är tillåtet att stanna.', 'Jag stannar en kort stund med varningsblinkers på.'],
        explanation:'Du får inte stanna för att släppa av en passagerare inom fem meter före övergångsstället. Det fria utrymmet förbättrar sikten.', driveGoal:'Välj en plats vid kanten minst fem meter före övergångsstället.'},
      en:{prompt:'A passenger asks to get out three metres before a pedestrian crossing. There is no traffic obstruction or emergency. What do you do?',
        choices:['I stop there if I keep the engine running.', 'I choose a place where stopping is allowed.', 'I stop there briefly with my hazard lights on.'],
        explanation:'You may not stop to drop off a passenger within five metres before a pedestrian crossing. Keeping that space free improves visibility.', driveGoal:'Choose a kerbside spot at least five metres before the crossing.'},
    },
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
    translations:{
      sv:{prompt:'En gående stiger ut på övergångsstället när du närmar dig. Om du stannar hamnar du mindre än fem meter före övergångsstället. Vad gör du?',
        choices:['Jag fortsätter eftersom man aldrig får stå inom fem meter.', 'Jag stannar först på övergångsstället så att området före det förblir fritt.', 'Jag stannar vid behov för att ge den gående fri passage.'],
        explanation:'Du får stanna för att fullgöra din väjningsplikt. Lämna den gåendes väg över gatan fri.', driveGoal:crosswalkGoal.sv},
      en:{prompt:'A pedestrian steps onto a crossing as you approach. Stopping would put you less than five metres before the crossing. What do you do?',
        choices:['I continue because stopping within five metres is never permitted.', 'I stop on the crossing itself to leave the five metres before it empty.', 'I stop if needed to give the pedestrian clear passage.'],
        explanation:'You may stop to fulfil your duty to give way. Keep the pedestrian’s route across the road clear.', driveGoal:crosswalkGoal.en},
    },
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
    translations:{
      sv:{prompt:'En gående med käpp tar sig långsamt över ett övergångsställe. Du skulle precis hinna köra framför personen. Hur gör du?',
        choices:['Jag låter personen korsa min färdväg i sin egen takt.', 'Jag kör förbi framför personen om jag hinner före nästa steg.', 'Jag tutar så att personen skyndar sig över gatan.'],
        explanation:'Fri passage innebär att den gående kan fortsätta utan att behöva akta sig för en bil som kör framför. Anpassa farten efter den gående.', driveGoal:crosswalkGoal.sv},
      en:{prompt:'A pedestrian with a walking stick is crossing slowly. You could just squeeze through in front of them. What do you do?',
        choices:['I let them cross my path at their own pace.', 'I drive in front if I can get through before their next step.', 'I sound the horn to hurry them across.'],
        explanation:'Clear passage means the pedestrian can continue without having to avoid a car cutting in front. Adjust your approach to their pace.', driveGoal:crosswalkGoal.en},
    },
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
    translations:{
      sv:{prompt:'Ett barn springer efter en boll på gångbanan mot körbanans kant. Hur förbereder du dig?',
        choices:['Jag håller farten tills barnet sätter foten på körbanan.', 'Jag saktar in i god tid och är beredd att stanna.', 'Jag kör närmare kanten för att barnet ska se bilen.'],
        explanation:'Barnet kan snabbt ändra riktning. Du ska vara särskilt försiktig när du närmar dig barn.', driveGoal:schoolZoneGoal.sv},
      en:{prompt:'A child is chasing a ball along the pavement towards the edge of the carriageway. How do you prepare?',
        choices:['I maintain my speed until the child steps onto the carriageway.', 'I slow down early and prepare to stop.', 'I move closer to the edge so the child notices the car.'],
        explanation:'A child’s direction can change suddenly. Drivers must take particular care when approaching children.', driveGoal:schoolZoneGoal.en},
    },
    prompt:'Lapsi juoksee jalkakäytävällä kohti ajoradan reunaa pallon perässä. Miten valmistaudut?',
    choices:[
      'Pidän nopeuden ennallaan, kunnes lapsi koskettaa ajorataa.',
      'Hiljennän ajoissa ja varaudun pysähtymään.',
      'Siirryn lähemmäs reunaa, jotta lapsi huomaa auton.',
    ],
    correct:1, explanation:'Lapsen liikesuunta voi muuttua nopeasti. Lapsia lähestyvän kuljettajan on oltava erityisen varovainen.',
  },
  {
    kind:'text', driveId:cycleCrossingId, driveGoal:cycleCrossingText.fi.goal, id:'pyora-jatkeen-merkki', section:'liite 3.2, B7',
    translations:{
      sv:{prompt:'Du kör rakt fram. Före en fortsättning på en cykelbana finns märke B7 som anger väjningsplikt vid en plats där cyklister korsar vägen. En cyklist håller på att korsa körbanan där. Vad gör du?',
        choices:['Jag kräver att cyklisten leder cykeln för att jag ska väja.', 'Jag väjer bara om jag ska svänga.', 'Jag väjer för cyklisten.'],
        explanation:'B7 anger att du ska väja för cyklister som korsar körbanan på fortsättningen på cykelbanan. Lägg märke till märket också när du kör rakt fram.', driveGoal:cycleCrossingText.sv.goal},
      en:{prompt:'You are driving straight ahead. Sign B7 before the continuation of a cycle path requires drivers to give way at this cycle crossing. A cyclist is riding across there. What do you do?',
        choices:['I insist the cyclist walk the bike before I give way.', 'I give way only if I am turning.', 'I give way to the cyclist.'],
        explanation:'B7 requires drivers to give way to cyclists crossing on the continuation of the cycle path. Look for the sign even when going straight ahead.', driveGoal:cycleCrossingText.en.goal},
    },
    prompt:'Ajat suoraan ja ennen pyörätien jatketta on merkki B7, väistämisvelvollisuus pyöräilijän tienylityspaikassa. Pyöräilijä on ylittämässä ajorataa jatkeella. Mitä teet?',
    choices:[
      'Vaadin pyöräilijää taluttamaan, jotta minun tarvitsisi väistää.',
      'Väistän vain, jos olen kääntymässä.',
      'Annan pyöräilijälle tietä.',
    ],
    correct:2, explanation:'B7 osoittaa autoilijan väistämisvelvollisuuden jatkeella ylittävään pyöräilijään nähden. Huomaa merkki myös suoraan ajaessa.',
  },
  {
    kind:'text', driveId:unsignedCycleId, driveGoal:unsignedCycleText.fi.goal, id:'pyora-suoraan-ilman-merkkia', section:'24 §',
    translations:{
      sv:{prompt:'Du kör rakt fram på en vanlig gata. En cyklist kommer från en cykelbana för att korsa körbanan. Du lämnar ingen rondell och inga märken eller ljussignaler reglerar väjningsplikten. Vem ska väja?',
        choices:['Cyklisten som kommer från cykelbanan ut på körbanan.', 'Alltid den som har cyklisten på sin högra sida.', 'Alltid bilisten där en cykelbana möter en körbana.'],
        explanation:'När bilisten inte har väjningsplikt på annan grund ska cyklisten som kommer från cykelbanan väja. Bilisten måste ändå förutse och undvika en kollision.', driveGoal:unsignedCycleText.sv.goal},
      en:{prompt:'You are going straight on an ordinary street. A cyclist is coming from a cycle path to cross the carriageway. You are not leaving a roundabout, and no signs or lights govern priority. Who must give way?',
        choices:['The cyclist entering the carriageway from the cycle path.', 'Always the driver who has the cyclist on their right.', 'Always the motorist where a cycle path meets a carriageway.'],
        explanation:'When the driver has no other duty to give way, the cyclist entering from a cycle path must yield. The driver must still anticipate danger and avoid a collision.', driveGoal:unsignedCycleText.en.goal},
    },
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
    translations:{
      sv:{prompt:'Du kör ut från en gård över gångbanan till körbanan. En gående närmar sig från höger längs gångbanan och det finns en lucka på körbanan. När kör du över gångbanan?',
        choices:['Genast eftersom luckan i biltrafiken annars kan försvinna.', 'När jag kan korsa gångbanan och låta den gående fortsätta obehindrat.', 'Genast om bilens front hinner ut på gångbanan före den gående.'],
        explanation:'När du kör ut från en gård ska du också ta hänsyn till gångbanan över infarten. En lucka i biltrafiken räcker inte i sig.', driveGoal:curbDepartureGoal.sv},
      en:{prompt:'You are pulling out of a property across the pavement to the carriageway. A pedestrian is approaching from the right along the pavement and there is a gap in road traffic. When do you cross the pavement?',
        choices:['Immediately because I might otherwise miss the gap in traffic.', 'When I can cross while allowing the pedestrian to continue unhindered.', 'Immediately if the front of the car can reach the pavement before the pedestrian.'],
        explanation:'When leaving a property you must also account for the pavement across the entrance. A gap in motor traffic alone is insufficient.', driveGoal:curbDepartureGoal.en},
    },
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
    translations:{
      sv:{prompt:'Du vill köra ut från vägkanten. Du blinkar men en bil som närmar sig skulle behöva väja plötsligt. Vad gör du?',
        choices:['Jag kör ut genast eftersom blinkern ger andra väjningsplikt.', 'Jag kör utan att se bakåt om jag redan har väntat länge.', 'Jag väntar på en säker lucka och kontrollerar trafiken på nytt.'],
        explanation:'Blinkern visar din avsikt. Kör ut från vägkanten först när du kan göra det säkert med hänsyn till den övriga trafiken.', driveGoal:curbDepartureGoal.sv},
      en:{prompt:'You want to pull away from the roadside. You are indicating, but an approaching car would have to take sudden avoiding action. What do you do?',
        choices:['I pull out immediately because the indicator makes others give way.', 'I move off without checking behind if I have already waited a long time.', 'I wait for a safe gap and check traffic again.'],
        explanation:'The indicator communicates your intention. Move off only when it is safe to do so taking other traffic into account.', driveGoal:curbDepartureGoal.en},
    },
    prompt:'Haluat lähteä tien reunasta. Näytät vilkkua, mutta lähestyvä auto joutuisi väistämään sinua äkillisesti. Mitä teet?',
    choices:[
      'Lähden heti, koska vilkku siirtää väistämisvelvollisuuden muille.',
      'Lähden liikkeelle katsomatta taakse, jos olen odottanut jo pitkään.',
      'Odotan turvallista väliä ja tarkistan liikenteen uudelleen.',
    ],
    correct:2, explanation:'Suuntamerkki ilmoittaa aikomuksesta. Reunasta saa lähteä vasta, kun liike on turvallinen muun liikenteen kannalta.',
  },
]
