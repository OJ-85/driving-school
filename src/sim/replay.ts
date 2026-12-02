import { neutral, scenario, start, step, type Input } from './intersection'

export interface Recording {
  version: 1
  scenarioId: string
  seed: number
  inputs: Input[]
}

export function newRecording(seed = scenario.seed): Recording {
  return { version: 1, scenarioId: scenario.id, seed, inputs: [] }
}

export function reconstruct(record: Recording) {
  if (record.version !== 1 || record.scenarioId !== scenario.id) {
    throw new Error('Tuntematon uusintaversio tai skenaario.')
  }
  const frames = [start(record.seed)]
  for (const input of record.inputs) {
    frames.push(step(frames[frames.length - 1], input))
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
