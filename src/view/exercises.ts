import { cycleCrossingLesson, unsignedCycleLesson } from '../content/cycle-crossing-practice'
import { kallioLesson } from '../content/kallio-approach'
import { kallioYieldLesson } from '../content/kallio-crossings'
import { plannedLesson } from '../content/kallio-route-drive'
import { stationLesson, stationVersions } from '../content/kamppi-station'
import { riskCueText } from '../content/risk-cue-text'
import { crossingPracticeText, demisterText } from '../content/urban-practice-text'
import { residentialCueText } from '../content/residential-cue-text'
import { ruralCueText } from '../content/rural-cue-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { viewObscured } from '../sim/condensation'
import { examNetwork, examVariants, type ExamVariant } from '../content/exam-scenarios'
import { parkingRoads, crossingRoad, departureRoad, junctionNetwork, narrowRoad, roundaboutNetwork, roadScenarios, steeredFiles, turnRoads } from '../content/road-scenarios'
import { beforeJunction, junctions, lineZ, priorityApproach, scenario, type State } from '../sim/intersection'
import { turnerCleared } from '../sim/unsignaled-turn'
import { junctionPractice } from '../content/junction-practice-text'
import { ambulanceCleared } from '../sim/emergency-vehicle'
import { tramCleared, tramEntering } from '../sim/tram'
import { fenceSightLine } from '../content/junction-sight'
import { junctionWinter, leftViewBlocked } from '../content/winter-junction'
import { approachingCar } from './junction-replay'
import { course, drills, type CourseVariant } from '../sim/practice'
import { narrowStreet, narrowStreetSteering, oncomingHasPassed, parkedRowMargin, approachingLastCar, shouldWaitForOncoming, type NarrowStreetState } from '../sim/narrow-street'
import { roundaboutNavigation } from '../sim/roundabout-navigation'
import { followingOuterCar } from '../sim/two-lane-roundabout'
import { roundaboutSteering } from '../sim/roundabout-road'
import type { RoundaboutState } from '../sim/roundabout'
import { behindOncomingLine, leftTurnLineDistance, oncomingClearedZ, oncomingDistance, type LeftTurnState } from '../sim/left-turn'
import { protectedTurnLights } from '../sim/traffic-lights'
import { cityCueText } from '../content/city-cue-text'
import { riderCrossing, riderCrossingDistance, type CycleTurnState } from '../sim/cycle-turn'
import { screenedCrossingText } from '../content/screened-crossing-text'
import { crossings, crossingEdge, crossingPosition, vanFront, vanScreensWalker, walkerOnFarPavement, type Crossing, type CrossingState } from '../sim/crossing'
import { isTurnWorld } from '../content/turn-roads'
import { narrowStreetText } from '../content/narrow-street-text'
import { curbDepartureText } from '../content/curb-departure-text'
import { driveGearCue } from './handling-cues'
import { besideTrafficPath, departureConflict, departureTrafficPosition, type DepartureState } from '../sim/departure'
import { secondCarText } from '../content/second-car-text'
import { attentionPhase } from '../sim/distraction'
import { overtaking, secondCarId,type OvertakingState } from '../sim/overtaking'
import { peltotieText } from '../content/peltotie-text'
import { followingMotion, passPreparation, passingMotion, passPedal, passSteering, restMotion } from '../sim/peltotie-guidance'
import { upcomingMotorwayLimit, type MotorwayState } from '../sim/motorway'
import { motorwayMotion } from '../sim/motorway-guidance'
import { motorway, winterMotorway } from '../content/motorway-road'
import { entryCheck, entryPedal, entryTraffic, ruralEntry, ruralEntrySteering, type RuralEntryState } from '../sim/rural-entry'
import { parkingText } from '../content/parking-text'
import { signName } from '../content/sign-name'
import { parkingClearance } from '../learning/parking-feedback'
import { parkingPlacement, rearCheckCurrent, type ParkingState } from '../sim/parking'
import { bayMotion, curbMotion } from '../sim/parking-guidance'
import { guidedTaskText } from '../content/guided-task-translations'
import { busLaneStage, zipperTaper, changeSteering, laneChangeFinish, laneChangeConflict, lanePreparation, type LaneChangeState } from '../sim/lane-change'

import { schoolText, schoolZone, type SchoolVariant } from '../sim/school-zone'
import { defaultLabel, type KeyLabel } from '../controls/bindings'
import { keyboardSteeringDelay } from '../controls/steering'
import { nightRoad, type NightVariant } from '../sim/night-road'
import { nightDrivingText } from '../content/night-driving-text'

export function nightLesson(key: NightVariant, language: LessonLanguage = 'fi') {
  const copy = nightDrivingText[language]
  if (key !== 'meeting') return {...nightRoad.scenarios[key],kind:'Eläinvaaraharjoitus',place:nightRoad.map.street,
    area:'Maantie',scene:copy.duskScene,finished:'Maantieosuus ajettu',collision:'Osuma eläimeen',
    review:'Vertaa eläimen liikettä omaan havaintoosi ja jarrutukseesi.',other:copy.names[key]}
  return { ...nightRoad.scenarios[key], kind:'Pimeän ajon harjoitus', place:nightRoad.map.street,
    area:'Maantie', scene:copy.nightScene, finished:'Maantieosuus ajettu', collision:'',
    review:'Seuraa valojen vaihtoa ja jalankulkijan havaintohetkeä uusinnassa.', other:copy.other }
}

export function examRoadLesson(variant: ExamVariant) {
  const { title, brief } = examVariants[variant]
  return { title, brief, kind: 'Koeajo', place: examNetwork.streets[0].name, area: 'Asuntoalue', scene: title,
    finished: 'Varikko saavutettu', collision: 'Koeajo keskeytyi',
    review: 'Tarkastele ajonopeuttasi ja tapahtumia reitin varrella.', other: 'Vastaantuleva liikenne' }
}

export function schoolLesson(key: SchoolVariant) {
  const { id, title, brief } = schoolZone.scenarios[key]
  return {
    id, title, kind: 'Nopeusharjoitus', place: schoolZone.map.street, area: 'Koulun ympäristö',
    scene: 'Koulukatu ja koulun portti', brief: schoolText(brief), finished: 'Koulu ohitettu', collision: '',
    review: 'Tarkista nopeutesi rajoitusmerkin ja koulun portin kohdalla.', other: '',
  }
}

export const exercises = {
  street: {
    id: scenario.id, title: scenario.title, kind: 'Risteysharjoitus', place: junctionNetwork.player.street.name, area: 'Asuntoalue',
    scene: 'Koivukadun ja Lehmustien risteys', brief: scenario.brief,
    finished: 'Risteys ylitetty', collision: 'Törmäys risteyksessä',
    review: 'Keltainen auto on sinun. Sininen auto saapuu Koivukadulle oikealta.', other: 'Oikealta tullut',
  },
  course: {
    id: drills.combined.id, title: drills.combined.title, kind: 'Käsittelyharjoitus', place: course.street, area: 'Suljettu harjoitusrata',
    scene: 'Suljettu harjoitusrata', brief: drills.combined.brief,
    finished: 'Rata suoritettu', collision: 'Osuma radalla', review: 'Tarkastele ajolinjaa ja auton sijaintia pysäytys- ja peruutusruuduissa.', other: '',
  },
}

