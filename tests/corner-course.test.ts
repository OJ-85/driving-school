import { beforeAll, expect, it } from 'vitest'
import { corner } from '../src/content/corner-track'
import { courseFile, readCourseScenarios } from '../src/content/course-scenarios'
import { eventsFor } from '../src/learning/assessment'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { cornerContact } from '../src/sim/corner-course'
import { startPractice, stepPractice } from '../src/sim/practice'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function drive(variant: 'cornerDry' | 'cornerSnow' | 'cornerIce', control: (tick: number) => Input) {
  let s = startPractice(variant)
  const record = newRecording(85, courseFile.scenarios[variant].id)
  while (s.outcome === 'driving' && s.tick < 1200) {
    const input = control(s.tick)
    record.inputs.push(input)
    s = stepPractice(s, input)
  }
  return {s, record}
}

const fast = (t: number): Input => ({...neutral, gas:t%30 < 5, steer:t >= 238 && t < 431 && t%10 < 3 ? 1 : 0})
const prepared = (t: number): Input => ({...neutral, brake:t < 120, gas:t >= 120 && t%30 < 5,
  steer:t >= 326 && t < 630 && t%10 < 6 ? 1 : 0})

it('compares the same fast approach on dry asphalt and ice', () => {
  expect(drive('cornerDry',fast).s.outcome).toBe('finished')
  const {s, record} = drive('cornerIce',fast)
  expect(s).toMatchObject({outcome:'off-route', cornerRun:{edge:'outside'}, eventTick:s.tick})
  expect(eventsFor(s)).toMatchObject([{title:'Kaarteen ulkoreuna ylittyi', tick:s.tick}])
  expect(reconstruct(unpackReplay(packReplay(record))).at(-1)).toEqual(s)
})

it('brakes before the icy bend and replays the entry and exit', () => {
  const {s, record} = drive('cornerIce',prepared)
  expect(s.outcome).toBe('finished')
  expect(eventsFor(s)).toEqual([])
  const entry = s.cornerRun!.entry!
  expect(entry.speedKmh).toBeCloseTo(19,0)
  const frames = reconstruct(unpackReplay(packReplay(record)))
  expect(frames[entry.tick-1]).toMatchObject({cornerRun:{entry:null}})
  expect(frames[entry.tick]).toMatchObject({cornerRun:{entry}})
  expect(frames.at(-1)).toEqual(s)
})

it('checks the full car against both sides of the arc', () => {
  const radial = (r: number) => ({x:-r/Math.sqrt(2), z:-r/Math.sqrt(2), heading:Math.PI/4})
  expect(cornerContact(radial(corner.radius))).toBeNull()
  expect(cornerContact(radial(corner.radius - corner.laneWidth/2 + 0.6))).toBe('inside')
  expect(cornerContact(radial(corner.radius + corner.laneWidth/2 - 0.6))).toBe('outside')
})

it('keeps a stopped car on the approach and rejects invalid corner geometry', () => {
  const s = drive('cornerSnow', () => ({...neutral,brake:true})).s
  expect(s).toMatchObject({outcome:'driving', speed:0, cornerRun:{entry:null, edge:null}})
  const invalid = structuredClone(courseFile)
  invalid.map.corner.radius = -5
  expect(() => readCourseScenarios(invalid,new Set())).toThrow('map.corner')
})
