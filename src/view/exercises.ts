import { junctionFile } from '../content/road-scenarios'
import { junctions, scenario, type State } from '../sim/intersection'
import { course, drills, type PracticeState } from '../sim/practice'
import { narrowStreet, narrowStreetSteering, behindParkedRow, approachingLastCar, shouldWaitForOncoming, type NarrowStreetState } from '../sim/narrow-street'
import { roundabout, roundaboutSteering } from '../sim/roundabout-road'
import type { RoundaboutState } from '../sim/roundabout'
import { leftTurn, type LeftTurnState } from '../sim/left-turn'
import { cycleTurn, type CycleTurnState } from '../sim/cycle-turn'
import { crossings, crossingEdge, vanFront, type Crossing, type CrossingState } from '../sim/crossing'
import { departure, type DepartureState } from '../sim/departure'

import { schoolZone } from '../sim/school-zone'
import { defaultLabel, type KeyLabel } from '../controls/bindings'

export const examRoadLesson = {
  title: 'Koivulan koereitti', kind: 'Koeajo', place: 'Koivukatu', area: 'Asuntoalue',
  scene: 'Koivulan kiinteä koereitti varikolle', brief: 'Aja Koivukadulta varikolle.',
  finished: 'Varikko saavutettu', collision: 'Koeajo keskeytyi',
  review: 'Tarkastele ajonopeuttasi ja tapahtumia reitin varrella.', other: 'Vastaantuleva liikenne',
}

export const exercises = {
  school: {
    id: schoolZone.id, title: schoolZone.title, kind: 'Nopeusharjoitus', place: 'Koulukatu', area: 'Koulun ympäristö',
    scene: 'Koulukatu ja koulun portti', brief: schoolZone.brief, finished: 'Koulu ohitettu', collision: '',
    review: 'Tarkista nopeutesi rajoitusmerkin ja koulun portin kohdalla.', other: '',
  },
  street: {
    id: scenario.id, title: scenario.title, kind: 'Risteysharjoitus', place: junctionFile.map.street, area: 'Asuntoalue',
    scene: 'Koivukadun ja Lehmustien risteys', brief: scenario.brief,
    finished: 'Risteys ylitetty', collision: 'Törmäys risteyksessä',
    review: 'Keltainen auto on sinun. Sininen auto saapuu Koivukadulle oikealta.', other: 'Oikealta tullut',
  },
  course: {
    id: course.id, title: course.title, kind: 'Käsittelyharjoitus', place: 'Harjoitusrata', area: 'Suljettu harjoitusrata',
    scene: 'Suljettu harjoitusrata', brief: 'Aja keltaiseen ruutuun ja pysähdy. Peruuta sitten siniseen ruutuun ja valitse P.',
    finished: 'Rata suoritettu', collision: 'Osuma radalla', review: 'Tarkastele ajolinjaa ja auton sijaintia pysäytys- ja peruutusruuduissa.', other: '',
  },
  'cycle-turn': {
    id: cycleTurn.id, title: cycleTurn.title, kind: 'Kääntymisharjoitus', place: 'Koivukatu', area: 'Asuntoalue',
    scene: 'Koivukadun pyörätien jatke Lehmustien yli', brief: cycleTurn.brief,
    finished: 'Käännös Lehmustielle valmis', collision: 'Osuma pyöräilijään',
    review: 'Seuraa pyöräilijän ja auton ajolinjoja. Katsehavainnot näyttävät, mitä tarkistit ennen käännöstä.', other: 'Pyöräilijä',
  },
  'left-turn': {
    id: leftTurn.id, title: leftTurn.title, kind: 'Kääntymisharjoitus', place: 'Koivukatu', area: 'Asuntoalue',
    scene: 'Vasen käännös Koivukadulta Lehmustielle', brief: leftTurn.brief,
    finished: 'Käännös Lehmustielle valmis', collision: 'Osuma vastaantulevaan autoon',
    review: 'Vertaa kääntymishetkeäsi molempien vastaantulevien autojen sijaintiin.', other: 'Vastaantuleva liikenne',
  },
  roundabout: {
    id: roundabout.id, title: roundabout.title, kind: 'Kiertoliittymäharjoitus', place: 'Puistoympyrä', area: 'Asuntoalue',
    scene: 'Koivukadun ja Puistotien yksikaistainen kiertoliittymä', brief: roundabout.brief,
    finished: 'Toinen poistumisliittymä saavutettu', collision: 'Osuma kiertoliittymässä',
    review: 'Tarkastele liittymisväliä ja katso, missä kohdassa näytit poistumismerkin.', other: 'Ympyrässä ajava',
  },
  'narrow-street': {
    id: narrowStreet.id, title: narrowStreet.title, kind: 'Kohtaamisharjoitus', place: 'Pihlajakatu', area: 'Asuntoalue',
    scene: 'Kapea Pihlajakatu ja kolme pysäköityä autoa', brief: narrowStreet.brief,
    finished: 'Esteet sivuutettu', collision: 'Osuma Pihlajakadulla',
    review: 'Vertaa vastaantulevan sijaintia esteeseen ja tarkista oman autosi sivuvara.', other: 'Vastaantuleva auto',
  },
  departure: {
    id: departure.id, title: departure.title, kind: 'Liikkeellelähtö', place: 'Koivukatu', area: 'Asuntoalue',
    scene: 'Koivukadun pysäköintitasku', brief: departure.brief, finished: 'Ajokaistalle liitytty', collision: 'Osuma lähdössä',
    review: 'Keltainen auto lähtee taskusta. Sininen auto lähestyy takaa samaa ajokaistaa.', other: 'Takaa tullut',
  },
}

