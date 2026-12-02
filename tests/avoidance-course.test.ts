import { beforeAll, expect, it } from 'vitest'
import { courseFile, readCourseScenarios } from '../src/content/course-scenarios'
import { eventsFor } from '../src/learning/assessment'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { startPractice, stepPractice } from '../src/sim/practice'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCourseCollisions)

function drive(surface: 'avoidanceDry' | 'avoidanceSnow' | 'avoidanceIce', controls: (tick: number) => Input) {
  let s = startPractice(surface)
  const record = newRecording(85, courseFile.scenarios[surface].id)
  while (s.outcome === 'driving' && s.tick < 1100) {
    const input = controls(s.tick)
    record.inputs.push(input)
    s = stepPractice(s, input)
  }
  return { s, record }
}

it.each([
  ['avoidanceDry', 210, 14], ['avoidanceSnow', 210, 14], ['avoidanceIce', 260, 18],
] as const)('drives both gates on %s and restores the first steering frame', (surface, returnAt, duration) => {
  const {s, record} = drive(surface, tick => ({...neutral, steer: tick < 6 ? 1 : tick >= returnAt && tick < returnAt + duration ? -1 : 0}))
  expect(s).toMatchObject({outcome:'finished', gatesPassed:2, contact:null, avoidanceStart:{tick:1}})
  expect(s.avoidanceStart?.speedKmh).toBeCloseTo(30)
  expect(eventsFor(s)).toEqual([])
  const frames = reconstruct(unpackReplay(packReplay(record)))
  expect(frames[1]).toMatchObject({avoidanceStart:{tick:1,distance:31.8}})
  expect(frames.at(-1)).toEqual(s)
})

it('hits the cone row when driving straight and misses the return gate when staying in the bypass lane', () => {
  const straight = drive('avoidanceIce', () => neutral).s
  expect(straight).toMatchObject({outcome:'collision', contact:'cone', avoidanceStart:null})
  const outside = drive('avoidanceDry', tick => ({...neutral, steer:tick < 6 ? 1 : 0})).s
  expect(outside).toMatchObject({outcome:'off-route',gatesPassed:1})
  expect(eventsFor(outside)[0].tick).toBe(outside.tick)
})

it('replays the same steering inputs on snow and ice with different outcomes', () => {
  const controls = (tick: number): Input => ({...neutral, steer: tick < 6 ? 1 : tick >= 210 && tick < 224 ? -1 : 0})
  expect(drive('avoidanceSnow', controls).s).toMatchObject({outcome:'finished', gatesPassed:2})
  expect(drive('avoidanceIce', controls).s).toMatchObject({outcome:'collision', gatesPassed:0, contact:'cone'})
})

it('uses less lateral acceleration on ice and shares grip with the brake', () => {
  function turn(surface: 'avoidanceDry' | 'avoidanceSnow' | 'avoidanceIce', brake: boolean) {
    let s = startPractice(surface)
    for (let i=0; i<35; i++) s = stepPractice(s,{...neutral,steer:1,brake})
    return s.heading
  }
  expect(turn('avoidanceDry',false)).toBeGreaterThan(turn('avoidanceSnow',false))
  expect(turn('avoidanceSnow',false)).toBeGreaterThan(turn('avoidanceIce',false))
  expect(turn('avoidanceIce',false)).toBeGreaterThan(turn('avoidanceIce',true))
})

it('rejects a cone row inside the bypass gate', () => {
  const invalid = structuredClone(courseFile)
  invalid.map.avoidance.obstacle[0][0] = invalid.map.avoidance.gates[0].x
  expect(() => readCourseScenarios(invalid,new Set())).toThrow('map.avoidance')
})
