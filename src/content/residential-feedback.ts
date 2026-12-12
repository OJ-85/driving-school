import type { LessonLanguage } from './lesson-translations'
import type { Area } from '../learning/areas'

export const residentialReview = {
  fi: {
    crossingSuccess: 'Turvallinen suojatien ohitus',
    crossingHeading: 'Suojatien palaute',
    stopped: 'Pysähdyit pakettiauton rinnalla ja annoit jalankulkijan ylittää ajolinjasi rauhassa.',
    clear: 'Jalankulkija pääsi ylittämään ajolinjasi esteettä.',
    crossingTimeout: 'Suojatien ohitus jäi kesken.',
    crossingReview: 'Tarkista uusinnasta, missä auto ja jalankulkija olivat tapahtumahetkellä.',
    turnSuccess: 'Turvallinen oikea käännös',
    turnHeading: 'Oikean käännöksen palaute',
    turnTimeout: 'Käännös jäi kesken.',
    dualClear:'Vaihdoit sisäkaistalta ulkokaistalle turvalliseen väliin ja poistuit Puistotielle.',
    dualReview:'Tarkista uusinnasta oma kaistanvaihtosi ja ulkokaistalla ajaneen auton sijainti.',
    laneObservations:'Havainnot ja kaistanvaihto',
    changeStarted:'Kaistanvaihto alkoi',
    inOuterLane:'Auto ulkokaistalla',
    ringSuccess: 'Turvallinen ajo kiertoliittymässä',
    ringHeading: 'Kiertoliittymän palaute',
    ringTimeout: 'Kiertoliittymäharjoitus jäi kesken.',
    ringReview: 'Tarkastele ajolinjaa, liittymisväliä ja vilkun ajoitusta uusinnassa.',
    turnClear: (scooter:boolean) => 'Tarkistit oikean puolen, näytit vilkkua ja käännyit oikealle häiritsemättä ' + (scooter ? 'sähköpotkulautailijaa.' : 'pyöräilijää.'),
    turnReview: (scooter:boolean) => 'Tarkastele ajolinjaasi ja ' + (scooter ? 'sähköpotkulautailijaa' : 'pyöräilijää') + ' tapahtumahetkellä.',
    ringClear: (exit:number, street:string) => `Liityit sopivaan väliin, näytit oikeaa vilkkua ja poistuit ${['ensimmäisestä','toisesta','kolmannesta'][exit-1]} liittymästä (${street}).`,
  },
  sv: {
    crossingSuccess: 'Säker passage av övergångsstället',
    crossingHeading: 'Respons på övergångsstället',
    stopped: 'Du stannade bredvid skåpbilen och lät fotgängaren korsa din färdlinje i lugn och ro.',
    clear: 'Fotgängaren kunde korsa din färdlinje obehindrat.',
    crossingTimeout: 'Du hann inte passera övergångsstället.',
    crossingReview: 'Se i reprisen var bilen och fotgängaren befann sig vid händelsen.',
    turnSuccess: 'Säker högersväng',
    turnHeading: 'Respons på högersvängen',
    turnTimeout: 'Du hann inte slutföra svängen.',
    dualClear:'Du hittade en säker lucka i det yttre körfältet, bytte körfält och körde ut på Puistotie.',
    dualReview:'Se i reprisen var bilen i det yttre körfältet befann sig när du bytte körfält.',
    laneObservations:'Observationer och körfältsbyte',
    changeStarted:'Körfältsbytet började',
    inOuterLane:'Bilen i det yttre körfältet',
    ringSuccess: 'Säker körning i cirkulationsplatsen',
    ringHeading: 'Respons på cirkulationsplatsen',
    ringTimeout: 'Du hann inte slutföra övningen i cirkulationsplatsen.',
    ringReview: 'Granska din färdlinje, luckan vid infarten och när du blinkade i reprisen.',
    turnClear: (scooter:boolean) => 'Du kontrollerade höger sida, blinkade och svängde utan att hindra ' + (scooter ? 'elsparkcyklisten.' : 'cyklisten.'),
    turnReview: (scooter:boolean) => 'Se i reprisen var du och ' + (scooter ? 'elsparkcyklisten' : 'cyklisten') + ' befann er när händelsen inträffade.',
    ringClear: (exit:number, street:string) => `Du valde en säker lucka, blinkade åt höger och tog den ${['första','andra','tredje'][exit-1]} avfarten mot ${street}.`,
  },
  en: {
    crossingSuccess: 'Pedestrian crossing passed safely',
    crossingHeading: 'Pedestrian crossing feedback',
    stopped: 'You stopped beside the van and gave the pedestrian time to cross your path.',
    clear: 'The pedestrian crossed your path without having to stop.',
    crossingTimeout: 'Time ran out before you passed the crossing.',
    crossingReview: 'Use the replay to see where the car and pedestrian were at the time of the event.',
    turnSuccess: 'Safe right turn',
    turnHeading: 'Right turn feedback',
    turnTimeout: 'Time ran out before you completed the turn.',
    dualClear:'You found a safe gap in the outer lane, changed lanes and exited onto Puistotie.',
    dualReview:'Use the replay to check where the other car was when you moved into the outer lane.',
    laneObservations:'Observations and lane change',
    changeStarted:'Lane change started',
    inOuterLane:'Car established in the outer lane',
    ringSuccess: 'Roundabout passed safely',
    ringHeading: 'Roundabout feedback',
    ringTimeout: 'Time ran out before you completed the roundabout exercise.',
    ringReview: 'Use the replay to check your path, the gap at entry and when you signalled.',
    turnClear: (scooter:boolean) => 'You checked to the right, signalled and turned without obstructing the ' + (scooter ? 'e-scooter rider.' : 'cyclist.'),
    turnReview: (scooter:boolean) => 'Use the replay to compare your path with the ' + (scooter ? 'e-scooter rider’s' : 'cyclist’s') + ' position at the time of the event.',
    ringClear: (exit:number, street:string) => `You entered in a safe gap, signalled right and took the ${['first','second','third'][exit-1]} exit onto ${street}.`,
  },
}

