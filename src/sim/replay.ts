import { neutral, scenario, start, step, type Input, type State } from './intersection'
import { course, startPractice, stepPractice, type PracticeState } from './practice'

export type Session = State | PracticeState
export function startSession(id: string, seed: number): Session {
  if (id === course.id) return startPractice()
  if (id === scenario.id) return start(seed)
  throw new Error('Tuntematon skenaario.')
}
export function advanceSession(state: Session, input: Input): Session {
  return state.world === 'course' ? stepPractice(state, input) : step(state, input)
}

export interface Recording {
  version: 1
  scenarioId: string
  seed: number
  inputs: Input[]
}

export function newRecording(seed = scenario.seed, scenarioId = scenario.id): Recording {
  return { version: 1, scenarioId, seed, inputs: [] }
}

export function reconstruct(record: Recording) {
  if (record.version !== 1) {
    throw new Error('Tuntematon uusintaversio tai skenaario.')
  }
  const frames = [startSession(record.scenarioId, record.seed)]
  for (const input of record.inputs) {
    frames.push(advanceSession(frames[frames.length - 1], input))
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