const steeredTemplates = {
  'cycle-turn': {
    kind: 'Kääntymisharjoitus', area: 'Asuntoalue',
    scene: 'Koivukadun pyörätien jatke Lehmustien yli',
    finished: 'Käännös Lehmustielle valmis', collision: 'Osuma pyöräilijään',
    review: 'Seuraa pyöräilijän ja auton ajolinjoja. Katsehavainnot näyttävät, mitä tarkistit ennen käännöstä.', other: 'Pyöräilijä',
  },
  'left-turn': {
    kind: 'Kääntymisharjoitus', area: 'Asuntoalue',
    scene: 'Vasen käännös Koivukadulta Lehmustielle',
    finished: 'Käännös Lehmustielle valmis', collision: 'Osuma vastaantulevaan autoon',
    review: 'Vertaa kääntymishetkeäsi vastaantulevan liikenteen sijaintiin.', other: 'Vastaantuleva liikenne',
  },
  roundabout: {
    kind: 'Kiertoliittymäharjoitus', area: 'Asuntoalue',
    scene: roundaboutNetwork.ring.name + ' · yksikaistainen kiertoliittymä',
    finished: 'Reitin poistumisliittymä saavutettu', collision: 'Osuma kiertoliittymässä',
    review: 'Tarkastele liittymisväliä ja katso, missä kohdassa näytit poistumismerkin.', other: 'Ympyrässä ajava',
  },
  'narrow-street': {
    kind: 'Kohtaamisharjoitus', area: 'Asuntoalue',
    scene: 'Kapea Pihlajakatu ja kolme pysäköityä autoa',
    finished: 'Esteet sivuutettu', collision: 'Osuma Pihlajakadulla',
    review: 'Vertaa vastaantulevan sijaintia esteeseen ja tarkista oman autosi sivuvara.', other: 'Vastaantuleva auto',
  },
  'rural-tour': {
    kind:'Maantieajo',area:'Maantie',scene:'Harjuntien maantieosuus',finished:'Järvitie saavutettu',collision:'Kohtaamisonnettomuus',
    review:'Tarkastele ajolinjaa, vastaantulijoita ja kylien nopeusrajoituksia.',other:'Vastaantuleva liikenne',
  },
  detour: {
    kind:'Kiertotieharjoitus',area:'Maantie',scene:'Järvitien suljettu silta ja kyläteiden kiertotie',
    finished:'Palasit Järvitielle',collision:'Osuma sulkuaitaan',
    review:'Tarkastele jokaisen liittymän opastetta ja valitsemaasi ajosuuntaa.',other:'',
  },
  signposted: {
    kind:'Itsenäinen reittiajo',area:'Maantie',scene:'Järvitien viitoitettu reitti',
    finished:'Määränpää saavutettu',collision:'',review:'Vertaa risteysten suunnistustauluja ajamaasi reittiin.',other:'',
  },
  overtaking: {
    kind:'Maantieharjoitus',area:'Maantie',scene:'Peltotien kaksikaistainen maantie',
    finished:'Maantieosuus ajettu',collision:'Törmäys Peltotiellä',
    review:'Tarkastele ajolinjoja, vilkkuja, havaintoja ja ajoneuvojen välejä.',other:'Peltotien liikenne',
  },
  motorway: {
    kind:'Moottoritieharjoitus',area:'Moottoritie',scene:'Rantaväylän liittymät',
    finished:'Koivulan ramppi ajettu',collision:'Törmäys moottoritiellä',
    review:'Vertaa liittymisväliä, katsehavaintoja ja nopeuttasi poistumisrampilla.',other:'Moottoritien liikenne',
  },
  'rural-entry': {
    kind:'Maantielle liittyminen',area:'Maantie',scene:'Myllytien ja Harjuntien T-liittymä',
    finished:'Maantielle liitytty',collision:'Törmäys maantiellä',
    review:'Vertaa kääntymishetkeäsi maantien autojen sijaintiin ja nopeuteen.',other:'Maantien liikenne',
  },
  parking: {
    kind:'Pysäköinti',area:'Keskusta',scene:'Kauppakadun pysäköintipaikat',
    finished:'Auto pysäköity',collision:'Osuma pysäköinnissä',
    review:'Tarkastele renkaiden ja korin ajolinjaa sekä auton sijaintia suhteessa ruutuun.',other:'Pysäköidyt autot',
  },
  'shared-street': {
    kind:'Erityiskatu',area:'Taajama',scene:'Kadun käyttö jalankulkijan tai pyöräilijän ehdoilla',
    finished:'Määränpää saavutettu',collision:'Osuma kadun käyttäjään',
    review:'Vertaa omaa nopeuttasi ja ajolinjaasi kadulla liikkuvaan henkilöön.',other:'',
  },
  roadworks: {
    kind:'Tietyö',area:'Taajama',scene:'Siltatien yksikaistainen työmaa',
    finished:'Työmaa ohitettu',collision:'Osuma Siltatiellä',
    review:'Vertaa omaa ajolinjaasi liikenteenohjaajan merkkiin ja vastaantulijan paikkaan.',other:'Vastaantuleva auto',
  },
  railway: {
    kind:'Tasoristeys',area:'Maantie',scene:'Ratatie ja yksiraiteinen rautatie',
    finished:'Tasoristeys ylitetty',collision:'Törmäys tasoristeyksessä',
    review:'Tarkastele radan suunnan havaintoja sekä junan sijaintia ylityksen alussa.',other:'Juna',
  },
  'bus-stop': {
    kind:'Bussipysäkki', area:'Keskusta', scene:'Torikadun pysäkkisyvennys',
    finished:'Pysäkki ohitettu', collision:'Osuma linja-autoon',
    review:'Seuraa bussin suuntamerkkiä, ajolinjaa ja etäisyyttä omaan autoon.', other:'Linja 11',
  },
  'lane-change': {
    kind:'Kaistanvaihto', area:'Keskusta', scene:'Asemakadun kaksi samansuuntaista kaistaa',
    finished:'Kaistanvaihto suoritettu', collision:'Osuma kaistanvaihdossa',
    review:'Tarkastele sivupeilin ja katveen tarkistuksia sekä autojen väliä siirtymisen aikana.', other:'Viereisen kaistan auto',
  },
  departure: {
    kind: 'Liikkeellelähtö', area: 'Asuntoalue',
    scene: 'Koivukadun pysäköintitasku', finished: 'Ajokaistalle liitytty', collision: 'Osuma lähdössä',
    review: 'Keltainen auto lähtee taskusta. Sininen auto lähestyy takaa samaa ajokaistaa.', other: 'Takaa tullut',
  },
}