const crossingStrength = {
  sv: 'Du gav fotgängaren utrymme på övergångsstället.',
  en: 'You gave the pedestrian room to cross.',
}

const standardTurnStrengths = {
  sv: {
    'Ajoneuvon käsittely': 'Du avslutade svängen i höger körfält.',
    'Muiden huomioiminen': 'Du visade att du tänkte svänga och gav den övriga trafiken utrymme.',
    'Liikennetilanteiden ennakointi ja hallinta': 'Du kontrollerade spegeln och döda vinkeln före svängen.',
  },
  en: {
    'Ajoneuvon käsittely': 'You finished the turn in the right lane.',
    'Muiden huomioiminen': 'You signalled your turn and gave other traffic room.',
    'Liikennetilanteiden ennakointi ja hallinta': 'You checked your mirror and blind spot before turning.',
  },
}

const singleLaneStrengths = {
  sv: {
    'Ajoneuvon käsittely': 'Du höll dig i körfältet genom cirkulationsplatsen.',
    'Muiden huomioiminen': 'Du körde in utan att störa trafiken och blinkade före utfarten.',
    'Liikennetilanteiden ennakointi ja hallinta': 'Du körde i rätt riktning runt rondellen.',
    'Oman toiminnan hallinta': 'Du följde rutten till den andra avfarten.',
  },
  en: {
    'Ajoneuvon käsittely': 'You stayed in your lane through the roundabout.',
    'Muiden huomioiminen': 'You joined without disrupting traffic and signalled before leaving.',
    'Liikennetilanteiden ennakointi ja hallinta': 'You drove around the island in the correct direction.',
    'Oman toiminnan hallinta': 'You followed the route to the second exit.',
  },
}

