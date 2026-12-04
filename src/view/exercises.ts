import { riskCueText } from '../content/risk-cue-text'
import { residentialCueText } from '../content/residential-cue-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { viewObscured } from '../sim/condensation'
import { examNetwork, examVariants, type ExamVariant } from '../content/exam-scenarios'
import { parkingRoads, crossingRoad, departureRoad, junctionNetwork, narrowRoad, roundaboutNetwork, roadScenarios, steeredFiles, turnRoads } from '../content/road-scenarios'
import { junctions, scenario, type State } from '../sim/intersection'
import { course, drills, type CourseVariant } from '../sim/practice'
import { narrowStreet, narrowStreetSteering, behindParkedRow, approachingLastCar, shouldWaitForOncoming, type NarrowStreetState } from '../sim/narrow-street'
import { roundaboutNavigation } from '../sim/roundabout-navigation'
import { roundaboutSteering } from '../sim/roundabout-road'
import type { RoundaboutState } from '../sim/roundabout'
import type { LeftTurnState } from '../sim/left-turn'
import { lightLabels, protectedTurnLights } from '../sim/traffic-lights'
import type { CycleTurnState } from '../sim/cycle-turn'
import { crossings, crossingEdge, vanFront, type Crossing, type CrossingState } from '../sim/crossing'
import type { DepartureState } from '../sim/departure'
import { overtaking, overtakingSteering,type OvertakingState } from '../sim/overtaking'
import { motorwaySteering, type MotorwayState } from '../sim/motorway'
import { motorway, motorwayBoardLimit, winterMotorway } from '../content/motorway-road'
import { ruralEntry, ruralEntrySteering, type RuralEntryState } from '../sim/rural-entry'
import { parkingPosition, type ParkingState } from '../sim/parking'
import { busLaneStage, zipperTaper, changeSteering, laneChangeFinish, type LaneChangeState } from '../sim/lane-change'

import { schoolText, schoolZone, type SchoolVariant } from '../sim/school-zone'
import { defaultLabel, type KeyLabel } from '../controls/bindings'
import { animalNames, nightRoad, type NightVariant } from '../sim/night-road'

