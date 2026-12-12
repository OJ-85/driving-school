import type { LessonLanguage } from './lesson-translations'
import type { Area } from '../learning/areas'

export const cityReview = {
  fi: {
    signalClear: 'Noudatit oman ajosuuntasi liikennevaloa ja ylitit risteyksen turvallisesti.',
    turnSuccess: 'Turvallinen vasen käännös',
    turnHeading: 'Vasemman käännöksen palaute',
    turnGap:'Valitsit sopivan välin. Vastaantulevat autot jatkoivat häiriöttä ja päädyit Lehmustien oikealle kaistalle.',
    turnClear: 'Noudatit vasemman käännöksen nuolivaloa, tarkistit katveen ja ajoit Lehmustien oikealle kaistalle.',
    turnTimeout: 'Käännös jäi kesken.',
    turnReview: 'Tarkastele kääntymishetkeä ja vastaantulevien etäisyyttä uusinnassa.',
    laneSuccess: 'Turvallinen kaistanvaihto',
    laneHeading: 'Kaistanvaihdon palaute',
    laneClear: 'Tarkistit peilin ja katveen, näytit vilkkua ja vaihdoit kaistaa turvalliseen väliin.',
    laneReview: 'Tarkista uusinnasta autojen väli, suuntamerkki sekä peili- ja katvehavainnot siirtymisen alussa.',
    busSuccess: 'Turvallisesti pysäkin ohi',
    busHeading: 'Bussipysäkin palaute',
    busClear: 'Sovitit nopeutesi bussin liikkeeseen ja jätit sille tilaa.',
    busReview: 'Tarkastele bussin suuntamerkkiä ja autojen väliä uusinnassa.',
    parkSuccess: 'Pysäköinti onnistui',
    parkHeading: 'Pysäköinnin palaute',
    parkClear: 'Pysäytit koko auton tavoiteruutuun, suoristit sen ja valitsit P-asennon.',
    parkTimeout: 'Pysäköinti jäi kesken ajan päättyessä.',
    parkReview: 'Katso uusinnasta ajolinja ja auton sijainti tapahtumahetkellä.',
  },
  sv: {
    signalClear: 'Du följde signalen för din färdriktning och passerade korsningen säkert.',
    turnSuccess: 'Säker vänstersväng',
    turnHeading: 'Respons på vänstersvängen',
    turnGap:'Du valde en säker lucka och svängde in i höger körfält på Lehmustie. De mötande bilarna kunde fortsätta obehindrat.',
    turnClear: 'Du följde vänsterpilsignalen, kontrollerade döda vinkeln och körde in i höger körfält på Lehmustie.',
    turnTimeout: 'Du hann inte slutföra svängen.',
    turnReview: 'Se i reprisen när du började svänga och hur långt borta de mötande bilarna var.',
    laneSuccess: 'Säkert körfältsbyte',
    laneHeading: 'Respons på körfältsbytet',
    laneClear: 'Du kontrollerade spegeln och döda vinkeln, blinkade och bytte körfält i en säker lucka.',
    laneReview: 'Granska avståndet mellan bilarna, din blinkers och dina spegel- och dödavinkelkontroller när du började byta körfält.',
    busSuccess: 'Säker passage vid hållplatsen',
    busHeading: 'Respons på körningen vid hållplatsen',
    busClear: 'Du anpassade farten efter bussen och gav den utrymme.',
    busReview: 'Granska bussens blinkers och avståndet mellan fordonen i reprisen.',
    parkSuccess: 'Parkeringen lyckades',
    parkHeading: 'Respons på parkeringen',
    parkClear: 'Du stannade med hela bilen rakt i rutan och valde P.',
    parkTimeout: 'Du hann inte slutföra parkeringen.',
    parkReview: 'Granska din färdlinje och bilens läge vid händelsen i reprisen.',
  },
  en: {
    signalClear: 'You followed the signal for your direction and crossed the junction safely.',
    turnSuccess: 'Safe left turn',
    turnHeading: 'Left turn feedback',
    turnGap:'You chose a safe gap and turned into the right lane on Lehmustie. The oncoming cars continued unhindered.',
    turnClear: 'You followed the left-turn arrow signal, checked your blind spot and entered the right lane on Lehmustie.',
    turnTimeout: 'Time ran out before you completed the turn.',
    turnReview: 'Use the replay to check when you began turning and how far away the oncoming cars were.',
    laneSuccess: 'Safe lane change',
    laneHeading: 'Lane change feedback',
    laneClear: 'You checked the mirror and blind spot, signalled and changed lanes into a safe gap.',
    laneReview: 'Check the replay for the gap, your signal and your mirror and blind spot checks as you started moving across.',
    busSuccess: 'Bus stop passed safely',
    busHeading: 'Bus stop feedback',
    busClear: 'You adjusted your speed to the bus and gave it room.',
    busReview: 'Use the replay to check the bus’s indicator and the gap between the vehicles.',
    parkSuccess: 'Parking completed',
    parkHeading: 'Parking feedback',
    parkClear: 'You stopped with the whole car straight inside the bay and selected Park.',
    parkTimeout: 'Time ran out before you completed parking.',
    parkReview: 'Use the replay to check your path and the car’s position when the event occurred.',
  },
}