export const residentialStrengths: Record<'sv' | 'en', Partial<Record<string, Partial<Record<Area,string>>>>> = {
  sv: {
    'koivula-pedestrian': {'Muiden huomioiminen': crossingStrength.sv},
    'koivula-pedestrian-dusk': {'Muiden huomioiminen': crossingStrength.sv},
    'koivula-stopped-at-crossing': {
      'Muiden huomioiminen': crossingStrength.sv,
      'Liikennetilanteiden ennakointi ja hallinta': 'Du stannade bredvid bilen som skymde sikten.',
    },
    'koivula-scooter-turn': {
      'Ajoneuvon käsittely':'Du avslutade svängen i höger körfält på Lehmustie.',
      'Muiden huomioiminen':'Du visade att du tänkte svänga och lät elsparkcyklisten fortsätta utan hinder.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du kontrollerade spegeln och döda vinkeln före cykelöverfarten.',
    },
    'koivula-cycle-turn': standardTurnStrengths.sv,
    'koivula-departure': {
      'Ajoneuvon käsittely':'Du rätade upp bilen i ditt körfält.', 'Muiden huomioiminen':'Du blinkade och lämnade utrymme för bilen bakifrån.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du kontrollerade spegeln och döda vinkeln innan du körde ut.',
    },
    'koivula-left-turn': standardTurnStrengths.sv,
    'koivula-roundabout': singleLaneStrengths.sv,
    'koivula-roundabout-first': {...singleLaneStrengths.sv, 'Oman toiminnan hallinta':'Du följde rutten till den första avfarten.'},
    'koivula-roundabout-third': {...singleLaneStrengths.sv, 'Oman toiminnan hallinta':'Du följde rutten till den tredje avfarten.'},
    'asemanaukio-two-lane': {
      'Ajoneuvon käsittely':'Du höll dig på den tvåfiliga körbanan.',
      'Muiden huomioiminen':'Du bytte körfält utan att hindra trafiken i det yttre körfältet.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du kontrollerade det yttre körfältet innan du började byta körfält.',
      'Oman toiminnan hallinta':'Du körde ut på Puistotie från det yttre körfältet.',
    },
  },
  en: {
    'koivula-pedestrian': {'Muiden huomioiminen': crossingStrength.en},
    'koivula-pedestrian-dusk': {'Muiden huomioiminen': crossingStrength.en},
    'koivula-stopped-at-crossing': {
      'Muiden huomioiminen': crossingStrength.en,
      'Liikennetilanteiden ennakointi ja hallinta': 'You stopped beside the vehicle blocking your view.',
    },
    'koivula-scooter-turn': {
      'Ajoneuvon käsittely':'You finished the turn in the right lane on Lehmustie.',
      'Muiden huomioiminen':'You signalled your turn and let the e-scooter rider continue unhindered.',
      'Liikennetilanteiden ennakointi ja hallinta':'You checked the mirror and blind spot before the cycle crossing.',
    },
    'koivula-cycle-turn': standardTurnStrengths.en,
    'koivula-departure': {
      'Ajoneuvon käsittely':'You straightened up in your lane.', 'Muiden huomioiminen':'You signalled and left room for the car approaching from behind.',
      'Liikennetilanteiden ennakointi ja hallinta':'You checked your mirror and blind spot before pulling out.',
    },
    'koivula-left-turn': standardTurnStrengths.en,
    'koivula-roundabout': singleLaneStrengths.en,
    'koivula-roundabout-first': {...singleLaneStrengths.en, 'Oman toiminnan hallinta':'You followed the route to the first exit.'},
    'koivula-roundabout-third': {...singleLaneStrengths.en, 'Oman toiminnan hallinta':'You followed the route to the third exit.'},
    'asemanaukio-two-lane': {
      'Ajoneuvon käsittely':'You stayed on the two-lane carriageway.',
      'Muiden huomioiminen':'You changed lanes without obstructing traffic in the outer lane.',
      'Liikennetilanteiden ennakointi ja hallinta':'You checked the outer lane before moving across.',
      'Oman toiminnan hallinta':'You exited onto Puistotie from the outer lane.',
    },
  },
}