export function nightLesson(key: NightVariant) {
  if (key !== 'meeting') return {...nightRoad.scenarios[key],kind:'Eläinvaaraharjoitus',place:nightRoad.map.street,
    area:'Maantie',scene:'Metsätie hämärässä',finished:'Maantieosuus ajettu',collision:'Osuma eläimeen',
    review:'Vertaa eläimen liikettä omaan havaintoosi ja jarrutukseesi.',other:animalNames[key]}
  return { ...nightRoad.scenarios[key], kind:'Pimeän ajon harjoitus', place:nightRoad.map.street,
    area:'Maantie', scene:'Valaisematon Metsätie', finished:'Maantieosuus ajettu', collision:'',
    review:'Seuraa valojen vaihtoa ja jalankulkijan havaintohetkeä uusinnassa.', other:'Vastaantuleva auto' }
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
export const exerciseChoices = [...Array.from(roadScenarios.schoolById.values(), schoolLesson), ...Object.values(exercises), ...Array.from(steeredLessons.values()).filter(v=>v.id!==steeredFiles['rural-tour'].scenarios.generated.id), ...Object.values(junctionLessons), ...Object.keys(crossings.scenarios).map(key => crossingLesson(key as Crossing)),
  ...Array.from(roadScenarios.courseById.values()).filter(({ key }) => key !== 'combined' && key!=='examInspection').map(({ key }) => practiceLesson(key)),
  ...Array.from(roadScenarios.nightById.values(),nightLesson)]

export function crossingCue(s: CrossingState, language: LessonLanguage = 'fi') {
  if (s.glass && viewObscured(s.glass)) return s.glass.blower
    ? 'Puhallus lämmittää laseja. Odota, kunnes näet ajoradan reunat.'
    : 'Lasit ovat huurussa. Kytke mittaristosta huurteenpoisto ja odota paikallasi.'
  if (s.runStartedAt !== undefined) {
    if (s.runStartedAt === null) return 'Lapsi on oikealla jalkakäytävällä. Varaudu pysähtymään ennen suojatietä.'
    return s.walkerX > crossingRoad.endX ? 'Lapsi juoksee suojatien yli. Anna hänelle tilaa.' : 'Lapsi on vastakkaisella jalkakäytävällä. Tarkista suojatie ennen kuin jatkat.'
  }
  const screened = crossings.scenarios[s.crossing].stoppedVan
  const distance = Math.ceil(s.z - 2.2 - (screened ? vanFront : crossingEdge))
  const copy = riskCueText[language]
  if (screened && s.stoppedBeside) return copy.stopped
  if (distance <= 0) return copy.crossing
  return screened ? copy.besideVan(distance) : copy.pedestrian(distance)
}
export function junctionLesson(state: State) {
  const lesson = state.junction === 'right' ? exercises.street : junctionLessons[state.junction]
  return state.flow ? {...lesson,other:'Risteävä liikenne',review:'Vertaa risteävien autojen sijaintia ja nopeutta omaan ylityshetkeesi.'} : lesson
}

export function overtakingCue(s:OvertakingState,key:KeyLabel = defaultLabel) {
  const d = s.distraction
  if (d?.kind==='fatigue' && s.tick>=d.cueTick) {
    if (s.x>overtaking.map.roadHalfWidth+1) return 'Pysäytä auto levähdyspaikalle ja valitse P ('+key('park')+').'
    return 'Näytä oikeaa vilkkua ('+key('signalRight')+'), hidasta ja ohjaa oikealle P-merkin kohdalla.'
  }
  if (d?.engagedAt != null && d.returnedAt===null) return 'Huomiosi on ohjaamossa. Voit palauttaa katseen tielle.'
  const steer=overtakingSteering(s)
  const hint=steer<0 ? `Ohjaa vasemmalle (${key('steerLeft')}).` : steer>0 ? `Ohjaa oikealle (${key('steerRight')}).` : 'Pidä pyörät suorassa.'
  if (s.hardBrake) {
    if (s.tick < s.hardBrake.startTick) return 'Seuraa edellä ajavaa autoa ja pidä riittävä turvaväli.'
    if (s.tick < s.hardBrake.releaseTick) return 'Edellä ajavan jarruvalot palavat. Sovita nopeutesi ja jätä tilaa.'
    return 'Edellä ajava jatkaa matkaa. Säilytä turvaväli omalla kaistallasi.'
  }
  if (s.solid) return hint+' Kohtaa vastaantulijat sulkuviivan oikealla puolella. Säilytä turvaväli.'
  if (s.passed) return hint+' Jatka omalla kaistalla ja seuraa nopeutta.'
  if (s.phase==='returning') return hint+' Suorista omalle kaistalle.'
  if (s.phase==='passing') return hint+' Tarkista etäisyys ohitettuun peilistä. Näytä oikeaa vilkkua ennen paluuta.'
  if (s.phase==='outbound') return hint+' Seuraa vapaata tieosuutta ja nopeuttasi.'
  return hint+' Arvioi vastaantulijat. Tarkista peili ja katve ja näytä vasenta vilkkua, jos päätät ohittaa.'
}

export function motorwayCue(s:MotorwayState,key:KeyLabel = defaultLabel) {
  const steer = motorwaySteering(s)
  const hint = steer < 0 ? `Ohjaa vasemmalle (${key('steerLeft')}).` : steer > 0 ? `Ohjaa oikealle (${key('steerRight')}).` : 'Pidä pyörät suorassa.'
  if (s.phase === 'entry' || s.phase === 'merging') return hint + ' Sovita nopeus liittymisväliin. Tarkista vasen peili ja katve ja näytä vasenta vilkkua ennen siirtymistä.'
  if (s.phase === 'exit') return hint + ' Hidasta Koivulan rampille. Rampin rajoitus on 60 km/h.'
  if (s.z <= motorway.map.exitBoardZ) return hint + ' Koivula oikealle. Tarkista oikea peili ja katve, näytä vilkkua ja siirry hidastuskaistalle.'
  if (s.scenarioId === winterMotorway.id && s.z > winterMotorway.variableSign.z && motorwayBoardLimit(s) === winterMotorway.variableSign.limit) {
    return hint + ' Vaihtuva merkki näyttää ' + winterMotorway.variableSign.limit + ' km/h. Sovita nopeus merkille mennessä.'
  }
  return hint + ' Pidä turvaväli ja seuraa Koivulan opasteita.'
}

export function ruralEntryCue(s:RuralEntryState,key:KeyLabel = defaultLabel) {
  const steer = ruralEntrySteering(s)
  const hint = steer < 0 ? `Ohjaa vasemmalle (${key('steerLeft')}).` : steer > 0 ? `Ohjaa oikealle (${key('steerRight')}).` : 'Pidä pyörät suorassa.'
  if (s.establishedTick !== null) return hint + ' Sovita nopeus maantielle. Reittiä jäljellä ' + Math.max(0,Math.ceil(ruralEntry.triggers.finishDistance-Math.abs(s.x))) + ' m.'
  const side = s.turn === 'right' ? 'oikealle' : 'vasemmalle'
  return hint + (s.entered ? ' Käänny rauhallisesti ' + side + ' omalle kaistalle.' : ' Katso molempiin suuntiin, näytä vilkkua ja käänny ' + side + ', kun väli riittää.')
}

export function parkingCue(s:ParkingState,key:KeyLabel = defaultLabel) {
  if (s.disc?.arrival !== undefined) return 'Tarkista saapumisaika, aseta kiekko ja jätä auto kauppakäynnille.'
  const {target,reverseEntry,crosswalk,signedCurb,junction} = parkingRoads.get(s.scenarioId)!
  if (junction) {
    if (!s.beganTurn && s.signal !== 'right') return `Näytä oikeaa vilkkua (${key('signalRight')}) ennen siirtymistä reunaan.`
    return `Katso vasemmalle aukeavaa sivukatua. Arvioi pysäköintipaikan etäisyys risteyksestä, pysähdy oikeaan reunaan ja valitse jarru pohjassa P (${key('park')}).`
  }
  if (signedCurb) {
    if (!s.beganTurn && s.signal !== 'right') return `Näytä oikeaa vilkkua (${key('signalRight')}) ennen siirtymistä reunaan.`
    const purpose = signedCurb.task === 'passenger' ? 'matkustajan jättämiseen' : 'kauppakäynnin ajaksi'
    return `Valitse merkkien perusteella paikka ${purpose}. Pysähdy reunaan, pidä jarru pohjassa ja vahvista valinta P-asennolla (${key('park')}).`
  }
  if (crosswalk) {
    if (!s.beganTurn && s.signal !== 'right') return `Näytä oikeaa vilkkua (${key('signalRight')}) ennen siirtymistä reunaan.`
    return `Valitse paikka kaupan edustalta. Arvioi vapaa väli ensimmäiseen raitaan. Pysäytä, pidä jarru pohjassa ja valitse P (${key('park')}).`
  }
  const {inside,aligned} = parkingPosition(s)
  if (inside && aligned && (!reverseEntry || s.reversedIntoSpace)) return s.speed === 0
    ? `Pidä jarru pohjassa ja valitse P (${key('park')}).`
    : `Auto on ruudussa. Pysäytä jarrulla (${key('brake')}).`
  if (inside) return 'Suorista auto ruudun suuntaan. Voit korjata asentoa eteen- tai taaksepäin.'
  if (reverseEntry && !s.reversedIntoSpace && s.gear !== 'R') return `Tarkista tila takana. Paina jarrua ja valitse R (${key('reverse')}).`
  if (!s.beganTurn && s.signal !== 'right') return `Näytä oikeaa vilkkua (${key('signalRight')}) ennen pysäköintiä.`
  const distance = Math.hypot(s.x-target.x,s.z-target.z).toLocaleString('fi',{maximumFractionDigits:1})
  const guide = reverseEntry ? 'Peruuta taskuun hitaasti. Oikaise ensin pyörät ja sitten auto vastakkaisella ohjauksella.'
    : 'Ohjaa siniseen ruutuun ja suorista auto valkoisten viivojen suuntaan.'
  return guide + ' Ruudun keskelle ' + distance + ' m.'
}

export function turnLightCaption(s: LeftTurnState) {
  if (s.signalOffsetSeconds === undefined) return ''
  return 'Vasen nuolivalo · ' + lightLabels[protectedTurnLights(s.tick, s.signalOffsetSeconds).player]
}

export function turnCue(s: CycleTurnState | LeftTurnState, key: KeyLabel = defaultLabel, language: LessonLanguage = 'fi') {
  const cue = turnSteeringCue(s, action => key(action, language), language)
  const caption = s.world === 'left-turn' && turnLightCaption(s)
  return caption ? cue + ' ' + caption + '.' : cue
}

function turnSteeringCue(s: CycleTurnState | LeftTurnState, key: KeyLabel, language: LessonLanguage) {
  const copy = residentialCueText[language]
  const right = s.world === 'cycle-turn'
  const road = turnRoads[s.world]
  const { direction } = road
  const laneZ = road.exit.start.z
  const turnStart = 4.65 + laneZ + 0.24 * Math.max(0, s.speed)
  if (s.z > turnStart && !s.turning) {
    const prepare = right ? copy.prepareRight(key('mirror-right'), key('shoulder-right'), key('signalRight'))
      : `Tarkista vasen peili (${key('mirror-left')}) ja katve (${key('shoulder-left')}). Näytä vasenta vilkkua (${key('signalLeft')}).`
    if (!right && s.signalOffsetSeconds !== undefined) {
      return prepare + ' Pysäytysviivaan ' + Math.max(0, Math.ceil(s.z - 2.2 - junctionNetwork.lineZ)) + ' m.'
    }
    return prepare + (right ? ' ' : ' Arvioi vastaantulevien väli. ') + copy.turnDistance(Math.ceil(s.z - turnStart))
  }
  const exiting = right ? s.x > turnRoads['cycle-turn'].trackX + 0.25 : s.x < road.center.x - road.entrySide + 1.6
  const laneCorrection = exiting ? Math.max(-0.25, Math.min(0.25, (laneZ - s.z) * 0.24)) : 0
  const desired = direction * (Math.PI / 2 + laneCorrection)
  const predicted = s.heading + 0.23 * s.speed * Math.tan(s.steering) / 2.65
  if (predicted < desired - 0.045) return right ? copy.cycleTurn(key('steerRight')) : `Ohjaa oikealle (${key('steerRight')}) suoristaaksesi auton kaistalle.`
  if (predicted > desired + 0.045) {
    if (right) return copy.straightenLeft(key('steerLeft'))
    return `Ohjaa vasemmalle (${key('steerLeft')})` + (s.signalOffsetSeconds !== undefined ? ' Lehmustien oikealle kaistalle.' : ', kun vastaantulevien välissä on tilaa.')
  }
  return copy.releaseTurn(road.exit.street.name)
}

export function roundaboutCue(s: RoundaboutState, key: KeyLabel = defaultLabel, language: LessonLanguage = 'fi') {
  const copy = residentialCueText[language]
  const steer = roundaboutSteering(s)
  const guide = steer > 0 ? copy.steerRight(key('steerRight', language)) : steer < 0 ? copy.steerLeft(key('steerLeft', language)) : copy.release
  return guide + ' ' + roundaboutNavigation(s, key('signalRight', language), language).instruction
}

export function narrowStreetCue(s: NarrowStreetState, key: KeyLabel = defaultLabel) {
  const sign = narrowRoad.meetings.get(s.scenarioId)?.player.code
  if (s.x >= narrowStreet.spawn.x - 0.35 && s.z > narrowStreet.map.parkedZ[0] && shouldWaitForOncoming(s)) {
    if (sign === 'B4') return 'B4: anna vastaantulevan sivuuttaa kapea kohta ensin. Odota omalla puolellasi.'
    if (sign === 'B3') return 'B3: vastaantuleva on jo liian lähellä kapeikkoa. Odota turvallista väliä.'
    return 'Pysy omalla puolellasi ja hidasta. Odota ennen autoriviä, kunnes vastaantuleva on ohittanut sinut.'
  }
  const steer = narrowStreetSteering(s)
  const guide = steer < 0 ? `Ohjaa vasemmalle (${key('steerLeft')}).` : steer > 0 ? `Ohjaa oikealle (${key('steerRight')}).` : 'Vapauta ohjaus.'
  if (s.returning) return guide + ' Suorista auto oikealle puolelle katua.'
  if (behindParkedRow(s)) return guide + ` Autorivi ohitettu. Näytä oikeaa vilkkua (${key('signalRight')}) ja palaa omalle puolellesi.`
  if (approachingLastCar(s)) return guide + ` Tarkista oikea peili (${key('mirror-right')}) ja katve (${key('shoulder-right')}) ennen paluuta.`
  const approach = sign === 'B3' ? 'B3: varmista, että vastaantuleva antaa tilaa.' : sign === 'B4' ? 'B4: tarkista, että ehdit sivuuttaa esteen turvallisesti.' : 'Tie vapaa.'
  if (!s.movedOut) return guide + ' ' + approach + ` Tarkista vasen peili (${key('mirror-left')}) ja katve (${key('shoulder-left')}) ja näytä vasenta vilkkua (${key('signalLeft')}).`
  return guide + ' Pidä sivuvaraa pysäköityihin autoihin.'
}

export function laneChangeCue(s: LaneChangeState, key: KeyLabel = defaultLabel) {
  const side = s.target === 'left' ? 'vasen' : 'oikea'
  const distance = Math.max(0, Math.ceil(s.z-laneChangeFinish(s)))
  if (s.rearAmbulance && s.phase === 'approach' && s.z-s.trafficZ < 5+s.speed*0.8)
    return `Hälytysääni ja sinivalot takana. Katso taustapeiliin (${key('mirror-center')}). Anna oikean kaistan auton edetä ja valitse väli sen takaa.`
  if (s.zipper && s.phase === 'approach' && (s.z > zipperTaper.startZ+8 || s.z-s.trafficZ < 5+s.speed*0.8))
    return 'E30: siirry vuorollasi. Pidä oikea kaista ja sovita nopeutesi vasemman jonon ensimmäisen auton mukaan. Seuraava auto jättää tilaa.'
  if (s.busLane && busLaneStage(s) === 'after') return 'Linja-autokaista on päättynyt. Jatka suoraan maalille.'
  if (s.phase === 'approach' && s.signal !== s.target) {
    const mirror = key(s.target === 'left' ? 'mirror-left' : 'mirror-right')
    const shoulder = key(s.target === 'left' ? 'shoulder-left' : 'shoulder-right')
    const signal = key(s.target === 'left' ? 'signalLeft' : 'signalRight')
    return `Tarkista ${side} sivupeili (${mirror}) ja katve (${shoulder}). Näytä ${side} vilkku (${signal}) ja valitse turvallinen väli.`
  }
  const steer = changeSteering(s)
  const guide = steer < 0 ? `Ohjaa vasemmalle (${key('steerLeft')}).` : steer > 0 ? `Ohjaa oikealle (${key('steerRight')}).` : 'Vapauta ohjaus.'
  if (s.rearAmbulance && s.phase === 'settled') {
    const passing = s.rearAmbulance.passedAt === null ? 'Pidä vasen kaista vapaana ambulanssille.' : 'Ambulanssi ohitti. Jatka oikeaa kaistaa.'
    return guide + ' ' + passing + ' Maaliin ' + distance + ' m.'
  }
  return guide + (s.phase === 'settled' ? ' Pysy tavoitekaistalla.' : ' Siirry vasta, kun viereisellä kaistalla on tilaa.') + ' Maaliin ' + distance + ' m.'
}

export function departureCue(s: DepartureState, key: KeyLabel = defaultLabel) {
  if (s.movingSince === null) return 'Tarkista takaa tulevat ja katve. Näytä vasenta vilkkua ennen lähtöä.'
  const desired = Math.max(-0.3, Math.min(0.3, (s.trafficX - s.x) * 0.24))
  if (s.heading > desired + 0.07) return `Ohjaa vasemmalle (${key('steerLeft')}) kohti oikean ajokaistan keskiosaa.`
  if (s.heading < desired - 0.07) return `Ohjaa oikealle (${key('steerRight')}) ja suorista auto ajokaistan suuntaiseksi.`
  return 'Vapauta ohjausnäppäin ja jatka rauhallisesti eteenpäin.'
}