export const steeredLessons = new Map(Array.from(roadScenarios.steeredById, ([id, { world, variant }]) =>
  [id, { ...steeredTemplates[world], id, title: variant.title, brief: variant.brief,
    place: world === 'departure' ? departureRoad.lane.street.name : steeredFiles[world].map.street,
    ...('sign' in variant && 'name' in variant && world==='shared-street' && {place:variant.name,scene:variant.title}),
    ...(world === 'railway' && !variant.traffic.length && {other:''}),
    ...('taper' in variant && {kind:'Vetoketju',scene:'Asemakadun kaksi kaistaa yhdistyvät',finished:'Yhdistymiskohta ohitettu',
      review:'Seuraa uusinnassa vasemman jonon kahta autoa ja niiden väliin jäävää tilaa.'}),
    ...('rearAmbulance' in variant && {scene:'Hälytysajo yksisuuntaisella Asemakadulla',finished:'Ambulanssin ohitus päättynyt',
      review:'Seuraa ambulanssin ja oikean kaistan auton paikkaa, kun valitset väliä.'}),
    ...('busLane' in variant && {scene:'Asemakadun oikeanpuoleinen linja-autokaista',finished:'Asemakadun osuus ajettu',
      review:'Vertaa kaistanvaihtosi paikkaa E9.1-merkkiin ja tarkista viereisen auton sijainti.'}),
    ...(world === 'parking' && 'curbTask' in variant && {scene:'Kauppakadun pysäyttämis- ja pysäköintikiellot',
      finished:variant.curbTask === 'passenger' ? 'Matkustaja jätetty' : 'Auto pysäköity kauppakäynnille',
      collision:'Osuma reunakiveen',review:'Vertaa auton sijaintia merkkien vaikutusalueisiin.',other:''}),
    ...('clockStartMinute' in variant && {scene:'Kauppakadun kiekkopaikka',finished:'Auto jätetty kauppakäynnille',
      review:'Vertaa saapumisaikaa kiekkoon merkitsemääsi aikaan.'}),
    ...(world === 'parking' && 'junction' in variant && {scene:'Kauppakadun ja Pajakadun T-risteys',
      finished:'Auto pysäköity kadun reunaan',collision:'Osuma reunakiveen',review:'Vertaa auton sijaintia sivukadun reunojen ajateltuihin jatkoihin.',other:''}),
    ...(world === 'parking' && 'crosswalk' in variant && {scene:'Kauppakadun suojatie kaupan edustalla',
      collision:'Osuma reunakiveen',review:'Tarkista auton lähimmän kohdan etäisyys suojatien reunaan pysäköintihetkellä.',other:''}),
    ...(world === 'cycle-turn' && variant.traffic[0]?.kind === 'scooter' && {
      other:'Sähköpotkulautailija', collision:'Osuma sähköpotkulautailijaan',
      review:'Seuraa sähköpotkulautailijaa pyörätiellä. Vertaa peili- ja katvehavaintoja käännöksen alkuun.',
    }),
    ...(world==='motorway' && variant.id===winterMotorway.id && {scene:'Rantaväylän aurattu talvimoottoritie',
      review:'Vertaa nopeuttasi vaihtuvan merkin kohdalla sekä Koivulan rampilla näkyvään rajoitukseen.'}),
    ...(world==='rural-tour' && 'thaw' in variant && {kind:'Kelirikkoharjoitus',place:'Soratie',scene:'Pehmennyt soratie keväällä',
      finished:'Kelirikko-osuus ajettu',other:'',review:'Vertaa nopeutta ja renkaiden sijaintia vauriokohdissa.'}),
    ...(world==='rural-tour' && 'economy' in variant && {kind:'Ennakoiva ajo',scene:'Harjuntien vapaa suora ja Kylätien nopeusrajoitus',
      finished:'Kylätie saavutettu',other:'',review:'Vertaa vauhtiasi vapaalla suoralla ja Kylätien 40-merkin kohdalla.'}),
    ...(world==='roundabout' && 'layout' in variant && {place:variant.layout.street,area:'Keskusta',scene:'Asemanaukion kaksikaistainen kiertoliittymä',
      finished:'Saavuit Puistotielle',review:'Vertaa peiliä, katvehavaintoa ja suuntamerkkiä ulkokaistan auton sijaintiin.',other:'Ulkokaistalla ajava'}),
    ...('signalOffsetSeconds' in variant && {kind:'Liikennevaloharjoitus',scene:'Koivukadun vasen nuolivalo',
      review:'Vertaa vasemman nuolivalon tilaa pysäytysviivan ylitykseen ja seuraa ajolinjaasi käännöksessä.'}) }] as const))

const junctionLessons = Object.fromEntries(Object.entries(junctions).filter(([key]) => key !== 'right').map(([key, data]) => [key, {
  ...exercises.street, id: data.id, title: data.title, brief: data.brief,
  ...(data.control === 'priority-road' && {scene:'Lehmustien ja Pajukadun risteykset',finished:'Molemmat risteykset ylitetty'}),
  review: data.traffic.length ? 'Tarkastele lähestymistäsi ja risteävien autojen ajolinjoja.' : 'Tarkastele sivukatujen havaintoja ennen risteykseen ajoa.',
  other: data.traffic.length ? 'Risteävä liikenne' : '',
  ...(data.traffic.some(actor => actor.kind === 'ambulance') && {other:'Ambulanssi', collision:'Osuma ambulanssiin',
    review:'Vertaa omaa ylityshetkeäsi ambulanssin ajolinjaan. Kuuntele hälytysääntä toiston aikana.'}),
  ...('tram' in data && {other:'Raitiovaunu', scene:'Lehmustien raitiotie', collision:'Osuma raitiovaunuun',
    review:'Vertaa kiskoille ajon hetkeä vaunun sijaintiin ja seuraa myös vaunun perää.'}),
  ...('turningCar' in data && {other:'Vastaantulija', review:'Vertaa vastaantulijan käännöksen alkua omaan jarrutukseesi.'}),
  ...(data.control === 'signals' && {kind:'Liikennevaloharjoitus',review:'Vertaa oman opastimen valoa auton sijaintiin pysäytysviivalla.'}),
}]))
export function crossingLesson(key: Crossing) {
  const data = crossings.scenarios[key]
  return {
    ...exercises.street, id: data.id, title: data.title, brief: data.brief, kind: 'Suojatieharjoitus', place: crossingRoad.lane.street.name,
    scene: 'Koivukadun suojatie', finished: 'Suojatie ohitettu', collision: 'Osuma suojatiellä',
    review: 'Seuraa jalankulkijaa ja vertaa hänen sijaintiaan auton keulaan kummastakin kuvakulmasta.',
    other: data.stoppedVan ? 'Pysähtynyt pakettiauto' : '',
  }
}
export function practiceLesson(variant: CourseVariant) {
  const { id, title, brief, task: drill } = drills[variant]
  if (drill === 'combined') return { ...exercises.course, id, title, brief }
  if (drill === 'manual' || drill === 'shifting') return { ...exercises.course, id, title, brief, finished: 'Manuaaliharjoitus päättyi',
    review: 'Seuraa kytkimen asentoa, vaihdetta ja moottorin tilaa uusinnassa.' }
  if (drill==='exit') return {...exercises.course,id,title,brief,kind:'Poistumisharjoitus',finished:'Poistuminen päättyi',
    review:'Tarkastele oven avaamista ja pyöräilijän sijaintia.',other:'Ohittava pyöräilijä'}
  if (drill === 'corner') return { ...exercises.course, id, title, brief, kind: 'Kaarreharjoitus',
    finished: 'Kaarre ajettu', review: 'Vertaa tulonopeutta ja ajolinjaa kaarteen reunaviivoihin.' }
  if (drill === 'avoidance') return { ...exercises.course, id, title, brief, kind: 'Väistöharjoitus',
    finished: 'Väistö onnistui', review: 'Tarkastele väistöä ja paluuta omalle ajolinjalle yläkamerasta.' }
  if (drill === 'braking') return { ...exercises.course, id, title, brief, kind: 'Jarrutusharjoitus',
    finished: 'Auto pysähtyi', review: 'Siirry jarrutuksen alkuun ja seuraa auton matkaa pysähdykseen.' }
  return { ...exercises.course, id, title, brief, finished: drill === 'inspection' ? 'Lähtötarkastus päättynyt' : 'Rata suoritettu',
    review: drill === 'inspection' ? 'Seuraa ohjaamon säätöjä ja peilien tarkistuksia aikajanalla.' : 'Tarkastele ajolinjaa ja pysähtymispaikkaa radalla.' }
}
export const exerciseChoices = [...Array.from(roadScenarios.schoolById.values(), schoolLesson), ...Object.values(exercises), ...Array.from(steeredLessons.values()).filter(v=>v.id!==steeredFiles['rural-tour'].scenarios.generated.id), ...Object.values(junctionLessons), cycleCrossingLesson, unsignedCycleLesson, kallioLesson(), kallioYieldLesson(), plannedLesson(), ...Array.from(stationVersions.keys(),id=>stationLesson('fi',id)), ...Object.keys(crossings.scenarios).map(key => crossingLesson(key as Crossing)),
  ...Array.from(roadScenarios.courseById.values()).filter(({ key }) => key !== 'combined' && key!=='examInspection').map(({ key }) => practiceLesson(key)),
  ...Array.from(roadScenarios.nightById.values(),key => nightLesson(key))]

