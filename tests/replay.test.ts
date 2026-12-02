import { expect, it } from 'vitest'
import { HZ, start, step, type Input } from '../src/sim/intersection'
import { exampleConflict, newRecording, reconstruct } from '../src/sim/replay'

it('reconstructs every tick, including pedal changes and side views, from serialized inputs', () => {
  const record = newRecording(1234)
  const original = [start(record.seed)]
  while (original[original.length - 1].outcome === 'driving') {
    const previous = original[original.length - 1]
    const input: Input = { gas: previous.tick > HZ * 6, brake: previous.tick <= HZ * 6,
      look: previous.tick < HZ ? -1 : previous.tick < HZ * 3 ? 1 : 0 }
    record.inputs.push(input)
    original.push(step(previous, input))
  }
  expect(reconstruct(JSON.parse(JSON.stringify(record)))).toEqual(original)
  expect(original.at(-1)).toMatchObject({ outcome: 'finished', eventTick: null })
})

it('locates the first conflict in the example and preserves it through the end', () => {
  const frames = reconstruct(exampleConflict())
  const end = frames[frames.length - 1]
  expect(end.eventTick).toBeGreaterThan(0)
  const event = end.eventTick!
  expect(frames[event - 1].eventTick).toBeNull()
  expect(frames.slice(event).every(frame => frame.eventTick === event)).toBe(true)
})

it('rejects a recording from an unknown scenario', () => {
  expect(() => reconstruct({ ...newRecording(), scenarioId: 'other' })).toThrow()
})
