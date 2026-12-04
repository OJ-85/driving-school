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