export function crossingCue(s: CrossingState, language: LessonLanguage = 'fi', coachWalker = true) {
  if (s.glass && viewObscured(s.glass)) return s.glass.blower ? demisterText[language].wait : demisterText[language].start
  if (s.runStartedAt !== undefined) {
    const text=crossingPracticeText[language]
    if (s.runStartedAt === null) return text.ready
    return s.walkerX > crossingRoad.endX ? text.running : text.clear
  }
  const screened = crossings.scenarios[s.crossing].stoppedVan
  const distance = Math.ceil(s.z - 2.2 - (screened ? vanFront : crossingEdge))
  const copy = riskCueText[language]
  const guidance = screenedCrossingText[language]
  if (s.z + 2.2 < crossingEdge - crossings.map.depth) return guidance.behind
  if (screened && !s.stoppedBeside) return distance > 0 ? copy.besideVan(distance) : copy.crossing
  if (screened && (!coachWalker || s.authored)) return guidance.check
  if (screened && vanScreensWalker(s)) return guidance.obstructed
  // Don't give away the pedestrian's position in visibility challenges.
  if (!screened && (!coachWalker || s.authored || s.crossing !== 'walking')) {
    return distance > 0 ? copy.pedestrian(distance) : copy.crossing
  }
  if (s.waitingForCar) return copy.crossing
  if (walkerOnFarPavement(s)) return screened ? guidance.stoppedCue(guidance.clear) : guidance.clear
  const status = crossingPosition(s).onRoad ? guidance.crossing : guidance.approaching
  if (screened) return guidance.stoppedCue(status)
  return distance > 0 ? copy.pedestrian(distance, status) : status
}
export function junctionLesson(state: State) {
  const lesson = state.junction === 'right' ? exercises.street : junctionLessons[state.junction]
  return state.flow ? {...lesson,other:'Risteävä liikenne',review:'Vertaa risteävien autojen sijaintia ja nopeutta omaan ylityshetkeesi.'} : lesson
}

export function junctionCue(s: State, key: KeyLabel = defaultLabel, language: LessonLanguage = 'fi', coach = true) {
  const copy = residentialCueText[language]
  const control = junctions[s.junction].control
  const left = key('lookLeft', language), right = key('lookRight', language)
  function missingCheck() {
    if (!s.sawLeft && !s.sawRight) return copy.scan(left, right)
    if (!s.sawLeft) return copy.scanLeft(left)
    if (!s.sawRight) return copy.scanRight(right)
  }
  const ambulance = s.traffic.find(actor => actor.ambulance)
  if (s.tram || ambulance) {
    if (s.tram && !tramCleared(s.tram,s.x)) {
      if (s.tram.yielding) return copy.tramBraking
      return tramEntering(s.tram,s.x) ? copy.tramCrossing : copy.tramApproaching
    }
    if (ambulance && !ambulanceCleared(ambulance,s.x)) {
      if (ambulance.yielding) return copy.ambulanceBraking
      return ambulance.direction > 0 ? copy.ambulanceLeft : copy.ambulanceRight
    }
    const check = coach && beforeJunction(s.z) && missingCheck()
    if (check) return junctionPractice[language][s.tram ? 'tramPassed' : 'ambulancePassed']+'. '+check
    return s.tram ? copy.tramClear : copy.ambulanceClear
  }
  if (s.turner) {
    const approaching = s.turner.turnStartedAt === null
    if (!approaching && !turnerCleared(s.turner,s.x)) return copy.turnCrossing
    const check = coach && beforeJunction(s.z) && missingCheck()
    if (!approaching) return check || copy.turnClear
    return check ? copy.turnApproaching+' '+check : copy.turnApproaching
  }
  if (control === 'priority-road') {
    const {crossing,beforeEntry,beforeSign} = priorityApproach(s.z)
    const first = crossing.code === 'B1'
    if (!beforeEntry) return first ? copy.priorityNext : copy.straight
    const sign = first ? (beforeSign ? copy.prioritySigns : copy.priorityRoad) :
      (beforeSign ? copy.priorityNext : copy.priorityEnd)
    const check = coach && missingCheck()
    return check ? sign + ' ' + check : sign
  }
  const winter = junctionWinter(s.junction)
  if (winter) {
    const snow = riskCueText[language]
    if (!beforeJunction(s.z)) return snow.across
    // Scoring ignores a left check while the sight line meets the bank.
    // Keep approaching cars out of the cue until the driver can see them.
    if (leftViewBlocked(s.x,s.z,winter)) return coach && s.gaze==='left' ? snow.blockedLook : snow.bank
    if (!coach) return snow.viewOpens+' '+snow.checkAndYield
  }
  if (control === 'B6' && !s.stoppedAtLine) {
    const metres = Math.ceil(s.z - 2.2 - lineZ)
    if (metres > 0) {
      const blocked=coach && s.fenceScan && s.gaze==='left' && fenceSightLine(s.x,s.z).blocked
      return blocked ? copy.stop(metres)+' '+copy.fence : copy.stop(metres)
    }
    return copy.sideStreets(left, right)
  }
  if (!coach || (!winter && !['empty','right','yield','rainYield','stop'].includes(s.junction))) {
    if (control === 'B6' && s.stoppedAtLine) return copy.stopped
    if (control === 'B5') return copy.yield
    return copy.sideStreets(left, right)
  }
  if (!beforeJunction(s.z)) return copy.straight
  const sign = winter && !(s.sawLeft && s.sawRight) ? riskCueText[language].viewOpens :
    s.stoppedAtLine ? copy.stopConfirmed : control === 'B5' ? copy.yieldSign : ''
  function prompt() {
    if (s.rain && !s.rain.wipers) return copy.startWipers(key('wipers'))
    const check = missingCheck()
    if (check) return check
    if (s.junction === 'empty') return copy.checked
    const fromLeft = approachingCar(s, 'left'), fromRight = approachingCar(s, 'right')
    // A gap in a generated stream can be followed by cars from either side.
    if (!fromLeft && !fromRight) return s.flow ? copy.recheck : copy.lanePassed
    const watch = fromLeft && fromRight ? copy.watchBoth : fromLeft ? copy.watchLeft : copy.watchRight
    return s.flow ? watch + ' ' + copy.chooseGap : watch
  }
  return sign ? sign + ' ' + prompt() : prompt()
}

function ruralSteeringCue(steer: number, key: KeyLabel, language: LessonLanguage) {
  const copy = residentialCueText[language]
  if (steer < 0) return copy.steerLeft(key('steerLeft', language))
  if (steer > 0) return copy.steerRight(key('steerRight', language))
  return ruralCueText[language].straight
}