type CityWorld = 'street' | 'left-turn' | 'lane-change' | 'bus-stop' | 'parking'
export const cityStrengths: Record<'sv' | 'en', Record<CityWorld, Partial<Record<Area,string>>>> = {
  sv: {
    'street': {
      'Liikennetilanteiden ennakointi ja hallinta': 'Du följde trafiksignalen för din färdriktning.',
    },
    'left-turn': {
      'Ajoneuvon käsittely': 'Du placerade bilen rätt före svängen och följde körfältet genom den.',
      'Muiden huomioiminen': 'Du visade att du tänkte svänga och lämnade de mötande bilarnas färdlinje fri.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du följde vänsterpilen och kontrollerade döda vinkeln.',
    },
    'lane-change': {
      'Ajoneuvon käsittely': 'Du rätade upp bilen i målkörfältet före målet.',
      'Muiden huomioiminen': 'Du blinkade och gav bilen i körfältet bredvid utrymme.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du kontrollerade spegeln och döda vinkeln åt det håll du skulle byta körfält.',
    },
    'bus-stop': {
      'Muiden huomioiminen': 'Du gav bussen utrymme vid hållplatsen.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du anpassade farten efter bussens rörelse.',
    },
    'parking': {
      'Ajoneuvon käsittely': 'Du stannade med hela bilen i den markerade rutan och valde P.',
      'Muiden huomioiminen': 'Du visade att du tänkte parkera och lämnade utrymme till bilarna bredvid.',
    },
  },
  en: {
    'street': {
      'Liikennetilanteiden ennakointi ja hallinta': 'You followed the traffic signal for your direction.',
    },
    'left-turn': {
      'Ajoneuvon käsittely': 'You positioned the car correctly and followed the lane through the turn.',
      'Muiden huomioiminen': 'You signalled your turn and kept the path of oncoming traffic clear.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You followed the left-turn arrow and checked your blind spot.',
    },
    'lane-change': {
      'Ajoneuvon käsittely': 'You straightened up in the target lane before the finish.',
      'Muiden huomioiminen': 'You signalled and left room for the car in the adjacent lane.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You checked the mirror and blind spot on the side you moved towards.',
    },
    'bus-stop': {
      'Muiden huomioiminen': 'You left room for the bus at the stop.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You adjusted your speed to the movement of the bus.',
    },
    'parking': {
      'Ajoneuvon käsittely': 'You stopped with the whole car in the marked bay and selected Park.',
      'Muiden huomioiminen': 'You signalled your intention to park and left room beside the other cars.',
    },
  },
}

