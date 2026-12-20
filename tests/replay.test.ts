import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { unpackReplay } from '../src/learning/history'
import { HZ, neutral, start, step, type Input } from '../src/sim/intersection'
import { advanceSession, exampleConflict, newRecording, reconstruct, retryBeforeEvent } from '../src/sim/replay'

beforeAll(prepareCollisions)

it('reconstructs every tick, including pedal changes and side views, from serialized inputs', () => {
  const record = newRecording(1234)
  const original = [start(record.seed)]
  while (original[original.length - 1].outcome === 'driving') {
    const previous = original[original.length - 1]
    const input: Input = { gas: previous.tick > HZ * 6 && previous.speed*3.6<28, brake: previous.tick <= HZ * 6,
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
  expect(end).toMatchObject({world:'street', sawLeft:true, sawRight:true, events:[
    {tick:end.eventTick,rule:'speed',limit:30},
    {tick:217, rule:'yield', side:'right'}, {tick:end.tick, rule:'collision', side:'right'},
  ]})
  const event = end.eventTick!
  expect(frames[event - 1].eventTick).toBeNull()
  expect(frames.slice(event).every(frame => frame.eventTick === event)).toBe(true)
})

it.each([
  { id: 'koivula-pedestrian', brakeAt: 0, brakeTicks: 24, oldTick: 289, newTick: 290 },
  { id: 'koivula-stopped-at-crossing', brakeAt: 0, brakeTicks: 34, oldTick: 330, newTick: 331 },
  { id: 'koivula-exam-route', brakeAt: 100, brakeTicks: 18, oldTick: 414, newTick: 415 },
])('restores the original pedestrian contact time for each archive version of $id', ({id, brakeAt, brakeTicks, oldTick, newTick}) => {
  expect(newRecording(85, id).version).toBe(id==='koivula-exam-route'?12:72)
  const gas = { ...neutral, gas: true }
  for (const version of [1, 2, 3] as const) {
    const tick = version === 3 ? newTick : oldTick
    const runs = [
      { input: gas, ticks: brakeAt },
      { input: { ...neutral, brake: true }, ticks: brakeTicks },
      { input: gas, ticks: tick - brakeAt - brakeTicks },
    ].filter(run => run.ticks > 0)
    const frames = reconstruct(unpackReplay({ scenarioId: id, seed: 85, version, runs }))
    expect(frames[tick - 1].outcome).toBe('driving')
    expect(frames[tick]).toMatchObject({ outcome: 'collision', events: expect.arrayContaining([{ tick, rule: 'contact',
      ...(id === 'koivula-exam-route' ? { at: 35 } : {}) }]) })
  }
})

it.each([
  [0, 199, 0, 'left'], [13, 256, 1, 'right'], [130, 473, 2, 'left'], [204, 540, 3, 'right'],
] as const)('replays the correct cross-traffic vehicle after %i braking ticks', (delay, tick, actor, side) => {
  const record = newRecording(85, 'koivula-yield')
  expect(record.version).toBe(70)
  record.inputs = Array.from({ length: tick }, (_, i) => ({ ...neutral, gas: i >= delay, brake: i < delay }))
  for (const version of [1, 3] as const) {
    const frames = reconstruct({ ...record, version })
    expect(frames[tick - 1].outcome).toBe('driving')
    expect(frames[tick]).toMatchObject({ outcome: 'collision', events: expect.arrayContaining([{ tick, rule: 'collision', actor, side }]) })
  }
})

it('forks the four seconds before the selected event with its original version, traffic and earlier inputs', () => {
  const source = {...newRecording(85,'koivula-yield'),version:3 as const}
  source.inputs = Array.from({length:473},(_,i)=>({...neutral,gas:i>=130,brake:i<130}))
  const original = reconstruct(source)
  expect(original.at(-1)?.outcome).toBe('collision')
  const {record,state} = retryBeforeEvent(source,473)
  expect(record.inputs).toEqual(source.inputs.slice(0,473-4*HZ))
  expect(state).toEqual(original[473-4*HZ])
  expect(state.speed).toBeGreaterThan(0)
  let corrected=state
  while (corrected.outcome==='driving') {
    const wait = corrected.tick < state.tick + 6*HZ
    const input:Input = {...neutral,brake:wait,gas:!wait,look:corrected.tick%100<50 ? -1 : 1}
    record.inputs.push(input)
    corrected=advanceSession(corrected,input,record.version)
  }
  expect(corrected).toMatchObject({outcome:'finished',eventTick:null})
  expect(reconstruct(record).at(-1)).toEqual(corrected)
  expect(source.inputs.length).toBe(473)
  expect(reconstruct(source).at(-1)).toEqual(original.at(-1))
})

it('starts at the original seed and configuration for early events', () => {
  const source = newRecording(719,'koivula-yield','busy')
  source.inputs = Array(30).fill(neutral)
  const {record,state} = retryBeforeEvent(source,25)
  expect(record).toEqual({...source,inputs:[]})
  expect(state).toEqual(reconstruct(source)[0])
  expect(()=>retryBeforeEvent(source,31)).toThrow()
})

it('rejects a recording from an unknown scenario', () => {
  expect(() => reconstruct({ ...newRecording(), scenarioId: 'other' })).toThrow()
})

it('starts and records every exercise with a random retry seed', async () => {
  const { exerciseChoices } = await import('../src/view/exercises')
  for (const seed of [1, 2 ** 31 + 7, 4294967295]) {
    for (const { id } of exerciseChoices) {
      const record = newRecording(seed, id)
      record.inputs = Array.from({ length: 120 }, () => ({ ...neutral, gas: true }))
      expect(reconstruct(record).length, id).toBe(121)
    }
  }
})