export function overtakingCue(s:OvertakingState, key:KeyLabel = defaultLabel, language:LessonLanguage = 'fi',
  coach=true, steering:'keyboard'|'direct'='keyboard') {
  if (!coach) return guidedTaskText(steeredLessons.get(s.scenarioId)!,language).title
  const copy = ruralCueText[language]
  const road = peltotieText[language]
  const city = cityCueText[language]
  const d = s.distraction
  const attention=d && attentionPhase(d,s.tick)
  if (attention==='reading') return road.distracted+' ('+key('spotHazard',language)+').'
  const direct=steering==='direct'
  const steerCue=(steer:number)=>direct && steer
    ? road.gentle(steer<0,key(steer<0?'steerLeft':'steerRight',language))
    : ruralSteeringCue(steer,key,language)
  const pedalCue=(action:ReturnType<typeof followingMotion>['action'])=>action==='gas'
    ? copy.accelerate(key('gas',language)) : action==='coast' ? city.coast : copy.slow(key('brake',language))
  if (d?.kind==='fatigue' && s.tick>=d.cueTick) {
    const {action,steer,signal,missed,before}=restMotion(s,direct)
    if (action==='park') return s.gear==='P' ? road.parked : driveGearCue(language,key,'P')
    if (missed) return road.missed(key('retry',language))
    if (s.gear!=='D') return s.speed ? city.brake(key('brake',language)) : driveGearCue(language,key)
    if (s.parkingBrake) return city.releaseHandbrake(key('parkingBrake',language))
    if (action==='stop') return steerCue(steer)+' '+city.brake(key('brake',language))
    const pedal=pedalCue(action)+' '
    if (signal) return pedal+(s.hazardsSince!=null ? city.hazards(key('hazardLights',language)) : road.restSignal(key('signalRight',language)))
    return steerCue(steer)+' '+pedal+(before>0 ? road.approach(Math.ceil(before)) : road.enter)
  }
  if (!s.solid && (s.passed || s.phase!=='home')) {
    const {stage,action,rear,target}=passingMotion(s,direct)
    const steer=passSteering(s,stage!=='returning' && stage!=='passed',direct)
    const hint=steerCue(steer)+' '+pedalCue(action)+' '
    if (stage==='hazards') return hint+city.hazards(key('hazardLights',language))
    if (stage==='mirror') return hint+city.sideOrCenterMirror(city.side.right,key('mirror-right',language),key('mirror-center',language))
    if (stage==='signal' || (stage==='returning' && s.reachedLeft && s.signal!=='right'))
      return hint+city.laneSignal(city.side.right,key('signalRight',language))
    if (stage==='drop') return hint+road.drop
    if (stage==='passing') return hint+(rear<0 ? road.stay : copy.passing+' '+Math.floor(rear)+' / '+Math.ceil(target)+' m')
    return hint+copy[stage]
  }
  const {front,target,action}=followingMotion(s)
  const brake=key('brake',language)
  const gap=road.gapNow(Math.max(0,Math.floor(front)))+(target>0 ? ' · '+overtaking.triggers.followingSeconds+' s ≈ '+Math.ceil(target)+' m' : '')
  if (action==='stop' || action==='hold') {
    const cue=action==='stop' ? city.brake(brake) : road.hold(brake)
    return [cue,s.lead.braking ? road.braking : '',gap].filter(Boolean).join(' ')
  }
  if (s.gear!=='D') return s.speed ? city.brake(brake) : driveGearCue(language,key)
  if (s.parkingBrake) return city.releaseHandbrake(key('parkingBrake',language))
  const prep=passPreparation(s)
  const start=prep==='outbound' && action!=='slow'
  const steer=passSteering(s,start,direct)
  const hint=steer ? steerCue(steer)+' ' : ''
  if (start) return hint+pedalCue(passPedal(s,direct))+' '+copy.outbound
  const lead=hint+pedalCue(action)+' '
  if (d && d.kind!=='fatigue' && attention==='offered')
    return lead+road.defer[d.kind]+' ('+key('spotHazard',language)+'). '+gap
  if (s.hardBrake) return lead+(s.gapAtBrake===undefined ? road.follow : road.moving)+' '+gap
  if (s.solid) return lead+copy.meet+' '+gap
  if (prep==='follow' || action==='slow') return lead+road.follow+' '+gap
  const choice=secondCarText[language]
  const ahead=s.oncoming.filter(car=>car.z<s.z).length
  const deciding=s.scenarioId===secondCarId && s.signal!=='left' && s.leftMirror===null && s.leftShoulder===null
  if (deciding) {
    const tip=ahead===2 ? choice.approach : ahead===0 ? choice.follow : prep==='wait' ? road.wait : choice.decide
    return lead+tip+' '+gap
  }
  if (prep==='wait' || prep==='alongside') return lead+(ahead && s.signal!=='left' ? copy.assess : road.wait)+' '+gap
  if (prep==='hazards') return lead+city.hazards(key('hazardLights',language))
  if (prep==='mirror') {
    const mirror=key('mirror-left',language)
    return lead+(s.leftMirror===null && s.signal!=='left' ? road.option(mirror) : city.laneMirror(city.side.left,mirror,s.leftMirror!==null))
  }
  if (prep==='shoulder') return lead+city.laneShoulder(true,key('shoulder-left',language),s.leftShoulder!==null)
  return lead+city.laneSignal(city.side.left,key('signalLeft',language))
}

export function motorwayCue(s:MotorwayState, key:KeyLabel = defaultLabel, language:LessonLanguage = 'fi',
  coach=true, steering:'keyboard'|'direct'='keyboard') {
  const copy=ruralCueText[language]
  const city=cityCueText[language]
  const upcoming=upcomingMotorwayLimit(s)
  const left=s.phase==='entry' || s.phase==='merging'
  const board=s.z<=motorway.map.exitBoardZ
  const route=upcoming ? copy.variableSign(upcoming) : s.phase==='exit' ? copy.ramp :
    board ? copy.exitBoard : left ? copy.merge : copy.motorway
  if (!coach) return upcoming || board ? route : guidedTaskText(steeredLessons.get(s.scenarioId)!,language).title
  if (s.gear!=='D') return s.speed ? city.brake(key('brake',language)) : driveGearCue(language,key)
  if (s.parkingBrake) return city.releaseHandbrake(key('parkingBrake',language))

  const direct=steering==='direct'
  const {stage,space,steer,pedal}=motorwayMotion(s,direct)
  const turn=direct && steer
    ? peltotieText[language].gentle(steer<0,key(steer<0?'steerLeft':'steerRight',language))
    : ruralSteeringCue(steer,key,language)
  const action=pedal==='gas' ? copy.accelerate(key('gas',language)) :
    pedal==='slow' ? copy.slow(key('brake',language)) : city.coast
  const side=left?'left':'right'
  const signal=()=>city.laneSignal(city.side[side],key(left?'signalLeft':'signalRight',language))
  const detail=()=>{
    switch(stage) {
      case 'rear': return copy.rear+' '+Math.floor(space.rear!.gap)+' m.'
      case 'beside': return copy.beside
      case 'front': return copy.front+' '+Math.floor(space.front!.gap)+' m.'
      case 'mirror': return city.laneMirror(city.side[side],key(left?'mirror-left':'mirror-right',language),s.mirrorAt!==null)
      case 'shoulder': return city.laneShoulder(left,key(left?'shoulder-left':'shoulder-right',language),s.shoulderAt!==null)
      case 'hazards': return city.hazards(key('hazardLights',language))
      case 'signal': return signal()
      case 'crossing': return s.hazardsSince!=null ? city.hazards(key('hazardLights',language)) : s.signal!==side ? signal() : ''
      case 'approach': case 'wait': return copy.waitForExit
      case 'missed': return left ? peltotieText[language].missed(key('retry',language)) : copy.missed
      case 'main': case 'ramp': return s.signal==='off' ? '' : copy.cancel(key(s.signal==='left'?'signalLeft':'signalRight',language))
      case 'build': case 'change': return ''
    }
  }
  const heading=stage==='ramp' && pedal==='slow' ? copy.exit : route
  return [turn,action,heading,detail()].filter(Boolean).join(' ')
}