type RuleText = {title:string, tip:string}
type RuleFamily = 'crossing' | 'turn' | 'ring' | 'narrow'
const rules: Record<'sv' | 'en', Record<RuleFamily, Partial<Record<string, RuleText>>>> = {
  sv: {
    narrow:{
      clearance:{title:'För litet avstånd till en parkerad bil',tip:'Lämna plats för att en bildörr kan öppnas. I övningen är målet 0,8 meter.'},
      meetingSpace:{title:'För litet avstånd vid mötet',tip:'Lämna mer utrymme mellan bilarna eller vänta före hindret. Målet i den här övningen är minst 0,5 meter.'},
      parked:{title:'Kollision med en parkerad bil',tip:'Sakta in och lämna tillräckligt med utrymme för hela bilen när du passerar.'},
    },
    crossing: {
      pass: {title:'Du körde förbi den stannade bilen utan att stanna', tip:'Stanna bredvid bilen, kontrollera sikten över övergångsstället och fortsätt när det är säkert.'},
      yield: {title:'Fotgängaren hindrades', tip:'Sakta in före övergångsstället så att fotgängaren kan fortsätta obehindrat.'},
      nearMiss: {title:'Nära kollision på övergångsstället', tip:'Sakta in före övergångsstället och ge fotgängaren mer utrymme innan du fortsätter.'},
      contact: {title:'Kollision med fotgängaren', tip:'Lämna plats på övergångsstället och följ fotgängarens rörelse innan du kör vidare.'},
    },
    turn: {
      mirror: {title:'Höger sidospegel kontrollerades inte', tip:'Se i höger sidospegel före svängen och följ trafiken som närmar sig på cykelbanan.'},
      shoulder: {title:'Döda vinkeln till höger kontrollerades inte', tip:'Se över höger axel innan du svänger mot cykelbanan.'},
      signal: {title:'Höger blinkers saknades', tip:'Blinka åt höger i god tid och låt blinkern vara på under svängen.'},
      scooterYield:{title:'Elsparkcyklisten måste bromsa',tip:'Låt elsparkcyklisten som kör rakt fram passera innan du svänger.'},
      scooterContact:{title:'Kollision med elsparkcyklisten',tip:'Kontrollera döda vinkeln till höger och lämna utrymme för elsparkcyklisten.'},
      nearMiss:{title:'Nära kollision med en cyklist',tip:'Följ cyklisten till höger och lämna utrymme för cyklisten när du svänger.'},
      scooterNearMiss:{title:'Nära kollision med en elsparkcyklist',tip:'Kontrollera var elsparkcyklisten är till höger och lämna utrymme när du svänger.'},
      yield: {title:'Cyklisten måste bromsa', tip:'Följ cyklistens rörelse och låt cyklisten fortsätta rakt fram utan att behöva bromsa.'},
      contact: {title:'Kollision med cyklisten', tip:'Ge cyklisten utrymme innan du korsar cyklistens färdlinje.'},
      route: {title:'Bilen lämnade rutten i svängen', tip:'Börja i höger körfält och sväng in i höger körfält på Lehmustie. Håll bilen på körbanan.'},
    },
    ring: {
      nearMiss:{title:'Nära kollision med en bil i cirkulationsplatsen',tip:'Följ bilen i cirkulationsplatsen och lämna mer utrymme mellan era färdlinjer.'},
      earlyThird:{title:'Blinkers visades för tidigt',tip:'Blinka höger efter att du passerat den andra avfarten.'},
      outerCheck:{title:'Observationen före bytet till yttre körfältet var otillräcklig',tip:'Kontrollera höger sidospegel och döda vinkeln innan du byter till det yttre körfältet.'},
      outerSignal:{title:'Blinkers saknades vid körfältsbytet',tip:'Blinka höger innan du börjar flytta dig i sidled.'},
      outerGap:{title:'Föraren i det yttre körfältet måste bromsa',tip:'Anpassa hastigheten och låt bilen bredvid eller snett bakom dig passera innan du byter körfält.'},
      outerExit:{title:'Du körde ut direkt från det inre körfältet',tip:'Byt först till det yttre körfältet när det är säkert. Fortsätt ett varv till om det saknas utrymme.'},
      yield: {title:'En bil i cirkulationsplatsen måste bromsa', tip:'Välj en lucka där trafiken i cirkulationsplatsen kan hålla sin hastighet.'},
      contact: {title:'Bilarna kolliderade', tip:'Kontrollera var den närmande bilen är och lämna utrymme mellan era färdlinjer.'},
      direction: {title:'Fel körriktning i cirkulationsplatsen', tip:'Kör motsols runt rondellen i pilarnas riktning på märke D2.'},
      route: {title:'Bilen lämnade körfältet', tip:'Håll bilen i körfältet mellan rondellen och cirkulationsplatsens ytterkant.'},
      exit: {title:'Fel avfart', tip:'Passera den första avfarten och ta den andra mot Puistotie.'},
      early: {title:'Blinkern visade mot den första avfarten', tip:'När du ska ta den andra avfarten, blinka först efter att du passerat den första.'},
      signal: {title:'Blinkers saknades vid utfarten', tip:'Blinka åt höger före avfarten och håll blinkern på när du kör ut.'},
    },
  },
  en: {
    narrow:{
      clearance:{title:'Too little clearance from a parked car',tip:'Leave room for a door to open. The clearance target in this exercise is 0.8 metres.'},
      meetingSpace:{title:'Too little clearance from the oncoming car',tip:'Leave more space between the cars or wait before the obstruction. The goal in this exercise is at least 0.5 metres.'},
      parked:{title:'Collision with a parked car',tip:'Slow down and leave room for the full width of your car as you pass.'},
    },
    crossing: {
      pass: {title:'You passed the stopped vehicle without stopping', tip:'Stop alongside the vehicle, check that you can see the crossing and continue when it is safe.'},
      yield: {title:'The pedestrian was blocked', tip:'Slow down before the crossing so the pedestrian can keep walking freely.'},
      nearMiss: {title:'Near miss at the pedestrian crossing', tip:'Slow down before the crossing and leave more space for the pedestrian before moving on.'},
      contact: {title:'Collision with the pedestrian', tip:'Leave the crossing clear and watch the pedestrian’s progress before moving off.'},
    },
    turn: {
      mirror: {title:'Right mirror check missed', tip:'Check your right mirror before turning and watch approaching traffic on the cycle path.'},
      shoulder: {title:'Right blind spot check missed', tip:'Look over your right shoulder before turning towards the cycle path.'},
      signal: {title:'Right turn signal missing', tip:'Signal right in good time and keep the indicator on through the turn.'},
      scooterYield:{title:'The e-scooter rider had to brake',tip:'Let the e-scooter rider continue straight through the junction before turning across their path.'},
      scooterContact:{title:'Collision with the e-scooter rider',tip:'Check the blind spot on your right and leave the e-scooter rider room to cross.'},
      nearMiss:{title:'Near miss with the cyclist',tip:'Track the cyclist on your right and leave room for their path as you turn.'},
      scooterNearMiss:{title:'Near miss with the e-scooter rider',tip:'Check the e-scooter rider’s position on your right and leave room for their path as you turn.'},
      yield: {title:'The cyclist had to brake', tip:'Watch the cyclist and let them continue straight ahead without having to brake.'},
      contact: {title:'Collision with the cyclist', tip:'Leave room for the cyclist before crossing their path.'},
      route: {title:'The turn went off route', tip:'Start in the right lane and turn into the right lane of Lehmustie. Keep the car on the road.'},
    },
    ring: {
      nearMiss:{title:'Near miss with a car on the roundabout',tip:'Watch the circulating car and leave more space between your paths.'},
      earlyThird:{title:'Exit signal given too early',tip:'Signal right after passing the second exit.'},
      outerCheck:{title:'Observations before moving into the outer lane were incomplete',tip:'Check your right mirror and blind spot before moving into the outer lane.'},
      outerSignal:{title:'Lane change signal missing',tip:'Signal right before you start moving across.'},
      outerGap:{title:'The driver in the outer lane had to brake',tip:'Adjust your speed and let the car alongside or just behind you pass before changing lanes.'},
      outerExit:{title:'You exited directly from the inner lane',tip:'Move safely into the outer lane first. Continue around the roundabout if there is too little space.'},
      yield: {title:'A driver on the roundabout had to brake', tip:'Choose a gap that lets circulating traffic maintain its speed.'},
      contact: {title:'The cars collided', tip:'Check the approaching car’s position and leave space between your paths.'},
      direction: {title:'Wrong direction on the roundabout', tip:'Drive anticlockwise around the central island, following the arrows on sign D2.'},
      route: {title:'The car left the lane', tip:'Stay in the lane between the central island and the outer edge of the roundabout.'},
      exit: {title:'Wrong exit', tip:'Pass the first exit and take the second onto Puistotie.'},
      early: {title:'The indicator pointed to the first exit', tip:'For the second exit, start signalling after you pass the first exit.'},
      signal: {title:'Exit signal missing', tip:'Signal right before your exit and keep the indicator on as you leave.'},
    },
  },
}

export function residentialRule<T extends RuleText>(family:RuleFamily, key:string, rule:T, language:LessonLanguage): T {
  const translation = language !== 'fi' && rules[language][family][key]
  return translation ? {...rule, ...translation} : rule
}
