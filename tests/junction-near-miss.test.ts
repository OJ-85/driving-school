import { beforeAll, expect, it } from 'vitest'
import { eventsFor } from '../src/learning/assessment'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { neutral, start, step, type State } from '../src/sim/intersection'
import { newRecording, reconstruct } from '../src/sim/replay'

beforeAll(prepareCollisions)

it.each([undefined, 'busy'] as const)('restores a close pass at the same tick with density %s', density => {
  const record = newRecording(85, 'koivula-yield', density)
  record.inputs = Array.from({length: 460}, (_, i) => ({...neutral, brake: i < 23, gas: i >= 23}))
  const frames = reconstruct(unpackReplay(packReplay(record))) as State[]
  const event = { tick: 292, rule: 'nearMiss', side: 'right', actor: density ? 3 : 1 }
  const incidents = (s: State) => s.events.filter(e => e.rule === 'nearMiss')
  expect(incidents(frames[291])).toEqual([])
  expect(incidents(frames[292])).toMatchObject([event])
  expect(incidents(frames[460])).toMatchObject([event])
  expect(frames[460].outcome).toBe('finished')
  expect(eventsFor(frames[292])).toContainEqual(expect.objectContaining({
    severity: 'vaaratilanne', tick: 292, title: expect.stringContaining('oikealta'),
    tip: expect.stringContaining('6 cm ja ajonopeus 40 km/h'),
  }))
  const archived = reconstruct({...record, version: density ? 6 : 3}).at(-1) as State
  expect(incidents(archived)).toEqual([])
  expect(archived.traffic).toEqual(frames[460].traffic)
})

it.each([
  {gap: 0.3, speed: 6, expected: true},
  {gap: 0.7, speed: 6, expected: false},
  {gap: 0.3, speed: 2, expected: false},
  {gap: 0.3, speed: 0, expected: false},
])('checks separating perpendicular cars at $gap m and $speed m/s', ({gap, speed, expected}) => {
  const s = start()
  const car = s.traffic[0]
  s.z = car.z
  s.speed = speed
  car.x = s.x - (3.1 + gap)
  expect(step(s, neutral).events.some(e => e.rule === 'nearMiss')).toBe(expected)
})

it('records contact without a close pass for the colliding car', () => {
  const s = start()
  s.z = s.traffic[0].z
  s.traffic[0].x = s.x
  const next = step(s, neutral)
  expect(next.outcome).toBe('collision')
  expect(next.events.map(e => e.rule)).toEqual(['collision'])
})