export function ruralEntryCue(s:RuralEntryState, key:KeyLabel = defaultLabel, language:LessonLanguage = 'fi',
  coach=true, steering:'keyboard'|'direct'='keyboard') {
  const copy = ruralCueText[language]
  const city = cityCueText[language]
  const direction=(side:'left'|'right')=>side==='right' ? copy.directions.oikealle : copy.directions.vasemmalle
  const remaining=Math.max(0,Math.ceil(ruralEntry.triggers.finishDistance-Math.abs(s.x)))
  if (!coach) return s.establishedTick===null ? copy.route(direction(s.turn)) : city.finish(remaining)
  const delay=steering==='keyboard' ? keyboardSteeringDelay(s.speed) : 0
  const hint=ruralSteeringCue(ruralEntrySteering(s,delay,steering),key,language)+' '
  const stop=city.brake(key('brake',language))
  const pending=!s.entered && entryTraffic(s)
  if (pending && s.speed) {
    const gap=s.z-ruralEntry.map.mainHalfWidth-2.2
    const brakingDistance=s.speed*(.6+s.speed/14)
    return (gap>brakingDistance ? '' : hint)+stop+' '+copy.wait
  }
  if (s.establishedTick===null) {
    if (s.hazardsSince!=null) return hint+city.hazards(key('hazardLights',language))
    if (s.signal!==s.turn) {
      const signal=city.laneSignal(city.side[s.turn],key(s.turn==='left'?'signalLeft':'signalRight',language))
      return hint+signal+(s.entered ? '' : ' '+copy.check)
    }
  }
  if (!s.entered) {
    if (pending) {
      const watch=residentialCueText[language]
      return copy.wait+' '+(pending==='left'?watch.watchLeft:watch.watchRight)
    }
    const check=entryCheck(s,steering)
    if (check) {
      const again=(check==='left' ? s.leftTick : s.rightTick)!==null
      return hint+copy.look(direction(check),key(check==='left'?'lookLeft':'lookRight',language),again)
    }
  }
  if (s.gear!=='D') return s.speed ? stop : driveGearCue(language,key)
  if (s.parkingBrake) return city.releaseHandbrake(key('parkingBrake',language))
  const pedal=entryPedal(s,steering)
  const gas=s.establishedTick===null ? city.gas : copy.accelerate
  const action=pedal==='gas' ? gas(key('gas',language)) : pedal==='slow' ? copy.slow(key('brake',language)) : city.coast
  return hint+action+' '+(s.establishedTick!==null ? copy.established(remaining) :
    s.entered ? copy.turn(direction(s.turn)) : copy.route(direction(s.turn)))
}

const bayMetres = {
  fi:new Intl.NumberFormat('fi',{maximumFractionDigits:1}),
  sv:new Intl.NumberFormat('sv',{maximumFractionDigits:1}),
  en:new Intl.NumberFormat('en',{maximumFractionDigits:1}),
}

export function parkingCue(s:ParkingState, key:KeyLabel = defaultLabel, language:LessonLanguage = 'fi',
  coach=true, steering:'keyboard'|'direct'='keyboard') {
  const copy = cityCueText[language]
  const curb=parkingText[language]
  if (s.disc?.arrival !== undefined) return curb.setDisc
  const {target,reverseEntry,crosswalk,signedCurb,junction} = parkingRoads.get(s.scenarioId)!
  const street=!!(junction || signedCurb || crosswalk)
  const task=reverseEntry ? copy.parallel : copy.bay
  if (!coach) return street ? guidedTaskText(steeredLessons.get(s.scenarioId)!,language).title : task
  const brake=copy.brake(key('brake',language))
  const place=street ? parkingPlacement(s) : undefined
  const motion=place ? curbMotion(s,steering==='direct',place) : bayMotion(s,steering==='direct')
  const passenger=signedCurb?.task==='passenger'
  const detail=place?.sign==='C38' && passenger ? 'C38 · '+curb.briefStop :
    place?.sign ? place.sign+' '+signName(place.sign,language) : street && parkingClearance(s,language)?.caption
  const withDetail=(text:string)=>detail ? text+' '+detail : text
  if (motion.action==='park') return withDetail(driveGearCue(language,key,'P'))
  if (motion.action==='brake' || (reverseEntry && s.speed>0 && !s.reversedIntoSpace)) return withDetail(brake)
  if (motion.action==='adjust') return copy.align
  if (motion.action==='approach') return street ? withDetail(curb.retry) : copy.approachBay
  if (motion.action==='reenter') return copy.reenter
  if (!s.beganTurn) {
    if (s.hazardsSince!=null) return copy.hazards(key('hazardLights',language))
    if (s.signal!=='right') return (street ? curb.signal : copy.signalPark)(key('signalRight',language))
  }
  // The simulator checks the frame before the first backwards movement.
  const backing=reverseEntry && (!s.beganTurn || s.gear==='N')
  if (!street && !s.speed && (backing || s.gear==='R') && !rearCheckCurrent(s.rearCheckTick,s.tick+1))
    return copy.rear(key('mirror-center',language),s.rearCheckTick!==null)
  if (s.parkingBrake) return copy.releaseHandbrake(key('parkingBrake',language))
  const gear=reverseEntry ? 'R' : 'D'
  if (s.gear!==gear) {
    if (s.speed) return brake
    if (!street && s.beganTurn && s.gear!=='N') return copy.align
    return driveGearCue(language,key,gear)
  }
  const guide=residentialCueText[language]
  const steer=motion.steer===1 ? guide.steerRight(key('steerRight',language)) :
    motion.steer===-1 ? guide.steerLeft(key('steerLeft',language)) : guide.release
  const pedal=motion.action==='gas' ? copy.gas(key('gas',language)) : copy.coast
  if (place) {
    const tip=place.banned ? curb.passSign(passenger ? 'C38' : 'E2') :
      place.junction?.tooClose ? curb.passJunction :
      s.speed ? '' : junction ? curb.junction : signedCurb ? curb.signed(passenger) : curb.crossing
    return withDetail([steer,pedal,tip].filter(Boolean).join(' '))
  }
  const distance = bayMetres[language].format(Math.hypot(s.x-target.x,s.z-target.z))
  return [steer,pedal,s.speed ? '' : task,copy.centre(distance)].filter(Boolean).join(' ')
}

export function turnLightCaption(s: LeftTurnState, language: LessonLanguage = 'fi') {
  if (s.signalOffsetSeconds === undefined) return ''
  const copy = cityCueText[language]
  return copy.arrow + ' · ' + copy.lights[protectedTurnLights(s.tick, s.signalOffsetSeconds).player]
}

export function turnCue(s: CycleTurnState | LeftTurnState, key: KeyLabel = defaultLabel, language: LessonLanguage = 'fi',
  coach = true, steering: 'keyboard' | 'direct' = 'keyboard') {
  const delay = steering === 'keyboard' ? keyboardSteeringDelay(s.speed) : 0
  const cue = turnSteeringCue(s, action => key(action, language), language, coach, delay)
  const caption = s.world === 'left-turn' && turnLightCaption(s, language)
  return caption ? cue + ' ' + caption + '.' : cue
}

function distanceToTurn(s: CycleTurnState | LeftTurnState) {
  return s.z - (4.65 + turnRoads[s.world].exit.start.z + 0.24 * Math.max(0, s.speed))
}

