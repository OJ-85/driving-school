import { beforeAll, expect, it } from 'vitest'
import { courseFile, readCourseScenarios } from '../src/content/course-scenarios'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { startPractice, stepPractice } from '../src/sim/practice'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

beforeAll(prepareCourseCollisions)

function drive(variant: 'brakingDry' | 'brakingWet', delay = 0, release = false) {
  let state = startPractice(variant)
  const record = newRecording(undefined, courseFile.scenarios[variant].id)
  expect(state).toMatchObject({ gear: 'D', speed: 30 / 3.6 })
  while (state.outcome === 'driving' && state.tick < 600) {
    const input = { ...neutral, brake: state.tick >= delay && !(release && state.tick >= delay + 8 && state.tick < delay + 45) }
    record.inputs.push(input)
    state = stepPractice(state, input)
  }
  expect(state).toMatchObject({ outcome: 'finished', speed: 0, braking: { startTick: delay + 1 } })
  expect(reconstruct(unpackReplay(packReplay(record))).at(-1)).toEqual(state)
  expect(state.braking!.beforeBrake + state.braking!.afterBrake).toBeCloseTo(courseFile.spawn.z - state.z, 8)
  return state.braking!
}

it('compares dry and wet from the same brake-onset speed within a metre of each ideal reference', () => {
  const dry = drive('brakingDry'), wet = drive('brakingWet')
  expect(dry.beforeBrake).toBe(0)
  expect(wet.startSpeed).toBe(dry.startSpeed)
  for (const [run, deceleration] of [[dry, 9], [wet, 6]] as const) {
    const ideal = run.startSpeed ** 2 / (2 * deceleration)
    expect(run.afterBrake).toBeGreaterThan(ideal)
    expect(run.afterBrake).toBeLessThan(ideal + 1)
  }
  expect(wet.afterBrake).toBeGreaterThan(dry.afterBrake)
})

it('separates the approach from braking and measures a released pedal through to rest', () => {
  const steady = drive('brakingWet', 30), released = drive('brakingWet', 30, true)
  expect(steady.beforeBrake).toBeGreaterThan(4)
  expect(steady.startSpeed).toBeLessThan(30 / 3.6)
  expect(released.beforeBrake).toBe(steady.beforeBrake)
  expect(released.afterBrake).toBeGreaterThan(steady.afterBrake)
})

it('records an unbraked run into the course boundary as a collision', () => {
  let state = startPractice('brakingDry')
  while (state.outcome === 'driving' && state.tick < 600) state = stepPractice(state, neutral)
  expect(state).toMatchObject({ outcome: 'collision', contact: 'edge', braking: { startTick: null, afterBrake: 0 } })
})

it('rejects unsupported pavement and a surface override on a parking drill', () => {
  const file = structuredClone(courseFile)
  file.scenarios.brakingWet.surface = 'gravel'
  expect(() => readCourseScenarios(file, new Set())).toThrow('course-braking-wet.surface')
  file.scenarios.brakingWet.surface = 'wet'
  Object.assign(file.scenarios.stop, { surface: 'wet' })
  expect(() => readCourseScenarios(file, new Set())).toThrow('course-start-stop.surface')
})
