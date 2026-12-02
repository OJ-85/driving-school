import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { courseFile } from '../src/content/course-scenarios'
import { drills, missingChecks, startPractice, steeringGuide, stepPractice, type CourseVariant, type PracticeState } from '../src/sim/practice'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCourseCollisions)

function drive(variant: CourseVariant, inputAt: (s: PracticeState) => Input) {
  let s = startPractice(variant)
  const record = newRecording(85, drills[variant].id)
  while (s.outcome === 'driving') {
    const input = inputAt(s)
    record.inputs.push(input)
    s = stepPractice(s, input)
  }
  expect(reconstruct(record).at(-1)).toEqual(s)
  return s
}

describe('guided course tasks', () => {
  it('holds the parked car still and reports omitted checks when the inspection ends', () => {
    const s = drive('inspection', s => ({ ...neutral, selectGear: 'D', brake: !s.tick, gas: true, cabin: s.tick === 120 ? 'finish' : undefined }))
    expect(s).toMatchObject({ gear: 'P', z: courseFile.spawn.z, speed: 0, eventTick: 121 })
    expect(missingChecks(s.cabin)).toEqual(['ovi', 'istuin', 'turvavyö', 'peilit'])
  })
  it('requires all three mirrors after the last seat adjustment', () => {
    const inputs: Partial<Input>[] = [
      { cabin: 'door' }, { cabin: 'belt' }, { cabin: 'seat-low' }, { check: 'mirror-left' },
      { cabin: 'seat-high' }, { check: 'mirror-center' }, { check: 'mirror-right' },
    ]
    const incomplete = drive('inspection', s => ({ ...neutral, ...(inputs[s.tick] ?? { cabin: 'finish' }) }))
    expect(missingChecks(incomplete.cabin)).toEqual(['peilit'])
    inputs.push({ check: 'mirror-left' })
    const complete = drive('inspection', s => ({ ...neutral, ...(inputs[s.tick] ?? { cabin: 'finish' }) }))
    expect(complete).toMatchObject({ outcome: 'finished', eventTick: null })
  })
  it('accepts a complete forward stop without requiring reverse or park', () => {
    const s = drive('stop', s => ({ ...neutral, selectGear: 'D', brake: s.gear === 'P' || s.z < -4, gas: s.z >= -4 }))
    expect(s).toMatchObject({ outcome: 'finished', gear: 'D', speed: 0, eventTick: null })
  })
  it('permits a real steered route through both gates into the end bay', () => {
    const s = drive('steering', s => ({ ...neutral, selectGear: 'D', brake: s.gear === 'P' || s.z <= -15,
      steer: steeringGuide(s), gas: s.speed < 3.2 && s.z > -15 }))
    expect(s).toMatchObject({ gatesPassed: 2, outcome: 'finished', eventTick: null })
  })
  it('ends a bypass at the first missed gate', () => {
    const s = stepPractice({ ...startPractice('steering'), gear: 'D', z: 7.01, x: 7, speed: 3 }, neutral)
    expect(s).toMatchObject({ gatesPassed: 0, outcome: 'off-route', eventTick: 1 })
  })
  it.each([true, false])('records rear checks before reversing, checked=%s', checked => {
    const s = drive('reverse', s => {
      if (s.tick < 2) return { ...neutral, check: checked ? s.tick === 0 ? 'mirror-center' : 'shoulder-right' : undefined }
      if (s.gear === 'P') return { ...neutral, brake: true, selectGear: 'R' }
      if (s.speed === 0 && s.reverseEntry) return { ...neutral, brake: true, selectGear: 'P' }
      return { ...neutral, brake: s.z >= 5, gas: s.z < 5 }
    })
    expect(s).toMatchObject({ outcome: 'finished', reverseEntry: true, gear: 'P' })
    expect(s.eventTick === null).toBe(checked)
  })
})