// Path geometry only. Coaching may still ask the driver to wait at the turn.
export function turnSteering(s: CycleTurnState | LeftTurnState) {
  if (!s.turning && distanceToTurn(s) > 0) return 0
  const road = turnRoads[s.world]
  const exiting = s.world === 'cycle-turn' ? s.x > turnRoads['cycle-turn'].trackX + 0.25 : s.x < road.center.x - road.entrySide + 1.6
  const laneCorrection = exiting ? Math.max(-0.25, Math.min(0.25, (road.exit.start.z - s.z) * 0.24)) : 0
  const desired = road.direction * (Math.PI / 2 + laneCorrection)
  const predicted = s.heading + 0.23 * s.speed * Math.tan(s.steering) / 2.65
  return predicted < desired - 0.045 ? 1 : predicted > desired + 0.045 ? -1 : 0
}

function leftApproach(s:LeftTurnState, key:KeyLabel, language:LessonLanguage) {
  const copy = cityCueText[language]
  const distance = distanceToTurn(s)
  const lights = s.signalOffsetSeconds === undefined ? undefined : protectedTurnLights(s.tick,s.signalOffsetSeconds)
  const line = leftTurnLineDistance(s)
  const location = lights ? (line < 0 ? copy.pastLine : copy.line(Math.ceil(line)))
    : distance > 0 ? residentialCueText[language].turnDistance(Math.ceil(distance)) : ''

  let check = ''
  if (!s.mirrorChecked) check = copy.sideOrCenterMirror(copy.side.left,key('mirror-left'),key('mirror-center'))
  else if (!s.shoulderChecked) check = copy.laneShoulder(true,key('shoulder-left'),false)
  else if (s.hazardsSince != null) check = copy.hazards(key('hazardLights'))
  else if (s.signal !== 'left') check = copy.laneSignal(copy.side.left,key('signalLeft'))

  if (lights && line >= 0 && lights.player !== 'green' && !s.amberCommitted)
    return [copy.waitArrow,check,location].filter(Boolean).join(' ')

  const index = s.traffic.findIndex(car => car.z <= oncomingClearedZ &&
    !(lights && lights.oncoming !== 'green' && behindOncomingLine(car)))
  const car = s.traffic[index]
  let watch = copy.checkPath
  if (car) {
    const remaining = oncomingDistance(car.z)
    // Coaching margin for crossing at practice pace, longer from a standstill.
    // Use cruise speed so a car slowing for the player never opens a false gap.
    const crossingSeconds = 2.7 + Math.max(0, 4 - s.speed) * 0.45
    // Keep the approach zone fixed as the driver brakes. Shrinking it with
    // stopping distance would repeatedly withdraw the warning on the way to rest.
    const approaching = line <= 2.5
    const approachSeconds = Math.max(0,distance) / 4
    if (approaching && remaining <= car.cruise * (crossingSeconds + approachSeconds))
      return [copy.waitCar(index+1),check,location].filter(Boolean).join(' ')
    watch = remaining > 0 ? copy.watchCar(index+1,Math.ceil(remaining)) : copy.inJunction(index+1)
  }
  if (distance > 0 || check) return [check || watch,location].filter(Boolean).join(' ')
  if (car) return copy.leftGap(key('steerLeft'))
}

function rightApproach(s:CycleTurnState, key:KeyLabel, language:LessonLanguage, delay:number) {
  const copy = residentialCueText[language]
  // Allow for steering buildup on restart, capped to avoid cutting the
  // inside corner when the car has already reached its practice speed.
  const lead = Math.min(0.45,delay * Math.max(0,s.speed))
  const distance = distanceToTurn(s) - lead
  let check = ''
  if (!s.mirrorChecked) check = copy.rightMirror(key('mirror-right'))
  else if (!s.shoulderChecked) check = copy.rightShoulder(key('shoulder-right'))
  else if (s.hazardsSince != null) check = cityCueText[language].hazards(key('hazardLights'))
  else if (s.signal !== 'right') check = copy.signalRight + ' (' + key('signalRight') + ').'

  const position = riderCrossing(s)
  // Keep the warning zone fixed as the car brakes. At the practice pace
  // allow time to reach the turn and cross the track, including a restart.
  // A distant rider in an edited exercise need not arrive during the turn.
  const nearTurn = s.z <= turnRoads['cycle-turn'].southEdge + 10
  const seconds = Math.max(0,distance) / 4 + 3 + Math.max(0,4 - s.speed) * 0.45
  const closing = position === 'approaching' && nearTurn && riderCrossingDistance(s) <= s.cruise * seconds
  const wait = closing || position === 'crossing'
  if (!wait && !check && distance <= 0) return copy.cycleTurn(key('steerRight'))

  const rider = wait || (s.mirrorChecked && s.shoulderChecked)
    ? copy.rider(s.riderKind === 'scooter') + ' ' + copy[closing ? 'waitForRider' : position] : ''
  const location = distance > 0 ? copy.turnDistance(Math.ceil(distance)) : ''
  return [rider,check,location].filter(Boolean).join(' ')
}

function turnSteeringCue(s: CycleTurnState | LeftTurnState, key: KeyLabel, language: LessonLanguage, coach: boolean, delay:number) {
  const copy = residentialCueText[language]
  const city = cityCueText[language]
  const right = s.world === 'cycle-turn'
  const road = turnRoads[s.world]
  if (!coach) return right ? copy.rightTask : city.leftTask
  if (!s.turning) {
    const prompt = right ? rightApproach(s,key,language,delay) : leftApproach(s,key,language)
    if (prompt) return prompt
  }
  const steer = turnSteering(s)
  if (steer > 0) return right ? copy.cycleTurn(key('steerRight')) : city.straightenRight(key('steerRight'))
  if (steer < 0) {
    if (right) return copy.straightenLeft(key('steerLeft'))
    return city.finishLeft(key('steerLeft'))
  }
  return copy.releaseTurn(road.exit.street.name)
}

export function roundaboutCue(s: RoundaboutState, key: KeyLabel = defaultLabel, language: LessonLanguage = 'fi', coach = true) {
  const copy = residentialCueText[language]
  const route = roundaboutNavigation(s, coach ? key('lookLeft',language) : undefined, language)
  if (!coach) return s.dual && !s.dual.exiting ? route.destination : route.instruction
  const prep = route.preparation
  const steer = roundaboutSteering(s, !prep || (prep.ready && s.hazardsSince == null))
  const guide = steer > 0 ? copy.steerRight(key('steerRight', language)) : steer < 0 ? copy.steerLeft(key('steerLeft', language)) : copy.release
  let check = ''
  if (prep && s.dual && s.hazardsSince == null) {
    const controls = cityCueText[language]
    if (!prep.mirror && (!prep.conflict || s.dual.mirrorAt === null))
      check = controls.laneMirror(controls.side.right,key('mirror-right',language),s.dual.mirrorAt !== null)
    else if (!prep.conflict && !prep.shoulder) check = controls.laneShoulder(false,key('shoulder-right',language),s.dual.shoulderAt !== null)
  }
  const easeOff = prep ? prep.easeOff : s.dual && !s.dual.exiting && followingOuterCar(s)
  const pace = easeOff ? copy.twoLane.easeOff(key('gas',language)) : ''
  let signal = ''
  if (route.signal === 'due') {
    if (s.hazardsSince != null) signal = cityCueText[language].hazards(key('hazardLights',language))
    else if (s.signal === 'right') signal = copy.keepRightSignal
    else signal = copy.signalRight+' ('+key('signalRight',language)+').'
  } else if (route.signal === 'early' && s.signal === 'right') {
    signal = copy.earlyRightSignal(key('signalRight',language))
  }
  return [guide,route.instruction,pace,check,signal].filter(Boolean).join(' ')
}