type RuleFamily = Exclude<CityWorld, 'street'> | 'shared'
type RuleText = {title:string, tip:string}
const rules: Record<'sv' | 'en', Record<RuleFamily, Partial<Record<string,RuleText>>>> = {
  sv: {
    'shared': {
      redLight: {title:'Stopplinjen passerades vid rött ljus', tip:'Vänta på grönt innan du passerar stopplinjen.'},
      amberLight: {title:'Stopplinjen passerades vid gult ljus', tip:'Bedöm om du kan stanna säkert när signalen växlar till gult. Stanna om det kan ske utan fara eller olägenhet.'},
      solidLine: {title:'Du körde på spärrlinjen', tip:'Håll hjulen i ditt körfält. Påbörja svängen i korsningen där spärrlinjen har upphört.'},
      laneArrow: {title:'Du körde i en annan riktning än körfältspilen visade', tip:'Kontrollera pilen i ditt körfält före korsningen och följ den genom korsningen.'},
    },
    'left-turn': {
      mirror: {title:'Spegelkontrollen saknades', tip:'Kontrollera bakomvarande trafik i backspegeln eller vänster sidospegel före svängen.'},
      shoulder: {title:'Döda vinkeln till vänster kontrollerades inte', tip:'Se över vänster axel före svängen.'},
      signal: {title:'Vänster blinkers saknades', tip:'Blinka åt vänster i god tid och håll blinkern på genom svängen.'},
      position: {title:'Du låg för långt till höger före svängen', tip:'Närma dig korsningen i den vänstra delen av ditt körfält, till höger om mittlinjen.'},
      yield: {title:'En mötande bil måste bromsa', tip:'Välj en lucka där du hinner svänga utan att hindra den mötande trafiken.'},
      nearMiss:{title:'Nära kollision med en mötande bil',tip:'Följ också nästa bil i kön. Börja svänga när det finns utrymme att korsa det mötande körfältet.'},
      contact: {title:'Kollision med en mötande bil', tip:'Vänta på din sida och se till att det även finns utrymme till nästa bil.'},
      route: {title:'Du lämnade rutten i vänstersvängen', tip:'Stanna på din sida före korsningen och räta upp bilen i höger körfält på Lehmustie.'},
    },
    'lane-change': {
      nearMiss:{title:'Nära kollision med bilen i körfältet bredvid',tip:'Bedöm bilens hastighet och lämna mer utrymme mellan era färdlinjer.'},
      followerNearMiss:{title:'Nära kollision med nästa bil i kön',tip:'Kontrollera även var nästa bil i kön befinner sig innan du byter till körfältet som fortsätter.'},
      ambulanceNearMiss:{title:'Nära kollision med ambulansen',tip:'Följ ambulansen i speglarna och lämna utrymme längs dess färdlinje.'},
      mirror: {title:'Sidospegeln kontrollerades inte', tip:'Kontrollera sidospegeln på den sida du ska flytta dig mot.'},
      shoulder: {title:'Döda vinkeln kontrollerades inte', tip:'Se över axeln på den sida du ska byta till strax innan du börjar flytta dig.'},
      signal: {title:'Blinkers vid körfältsbytet', tip:'Blinka åt det håll du ska byta innan du börjar flytta dig och håll blinkern på under bytet.'},
      rear: {title:'En bil i körfältet bredvid måste bromsa', tip:'Låt bilen som närmar sig bakifrån passera innan du byter körfält.'},
      front: {title:'Du körde in för nära bilen framför', tip:'Lämna tillräckligt avstånd till bilen framför dig i det nya körfältet.'},
      contact: {title:'Kollision med en bil i körfältet bredvid', tip:'Kontrollera att det finns utrymme bredvid bilen innan du flyttar dig.'},
      kerb: {title:'Bilen träffade kantstenen', tip:'Räta upp bilen innan du når körbanans kant.'},
      missed: {title:'Du avslutade körningen utanför målkörfältet', tip:'Byt till det angivna körfältet och räta upp bilen före målet.'},
    },
    'bus-stop': {
      yield: {title:'Bussen fick inte utrymme att lämna hållplatsen', tip:'Sakta in när bussen blinkar vänster och ge den plats att köra ut.'},
      distance: {title:'Avståndet till bussen blev för kort', tip:'Lätta på gasen i god tid och lämna utrymme att bromsa bakom bussen.'},
      contact: {title:'Kollision med bussen', tip:'Anpassa hastigheten till bussen framför dig och stanna vid behov.'},
    },
    'parking': {
      signal: {title:'Blinkers saknades före parkeringen', tip:'Blinka åt höger innan du kör in på parkeringsplatsen.'},
      rear: {title:'Utrymmet bakom bilen kontrollerades inte', tip:'Kontrollera backspegeln eller se över axeln innan du börjar backa.'},
      position: {title:'Bilen stod utanför rutan', tip:'Placera hela bilen innanför linjerna innan du väljer P.'},
      alignment: {title:'Bilen stod i fel riktning', tip:'Räta upp bilen längs rutan i den riktning uppgiften anger.'},
      reverse: {title:'Du backade inte in i fickan', tip:'Placera dig bredvid den främre bilen och backa in i den lediga fickan.'},
      contact: {title:'Kollision med en parkerad bil', tip:'Stanna innan du når bilen bredvid och korrigera din färdlinje.'},
      kerb: {title:'Bilen träffade trottoarkanten', tip:'Håll bilen på körbanan och följ avståndet till kantstenen.'},
      route: {title:'Du lämnade parkeringsområdet', tip:'Parkera i den blåmarkerade rutan.'},
    },
  },
  en: {
    'shared': {
      redLight: {title:'Stop line crossed on red', tip:'Wait for green before crossing the stop line.'},
      amberLight: {title:'Stop line crossed on amber', tip:'When the light changes to amber, judge whether you can stop safely. Stop if you can do so without danger or inconvenience.'},
      solidLine: {title:'You drove onto the solid line', tip:'Keep the wheels inside the approach lane. Start turning in the junction after the solid line ends.'},
      laneArrow: {title:'You left in a different direction from the lane arrow', tip:'Check the arrow in your lane before the junction and follow its direction through the junction.'},
    },
    'left-turn': {
      mirror: {title:'Mirror check missed', tip:'Check traffic behind you in the rear-view or left mirror before turning.'},
      shoulder: {title:'Left blind spot check missed', tip:'Look over your left shoulder before turning.'},
      signal: {title:'Left turn signal missing', tip:'Signal left in good time and keep the indicator on through the turn.'},
      position: {title:'Approach position too far right', tip:'Approach on the left of your lane while staying to the right of the centre line.'},
      yield: {title:'An oncoming driver had to brake', tip:'Choose a gap that lets you turn without disrupting oncoming traffic.'},
      nearMiss:{title:'Near miss with an oncoming car',tip:'Watch the next car in line too. Start turning when you have room to cross the oncoming lane.'},
      contact: {title:'Collision with an oncoming car', tip:'Wait on your side of the road and check that there is room before the next car too.'},
      route: {title:'The left turn went off route', tip:'Stay on your side before the junction and straighten up in the right lane on Lehmustie.'},
    },
    'lane-change': {
      nearMiss:{title:'Near miss with the car in the adjacent lane',tip:'Judge the other car’s speed and leave more space between your paths.'},
      followerNearMiss:{title:'Near miss with the following car in the merging queue',tip:'Check where the next car in the queue is before moving into the continuing lane.'},
      ambulanceNearMiss:{title:'Near miss with the ambulance',tip:'Follow the ambulance in your mirrors and leave room for its path.'},
      mirror: {title:'Side mirror check missed', tip:'Check the side mirror on the side you are moving towards.'},
      shoulder: {title:'Blind spot check missed', tip:'Look over your shoulder on the side you are moving towards just before moving across.'},
      signal: {title:'Lane-change signal timing', tip:'Signal in the direction of the change before moving across and keep the indicator on until the change is complete.'},
      rear: {title:'A driver in the adjacent lane had to brake', tip:'Let the car approaching from behind pass before changing lanes.'},
      front: {title:'You moved in too close behind another car', tip:'Leave enough space behind the car ahead in your new lane.'},
      contact: {title:'Collision with a car in the adjacent lane', tip:'Check there is room beside your car before moving across.'},
      kerb: {title:'The car hit the kerb', tip:'Straighten up before you reach the edge of the road.'},
      missed: {title:'Drive finished outside the target lane', tip:'Move into the indicated lane and straighten up before the finish.'},
    },
    'bus-stop': {
      yield: {title:'You did not give the departing bus room', tip:'Slow down when the bus signals left and give it room to pull out.'},
      distance: {title:'Following distance behind the bus was too short', tip:'Ease off the accelerator early and leave space to brake behind the bus.'},
      contact: {title:'Collision with the bus', tip:'Match your speed to the bus ahead and stop if necessary.'},
    },
    'parking': {
      signal: {title:'Parking signal missing', tip:'Signal right before moving into the parking space.'},
      rear: {title:'Rear check missed', tip:'Check the rear-view mirror or look over your shoulder before reversing.'},
      position: {title:'Part of the car was outside the bay', tip:'Move the whole car inside the marked bay before selecting Park.'},
      alignment: {title:'The car was facing the wrong way', tip:'Straighten the car along the bay in the direction given in the exercise.'},
      reverse: {title:'You did not reverse into the space', tip:'Pull up alongside the car in front of the space, then reverse into it.'},
      contact: {title:'Collision with a parked car', tip:'Stop before reaching the other car and adjust your path.'},
      kerb: {title:'The car hit the pavement kerb', tip:'Keep the car on the road and watch your distance from the kerb.'},
      route: {title:'You left the parking area', tip:'Park in the bay highlighted in blue.'},
    },
  },
}

export function cityRule<T extends RuleText>(family:RuleFamily, key:string, rule:T, language:LessonLanguage): T {
  if (language === 'fi') return rule
  const copy = rules[language]
  const translation = copy[family][key] ?? copy.shared[key]
  return translation ? {...rule, ...translation} : rule
}
