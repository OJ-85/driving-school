import { junctions, scenario, type State } from '../sim/intersection'
import { course } from '../sim/practice'
import { cycleTurn, type CycleTurnState } from '../sim/cycle-turn'
import { crossings, crossingEdge, vanFront, type Crossing, type CrossingState } from '../sim/crossing'
import { departure, type DepartureState } from '../sim/departure'

export const exercises = {
  street: {
    id: scenario.id, title: scenario.title, kind: 'Risteysharjoitus', place: scenario.street, area: 'Asuntoalue',
    scene: 'Koivukadun ja Lehmustien risteys', brief: 'Aja Koivukatua suoraan risteyksen yli. Tarkkaile sivukatuja ja sovita nopeutesi tilanteeseen.',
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
  departure: {
    id: departure.id, title: departure.title, kind: 'Liikkeellelähtö', place: 'Koivukatu', area: 'Asuntoalue',
    scene: 'Koivukadun pysäköintitasku', brief: departure.brief, finished: 'Ajokaistalle liitytty', collision: 'Osuma lähdössä',
    review: 'Keltainen auto lähtee taskusta. Sininen auto lähestyy takaa samaa ajokaistaa.', other: 'Takaa tullut',
  },
}

const junctionLessons = Object.fromEntries(Object.entries(junctions).map(([key, data]) => [key, {
  ...exercises.street, id: data.id, title: data.title, brief: data.brief,
  review: data.traffic.length ? 'Tarkastele lähestymistäsi ja risteävien autojen ajolinjoja.' : 'Tarkastele sivukatujen havaintoja ennen risteykseen ajoa.',
  other: data.traffic.length ? 'Risteävä liikenne' : '',
}]))
export function crossingLesson(key: Crossing) {
  const data = crossings[key]
  return {
    ...exercises.street, id: data.id, title: data.title, brief: data.brief, kind: 'Suojatieharjoitus',
    scene: 'Koivukadun suojatie', finished: 'Suojatie ohitettu', collision: 'Osuma suojatiellä',
    review: 'Seuraa jalankulkijaa ja vertaa hänen sijaintiaan auton keulaan kummastakin kuvakulmasta.',
    other: key === 'screened' ? 'Pysähtynyt pakettiauto' : '',
  }
}
export const exerciseChoices = [...Object.values(exercises), ...Object.values(junctionLessons), crossingLesson('walking'), crossingLesson('screened')]

export function crossingCue(s: CrossingState) {
  const screened = s.crossing === 'screened'
  const distance = Math.ceil(s.z - 2.2 - (screened ? vanFront : crossingEdge))
  if (screened && s.stoppedBeside) return 'Pysähdys kirjattu. Tarkista suojatie ja anna jalankulkijalle tilaa.'
  if (distance <= 0) return 'Seuraa jalankulkijaa myös suojatien kohdalla.'
  return screened ? 'Pysähdy pakettiauton rinnalle. Keulasta pakettiauton etureunaan ' + distance + ' m.'
    : 'Anna jalankulkijalle tilaa. Keulasta suojatiehen ' + distance + ' m.'
}
export function junctionLesson(state: State) {
  return state.junction === 'right' ? exercises.street : junctionLessons[state.junction]
}

export function cycleTurnCue(s: CycleTurnState) {
  const turnStart = 6.7 + 0.24 * Math.max(0, s.speed)
  if (s.z > turnStart && !s.turning) {
    return 'Tarkista oikea peili (3) ja katve (E). Näytä vilkkua (X). Käännökseen ' + Math.ceil(s.z - turnStart) + ' m.'
  }
  const laneCorrection = s.x > 5.5 ? Math.max(-0.25, Math.min(0.25, (2.05 - s.z) * 0.24)) : 0
  const desired = Math.PI / 2 + laneCorrection
  const predicted = s.heading + 0.23 * s.speed * Math.tan(s.steering) / 2.65
  if (predicted < desired - 0.045) return 'Ohjaa oikealle (D), kun pyörätien jatke on vapaa.'
  if (predicted > desired + 0.045) return 'Ohjaa vasemmalle (A) suoristaaksesi auton kaistalle.'
  return 'Vapauta ohjaus ja jatka Lehmustien oikeaa kaistaa.'
}

export function departureCue(s: DepartureState) {
  if (s.movingSince === null) return 'Tarkista takaa tulevat ja katve. Näytä vasenta vilkkua ennen lähtöä.'
  const desired = Math.max(-0.3, Math.min(0.3, (departure.traffic.x - s.x) * 0.24))
  if (s.heading > desired + 0.07) return 'Ohjaa vasemmalle (A) kohti oikean ajokaistan keskiosaa.'
  if (s.heading < desired - 0.07) return 'Ohjaa oikealle (D) ja suorista auto ajokaistan suuntaiseksi.'
  return 'Vapauta ohjausnäppäin ja jatka rauhallisesti eteenpäin.'
}