export function hasTranslatedStreetPractice(world:string | undefined) {
  return isTurnWorld(world) || world==='roundabout' || world==='lane-change' || world==='bus-stop' || world==='departure' || world==='narrow-street'
    || world==='shared-street' || world==='crossing' || world==='street' || world==='roadworks' || world==='railway' || world==='parking'
    || world==='signposted' || world==='detour' || world==='motorway' || world==='rural-entry' || world==='overtaking' || world==='rural-tour'
}

export function narrowStreetCue(s:NarrowStreetState, key:KeyLabel=defaultLabel, language:LessonLanguage='fi', coach=true) {
  const sign=narrowRoad.meetings.get(s.scenarioId)?.player.code
  const copy=narrowStreetText[language]
  if (!coach) return copy.task
  if (s.x >= narrowStreet.spawn.x - 0.35 && s.z > narrowStreet.map.parkedZ[0] && shouldWaitForOncoming(s))
    return sign==='B4' ? copy.waitB4 : sign==='B3' ? copy.waitB3 : copy.wait

  const approach = oncomingHasPassed(s) ? copy.passed+'.' : sign ? copy.approach[sign] : copy.task
  const margin = parkedRowMargin(s)
  const prepareReturn = approachingLastCar(s)
  if (!s.movedOut || prepareReturn) {
    const out = !s.movedOut
    const controls = cityCueText[language]
    const side = out ? 'left' : 'right'
    const position = out ? approach : margin > 0 ? copy.rowClear : copy.hold
    if (!(out ? s.outMirror : s.backMirror))
      return position+' '+controls.sideOrCenterMirror(controls.side[side],key(out?'mirror-left':'mirror-right',language),key('mirror-center',language))
    if (!(out ? s.outShoulder : s.backShoulder))
      return position+' '+controls.laneShoulder(out,key(out?'shoulder-left':'shoulder-right',language),false)
    // The steering model looks several metres ahead. Wait for the actual
    // rear corner to clear the last car before suggesting the return.
    if (!out && margin <= 0)
      return copy.hold+' '+copy.remaining+' '+(margin > -1 ? '<1' : Math.ceil(-margin))+' m.'
    if (s.hazardsSince != null) return position+' '+controls.hazards(key('hazardLights',language))
    if (s.signal !== side)
      return position+' '+controls.laneSignal(controls.side[side],key(out?'signalLeft':'signalRight',language))
  }
  if (s.returning && margin <= 0) return copy.hold+' '+copy.passing
  const steer=narrowStreetSteering(s)
  const steering=residentialCueText[language]
  const guide=steer<0 ? steering.steerLeft(key('steerLeft',language)) : steer>0 ? steering.steerRight(key('steerRight',language)) : steering.release
  if (s.returning) return guide+' '+copy.straighten
  if (prepareReturn) return guide+' '+copy.moveBack
  if (!s.movedOut) return guide+' '+approach
  return guide+' '+copy.passing
}

export function laneChangeCue(s: LaneChangeState, key: KeyLabel = defaultLabel, language: LessonLanguage = 'fi', coach = true) {
  const copy = cityCueText[language]
  const distance = Math.max(0, Math.ceil(s.z-laneChangeFinish(s)))
  if (s.busLane && busLaneStage(s) === 'after') return copy.busLaneEnded
  if (s.phase === 'approach') {
    if (!coach) return copy.laneTask[s.target]+' '+copy.finish(distance)
    if (s.rearAmbulance && s.z-s.trafficZ < 5+s.speed*0.8)
      return copy.ambulanceApproach(key('mirror-center',language))
    if (s.zipper && (s.z > zipperTaper.startZ+8 || s.z-s.trafficZ < 5+s.speed*0.8))
      return copy.zipperApproach
    const conflict = laneChangeConflict(s)
    const ready = lanePreparation(s)
    const left = s.target === 'left', side = copy.side[s.target]
    let check = ''
    if (!ready.mirror) check = copy.laneMirror(side,key(left?'mirror-left':'mirror-right',language),s.mirrorTick !== null)
    else if (!ready.shoulder) check = copy.laneShoulder(left,key(left?'shoulder-left':'shoulder-right',language),s.shoulderTick !== null)
    else if (s.hazardsSince != null) check = copy.hazards(key('hazardLights',language))
    else if (s.signal !== s.target) check = copy.laneSignal(side,key(left?'signalLeft':'signalRight',language))
    else if (!ready.signal) check = copy.signalLead
    if (conflict) return [copy.conflict[conflict],check].filter(Boolean).join(' ')
    if (check) return check
  }
  const steer = changeSteering(s)
  if (s.phase === 'approach' && steer === (s.target === 'left' ? -1 : 1))
    return copy.enterLane(steer < 0,key(steer < 0 ? 'steerLeft' : 'steerRight',language))+' '+copy.finish(distance)
  const steering = residentialCueText[language]
  const guide = steer < 0 ? steering.steerLeft(key('steerLeft', language)) : steer > 0 ? steering.steerRight(key('steerRight', language)) : steering.release
  if (s.rearAmbulance && s.phase === 'settled') {
    const passing = s.rearAmbulance.passedAt === null ? copy.ambulancePassing : copy.ambulancePassed
    return [guide,passing,copy.finish(distance)].join(' ')
  }
  return [guide, s.phase === 'settled' ? copy.settled : copy.changing, copy.finish(distance)].join(' ')
}

export function departureCue(s: DepartureState, key: KeyLabel = defaultLabel, language: LessonLanguage = 'fi', coach = true) {
  const copy = curbDepartureText[language]
  if (!coach) return copy.task
  const position = departureTrafficPosition(s)
  const conflict = departureConflict(s)
  if (besideTrafficPath(s)) {
    if (s.gear !== 'D') return s.speed === 0 ? driveGearCue(language,key) : copy.stop(key('brake',language))
    let check = ''
    if (!s.mirrorChecked && !s.lateChecks?.mirror) check = copy.mirror(key('mirror-center',language),key('mirror-left',language))
    else if (!s.shoulderChecked && !s.lateChecks?.shoulder) check = copy.shoulder(key('shoulder-left',language))
    else if (s.hazardsSince != null) check = copy.hazards(key('hazardLights',language))
    else if (s.signal !== 'left') check = (s.movingSince === null ? copy.signal : copy.signalAgain)(key('signalLeft',language))
    if (s.speed > 0.05 && (conflict || check))
      return copy.stop(key('brake',language))+' '+copy.position[position]+'.'
    if (check) return copy.position[position]+'. '+check
    if (conflict) return (position === 'behind' ? copy.approach : copy.position[position]+'.')+' '+copy.wait
    if (s.movingSince === null || s.speed <= 0.05) return copy.position[position]+'. '+copy.checkLane
  } else if (conflict || s.trafficBraking) {
    return (s.trafficBraking ? copy.braking : copy.position[position])+'. '+copy.hold
  }
  // Look ahead along the current heading and leave room for steering to
  // return to centre before calling for a correction in the other direction.
  const projectedX = s.x + 0.2 * s.speed * Math.sin(s.heading)
  const desired = Math.max(-0.3, Math.min(0.3, (s.trafficX - projectedX) * 0.24))
  if (s.heading > desired + 0.11) return copy.left(key('steerLeft',language))
  if (s.heading < desired - 0.11) return copy.right(key('steerRight',language))
  return copy.straight
}
