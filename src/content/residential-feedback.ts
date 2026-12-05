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
    'koivula-left-turn': standardTurnStrengths.sv,
    'koivula-roundabout': {
      'Ajoneuvon käsittely': 'Du höll dig i körfältet genom cirkulationsplatsen.',
      'Muiden huomioiminen': 'Du körde in utan att störa trafiken och blinkade före utfarten.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du körde i rätt riktning runt rondellen.',
      'Oman toiminnan hallinta': 'Du följde rutten till den andra avfarten.',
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
    'koivula-left-turn': standardTurnStrengths.en,
    'koivula-roundabout': {
      'Ajoneuvon käsittely': 'You stayed in your lane through the roundabout.',
      'Muiden huomioiminen': 'You joined without disrupting traffic and signalled before leaving.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You drove around the island in the correct direction.',
      'Oman toiminnan hallinta': 'You followed the route to the second exit.',
    },
  },
}

type RuleText = {title:string, tip:string}
type RuleFamily = 'crossing' | 'turn' | 'ring'
const rules: Record<'sv' | 'en', Record<RuleFamily, Partial<Record<string, RuleText>>>> = {
  sv: {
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