const junctionLessons = Object.fromEntries(Object.entries(junctions).filter(([key]) => key !== 'right').map(([key, data]) => [key, {
  ...exercises.street, id: data.id, title: data.title, brief: data.brief,
  review: data.traffic.length ? 'Tarkastele lähestymistäsi ja risteävien autojen ajolinjoja.' : 'Tarkastele sivukatujen havaintoja ennen risteykseen ajoa.',
  other: data.traffic.length ? 'Risteävä liikenne' : '',
}]))
export function crossingLesson(key: Crossing) {
  const data = crossings.scenarios[key]
  return {
    ...exercises.street, id: data.id, title: data.title, brief: data.brief, kind: 'Suojatieharjoitus', place: crossings.map.street,
    scene: 'Koivukadun suojatie', finished: 'Suojatie ohitettu', collision: 'Osuma suojatiellä',
    review: 'Seuraa jalankulkijaa ja vertaa hänen sijaintiaan auton keulaan kummastakin kuvakulmasta.',
    other: data.stoppedVan ? 'Pysähtynyt pakettiauto' : '',
  }
}
export function practiceLesson(drill: PracticeState['drill']) {
  if (drill === 'combined') return exercises.course
  const { id, title, brief } = drills[drill]
  return { ...exercises.course, id, title, brief, finished: drill === 'inspection' ? 'Lähtötarkastus päättynyt' : 'Rata suoritettu',
    review: drill === 'inspection' ? 'Seuraa ohjaamon säätöjä ja peilien tarkistuksia aikajanalla.' : 'Tarkastele ajolinjaa ja pysähtymispaikkaa radalla.' }
}
export const exerciseChoices = [...Object.values(exercises), ...Object.values(junctionLessons), ...Object.keys(crossings.scenarios).map(key => crossingLesson(key as Crossing)),
  ...Object.keys(drills).map(key => practiceLesson(key as keyof typeof drills))]

export function crossingCue(s: CrossingState) {
  const screened = crossings.scenarios[s.crossing].stoppedVan
  const distance = Math.ceil(s.z - 2.2 - (screened ? vanFront : crossingEdge))
  if (screened && s.stoppedBeside) return 'Pysähdys kirjattu. Tarkista suojatie ja anna jalankulkijalle tilaa.'
  if (distance <= 0) return 'Seuraa jalankulkijaa myös suojatien kohdalla.'
  return screened ? 'Pysähdy pakettiauton rinnalle. Keulasta pakettiauton etureunaan ' + distance + ' m.'
    : 'Anna jalankulkijalle tilaa. Keulasta suojatiehen ' + distance + ' m.'
}
export function junctionLesson(state: State) {
  return state.junction === 'right' ? exercises.street : junctionLessons[state.junction]
}

