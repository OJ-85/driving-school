import { junctionFile, roadScenarios } from '../content/road-scenarios'
import { junctions, neutral, scenario, start, step, type Input, type State } from './intersection'
import { course, drills, startPractice, stepPractice, type Drill, type PracticeState } from './practice'
import { departure, startDeparture, stepDeparture, type DepartureState } from './departure'

import { crossings, startCrossing, stepCrossing, type CrossingState } from './crossing'

import { cycleTurn, startCycleTurn, stepCycleTurn, type CycleTurnState } from './cycle-turn'

import { leftTurn, startLeftTurn, stepLeftTurn, type LeftTurnState } from './left-turn'

import { roundabout } from './roundabout-road'
import { startRoundabout, stepRoundabout, type RoundaboutState } from './roundabout'

import { narrowStreet, startNarrowStreet, stepNarrowStreet, type NarrowStreetState } from './narrow-street'

import { schoolZone, startSchool, stepSchool, type SchoolState } from './school-zone'

import { route } from './exam-road'
import { startRoad, stepRoad, type RouteState } from './exam-route'

export type Session = State | PracticeState | DepartureState | CrossingState | CycleTurnState | LeftTurnState | RoundaboutState | NarrowStreetState | SchoolState | RouteState
function defaultSeed(id: string) {
  if (roadScenarios.junctionById.has(id)) return junctionFile.seed
  if (roadScenarios.crossingById.has(id)) return crossings.seed
  return 85
}

export function startSession(id: string, seed = defaultSeed(id)): Session {
  if (id === route.id) return startRoad(seed)
  const junction = roadScenarios.junctionById.get(id)
  if (junction !== undefined) return start(seed, junction)
  const crossing = roadScenarios.crossingById.get(id)
  if (crossing !== undefined) return startCrossing(crossing, seed)
  if (id === schoolZone.id) return startSchool(seed)
  if (id === narrowStreet.id) return startNarrowStreet(seed)
  if (id === roundabout.id) return startRoundabout(seed)
  if (id === leftTurn.id) return startLeftTurn(seed)
  if (id === cycleTurn.id) return startCycleTurn(seed)
  if (id === course.id) return startPractice()
  for (const key of Object.keys(drills) as Drill[]) {
    if (drills[key].id === id) return startPractice(key)
  }
  if (id === departure.id) return startDeparture()
  throw new Error('Tuntematon skenaario.')
}
export function advanceSession(state: Session, input: Input, version: Recording['version'] = 3): Session {
  if (state.world === 'exam-road') return stepRoad(state, input, version)
  const vehicleVersion = version === 1 ? 1 : 2
  if (state.world === 'school') return stepSchool(state, input)
  if (state.world === 'narrow-street') return stepNarrowStreet(state, input, vehicleVersion)
  if (state.world === 'roundabout') return stepRoundabout(state, input, vehicleVersion)
  if (state.world === 'left-turn') return stepLeftTurn(state, input, vehicleVersion)
  if (state.world === 'cycle-turn') return stepCycleTurn(state, input, vehicleVersion)
  if (state.world === 'crossing') return stepCrossing(state, input, version === 3)
  if (state.world === 'departure') return stepDeparture(state, input, vehicleVersion)
  return state.world === 'course' ? stepPractice(state, input, vehicleVersion) : step(state, input, version === 3)
}

export interface Recording {
  version: 1 | 2 | 3
  scenarioId: string
  seed: number
  inputs: Input[]
}

const vehicleScenarios = new Set([course.id, drills.steering.id, drills.stop.id, drills.reverse.id,
  cycleTurn.id, leftTurn.id, departure.id, narrowStreet.id, roundabout.id])
const crossingScenarios = new Set([...Object.values(junctions).filter(j => j.traffic.length).map(j => j.id),
  ...roadScenarios.crossingById.keys(), route.id])

export function newRecording(seed?: number, scenarioId = scenario.id): Recording {
  const version = crossingScenarios.has(scenarioId) ? 3 : vehicleScenarios.has(scenarioId) ? 2 : 1
  return { version, scenarioId, seed: seed ?? defaultSeed(scenarioId), inputs: [] }
}

export function reconstruct(record: Recording) {
  if (record.version !== 1 && record.version !== 2 && record.version !== 3) {
    throw new Error('Tuntematon uusintaversio tai skenaario.')
  }
  const frames = [startSession(record.scenarioId, record.seed)]
  for (const input of record.inputs) {
    frames.push(advanceSession(frames[frames.length - 1], input, record.version))
  }
  return frames
}

export function exampleConflict() {
  const record = newRecording()
  const input = { ...neutral, gas: true }
  let state = start(record.seed)
  while (state.outcome === 'driving') {
    record.inputs.push(input)
    state = step(state, input)
  }
  return record
}
