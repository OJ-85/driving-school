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
import { usesRapier } from './collisions'
import { startRoad, stepRoad, type RouteState } from './exam-route'

export type Session = State | PracticeState | DepartureState | CrossingState | CycleTurnState | LeftTurnState | RoundaboutState | NarrowStreetState | SchoolState | RouteState
export function startSession(id: string, seed: number): Session {
  if (id === route.id) return startRoad(seed)
  if (id === crossings.walking.id) return startCrossing('walking', seed)
  if (id === crossings.screened.id) return startCrossing('screened', seed)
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
  if (id === scenario.id) return start(seed)
  for (const key of Object.keys(junctions) as (keyof typeof junctions)[]) {
    if (junctions[key].id === id) return start(seed, key)
  }
  throw new Error('Tuntematon skenaario.')
}
export function advanceSession(state: Session, input: Input, version: Recording['version'] = 2): Session {
  if (state.world === 'exam-road') return stepRoad(state, input, version)
  if (state.world === 'school') return stepSchool(state, input)
  if (state.world === 'narrow-street') return stepNarrowStreet(state, input, version)
  if (state.world === 'roundabout') return stepRoundabout(state, input, version)
  if (state.world === 'left-turn') return stepLeftTurn(state, input, version)
  if (state.world === 'cycle-turn') return stepCycleTurn(state, input, version)
  if (state.world === 'crossing') return stepCrossing(state, input)
  if (state.world === 'departure') return stepDeparture(state, input, version)
  return state.world === 'course' ? stepPractice(state, input, version) : step(state, input)
}

export interface Recording {
  version: 1 | 2
  scenarioId: string
  seed: number
  inputs: Input[]
}

export function newRecording(seed = scenario.seed, scenarioId = scenario.id): Recording {
  return { version: usesRapier(scenarioId) ? 2 : 1, scenarioId, seed, inputs: [] }
}

export function reconstruct(record: Recording) {
  if (record.version !== 1 && record.version !== 2) {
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