export function turnCue(s: CycleTurnState | LeftTurnState, key: KeyLabel = defaultLabel) {
  const right = s.world === 'cycle-turn'
  const direction = right ? 1 : -1
  const laneZ = direction * 2.05
  const turnStart = 4.65 + laneZ + 0.24 * Math.max(0, s.speed)
  if (s.z > turnStart && !s.turning) {
    const prepare = right ? `Tarkista oikea peili (${key('mirror-right')}) ja katve (${key('shoulder-right')}). Näytä vilkkua (${key('signalRight')}).`
      : `Tarkista vasen peili (${key('mirror-left')}) ja katve (${key('shoulder-left')}). Näytä vilkkua (${key('signalLeft')}) ja arvioi vastaantulevien väli.`
    return prepare + ' Käännökseen ' + Math.ceil(s.z - turnStart) + ' m.'
  }
  const exiting = right ? s.x > 5.5 : s.x < -2.5
  const laneCorrection = exiting ? Math.max(-0.25, Math.min(0.25, (laneZ - s.z) * 0.24)) : 0
  const desired = direction * (Math.PI / 2 + laneCorrection)
  const predicted = s.heading + 0.23 * s.speed * Math.tan(s.steering) / 2.65
  if (predicted < desired - 0.045) return right ? `Ohjaa oikealle (${key('steerRight')}), kun pyörätien jatke on vapaa.` : `Ohjaa oikealle (${key('steerRight')}) suoristaaksesi auton kaistalle.`
  if (predicted > desired + 0.045) return right ? `Ohjaa vasemmalle (${key('steerLeft')}) suoristaaksesi auton kaistalle.` : `Ohjaa vasemmalle (${key('steerLeft')}), kun vastaantulevien välissä on tilaa.`
  return 'Vapauta ohjaus ja jatka Lehmustien oikeaa kaistaa.'
}

export function roundaboutCue(s: RoundaboutState, key: KeyLabel = defaultLabel) {
  const steer = roundaboutSteering(s)
  const guide = steer > 0 ? `Ohjaa oikealle (${key('steerRight')}).` : steer < 0 ? `Ohjaa vasemmalle (${key('steerLeft')}).` : 'Vapauta ohjaus.'
  const instruction = {
    approach: 'Väistä ympyrässä ajavaa ja liity vapaaseen väliin.',
    ring: 'Kierrä saareketta vastapäivään ensimmäisen liittymän ohi.',
    'past-first': `Ensimmäinen liittymä ohitettu. Näytä oikeaa vilkkua (${key('signalRight')}) ja poistu Puistotielle.`,
    exit: 'Suorista auto Puistotien oikealle kaistalle.',
  }[s.phase]
  return guide + ' ' + instruction
}

export function narrowStreetCue(s: NarrowStreetState, key: KeyLabel = defaultLabel) {
  if (s.x >= narrowStreet.spawn.x - 0.35 && s.z > narrowStreet.parkedZ[0] && shouldWaitForOncoming(s)) {
    return 'Pysy omalla puolellasi ja hidasta. Odota ennen autoriviä, kunnes vastaantuleva on ohittanut sinut.'
  }
  const steer = narrowStreetSteering(s)
  const guide = steer < 0 ? `Ohjaa vasemmalle (${key('steerLeft')}).` : steer > 0 ? `Ohjaa oikealle (${key('steerRight')}).` : 'Vapauta ohjaus.'
  if (s.returning) return guide + ' Suorista auto oikealle puolelle katua.'
  if (behindParkedRow(s)) return guide + ` Autorivi ohitettu. Näytä oikeaa vilkkua (${key('signalRight')}) ja palaa omalle puolellesi.`
  if (approachingLastCar(s)) return guide + ` Tarkista oikea peili (${key('mirror-right')}) ja katve (${key('shoulder-right')}) ennen paluuta.`
  if (!s.movedOut) return guide + ` Tie vapaa. Tarkista vasen peili (${key('mirror-left')}) ja katve (${key('shoulder-left')}) ja näytä vasenta vilkkua (${key('signalLeft')}).`
  return guide + ' Pidä sivuvaraa pysäköityihin autoihin.'
}

export function departureCue(s: DepartureState, key: KeyLabel = defaultLabel) {
  if (s.movingSince === null) return 'Tarkista takaa tulevat ja katve. Näytä vasenta vilkkua ennen lähtöä.'
  const desired = Math.max(-0.3, Math.min(0.3, (departure.traffic.x - s.x) * 0.24))
  if (s.heading > desired + 0.07) return `Ohjaa vasemmalle (${key('steerLeft')}) kohti oikean ajokaistan keskiosaa.`
  if (s.heading < desired - 0.07) return `Ohjaa oikealle (${key('steerRight')}) ja suorista auto ajokaistan suuntaiseksi.`
  return 'Vapauta ohjausnäppäin ja jatka rauhallisesti eteenpäin.'
}
