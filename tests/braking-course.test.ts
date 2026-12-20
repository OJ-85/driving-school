import { beforeAll, expect, it } from 'vitest'
import { courseFile, readCourseScenarios } from '../src/content/course-scenarios'
import { entrySpeeds, stoppingDistances, type EntrySpeed } from '../src/content/braking-surfaces'
import { brakingSpeedPictures } from '../src/content/theory-braking-speed-pictures'
import { recommendedTheoryDrive } from '../src/learning/theory'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { startPractice, stepPractice } from '../src/sim/practice'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { playRecording } from '../src/sim/headless'
import { neutral } from '../src/sim/vehicle'

beforeAll(prepareCourseCollisions)

function drive(variant: 'brakingDry' | 'brakingWet' | 'brakingSnow' | 'brakingIce', delay = 0, release = false, entryKmh?: EntrySpeed) {
  let state = startPractice(variant, entryKmh)
  const record = newRecording(undefined, courseFile.scenarios[variant].id, undefined, entryKmh)
  expect(state).toMatchObject({ gear: 'D', speed: (entryKmh ?? 30) / 3.6 })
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

it.each([
  ['brakingDry', 'dry', 9], ['brakingWet', 'wet', 6], ['brakingSnow', 'snow', 3], ['brakingIce', 'ice', 1.5],
] as const)('calibrates and replays %s within one metre of its independent full-brake reference', (variant, surface, deceleration) => {
  for (const entryKmh of entrySpeeds) {
    const run = drive(variant, 0, false, entryKmh)
    expect(run).toMatchObject({ surface, entryKmh, beforeBrake: 0, startSpeed: entryKmh / 3.6 })
    const ideal = run.startSpeed ** 2 / (2 * deceleration)
    expect(run.afterBrake).toBeGreaterThan(ideal)
    expect(run.afterBrake).toBeLessThan(ideal + 1)
  }
})

it('compares the same one-second reaction interval and four braking distances at different speeds', () => {
  const slow = stoppingDistances(36), fast = stoppingDistances(72)
  expect(slow.map(row => row.label)).toEqual(['Kuiva asfaltti', 'Märkä asfaltti', 'Lumi', 'Jää'])
  for (const [index, a] of [9, 6, 3, 1.5].entries()) {
    expect(slow[index]).toMatchObject({ reaction: 10, braking: 50 / a, total: 10 + 50 / a })
    expect(fast[index]).toMatchObject({ reaction: 20, braking: 200 / a, total: 20 + 200 / a })
  }
})

it.each([0.5,1,1.5,2])('changes only the distance before braking for a %s second reaction', seconds => {
  const baseline = stoppingDistances(36)
  for (const [index,row] of stoppingDistances(36,seconds).entries()) {
    expect(row.reaction).toBe(10 * seconds)
    expect(row.braking).toBe(baseline[index].braking)
    expect(row.total).toBe(10 * seconds + baseline[index].braking)
  }
})

it('matches the pictured instruments and recommended setup to each recorded braking run', () => {
  const verified = new Set<string>()
  for (const variant of ['brakingDry','brakingWet','brakingSnow','brakingIce'] as const) {
    for (const entryKmh of [20,50] as const) {
      let state = startPractice(variant, entryKmh)
      const id = courseFile.scenarios[variant].id
      while (state.outcome === 'driving' && state.tick < 700) {
        state = stepPractice(state, {...neutral,brake:state.tick >= 60})
        const moment = state.tick === 60 ? 'coast' : state.tick === 90 ? 'brake' : state.outcome === 'finished' ? 'stop' : null
        if (!moment) continue
        const photo = brakingSpeedPictures.find(q => q.id === `kuva-${id}-${entryKmh}-${moment}`)
        if (!photo) continue
        const metres = (n:number) => n.toFixed(1).replace('.',',') + ' m'
        expect(photo.scene.description).toContain(`Nopeus on ${Math.round(state.speed * 3.6)} km/h.`)
        expect(photo.scene.description).toContain(`Ennen jarrua ${metres(state.braking!.beforeBrake)}, jarrun alusta ${metres(state.braking!.afterBrake)}.`)
        expect(recommendedTheoryDrive(photo)).toMatchObject({id,entryKmh})
        verified.add(photo.id)
      }
    }
  }
  expect(verified.size).toBe(21)
  expect(verified.size).toBe(brakingSpeedPictures.length)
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

it('retains the original 30 km/h run for archives without a speed', async () => {
  const legacy = newRecording(undefined, 'course-braking-ice')
  expect(legacy.version).toBe(2)
  expect(legacy).not.toHaveProperty('entryKmh')
  const brake = { ...neutral, brake: true }
  legacy.inputs = Array(450).fill(brake)
  const original = reconstruct(legacy)
  expect(original[0].speed).toBe(30 / 3.6)
  expect(original.at(-1)).toMatchObject({ outcome: 'finished' })
  const explicit = newRecording(undefined, legacy.scenarioId, undefined, 30)
  expect(reconstruct({ ...explicit, inputs: legacy.inputs })).toEqual(original)
  const fast = newRecording(undefined, legacy.scenarioId, undefined, 50)
  fast.inputs = Array(600).fill(brake)
  const packed = packReplay(fast)
  expect((await playRecording(packed, 0)).state.speed).toBe(50 / 3.6)
  expect((await playRecording(packed)).state).toEqual(reconstruct(fast).at(-1))
})

it('rejects incompatible speed metadata on input and playback', () => {
  const legacy = newRecording(undefined, 'course-braking-snow')
  const speed = { ...legacy, version: 8, entryKmh: 50 }
  for (const record of [{...legacy,entryKmh:20}, {...speed,entryKmh:undefined}, {...speed,entryKmh:'50'},
    {...speed,entryKmh:40}, {...speed,scenarioId:'course-steering'}, {...speed,trafficDensity:'busy'}])
    expect(() => startRecording(record)).toThrow()
  expect(() => newRecording(undefined, 'course-steering', undefined, 50)).toThrow()
  expect(() => newRecording(undefined, legacy.scenarioId, 'busy', 20)).toThrow()
})

it('keeps the extended track bounded on an unbraked 50 km/h approach', () => {
  let state = startPractice('brakingIce', 50)
  while (state.outcome === 'driving' && state.tick < 800) state = stepPractice(state, neutral)
  expect(state).toMatchObject({ outcome: 'collision', contact: 'edge' })
  expect(state.z).toBeLessThan(-77)
  expect(state.z).toBeGreaterThan(-79)
})

it('rejects unsupported pavement and a surface override on a parking drill', () => {
  const file = structuredClone(courseFile)
  file.scenarios.brakingWet.surface = 'gravel'
  expect(() => readCourseScenarios(file, new Set())).toThrow('course-braking-wet.surface')
  file.scenarios.brakingWet.surface = 'wet'
  Object.assign(file.scenarios.stop, { surface: 'wet' })
  expect(() => readCourseScenarios(file, new Set())).toThrow('course-start-stop.surface')
})
