import { describe, expect, it } from 'vitest'
import { childrenAt, nearChildren, postedLimit, schoolZone, startSchool, stepSchool } from '../src/sim/school-zone'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, HZ } from '../src/sim/vehicle'

function drive(target: number) {
  let s = startSchool(85)
  const record = newRecording(85, schoolZone.scenarios.standard.id)
  while (s.outcome === 'driving') {
    const input = { ...neutral, gas: s.speed * 3.6 < target, brake: s.speed * 3.6 > target + 1 }
    record.inputs.push(input)
    s = stepSchool(s, input)
  }
  return { s, record }
}

describe('Koulukatu', () => {
  it('switches the limit when the front bumper reaches each sign', () => {
    for (const [signZ, before, after] of [[schoolZone.map.entryZ, 40, 30], [schoolZone.map.exitZ, 30, 40]]) {
      expect(postedLimit(signZ + 2.2 + 0.001)).toBe(before)
      expect(postedLimit(signZ + 2.2)).toBe(after)
    }
  })
  it('accepts a cautious pass without requiring a stop and replays the route', () => {
    const { s, record } = drive(18)
    expect(s.outcome).toBe('finished')
    expect(s.events).toEqual([])
    expect(s.tick).toBe(1019)
    const frames = reconstruct(record)
    expect(frames.at(-1)).toEqual(s)
    expect(frames.every(frame => frame.speed > 0)).toBe(true)
  })
  it('separates child caution from posted limits and seeks to the actual event', () => {
    const { s, record } = drive(27)
    expect(s.events.map(event => event.rule)).toEqual(['children'])
    expect(s.tick).toBe(691)
    const event = s.events[0]
    expect(event.tick).toBe(342)
    const frames = reconstruct(record)
    expect(nearChildren(frames[event.tick].z)).toBe(true)
    expect(nearChildren(frames[event.tick - 1].z)).toBe(false)
    expect(frames[event.tick].speed * 3.6).toBeLessThan(event.limit)
  })
  it('reports the lower limit on entry even if the driver was already speeding', () => {
    const { s } = drive(44)
    expect(s.tick).toBe(443)
    expect(s.events.map(e => e.tick)).toEqual([48, 142, 225, 372])
    expect(s.events.map(({ rule, limit }) => [rule, limit])).toEqual([
      ['limit', 40], ['limit', 30], ['children', 30], ['limit', 40],
    ])
  })
  it('detects acceleration inside the 30 section away from children', () => {
    const s = stepSchool({ ...startSchool(1), z: -16, speed: 9 }, neutral)
    expect(s.events.map(({ rule, limit }) => [rule, limit])).toEqual([['limit', 30]])
    expect(stepSchool({ ...startSchool(1), z: -26, speed: 9 }, neutral).events).toEqual([])
  })
  it('keeps both children on the pavement, including after a long wait', () => {
    const s = startSchool(85)
    expect(stepSchool(s, neutral).walkingTicks).toBe(0)
    expect(stepSchool({ ...s, z: 20 }, neutral).walkingTicks).toBe(1)
    const start = childrenAt(0, s.children)
    const end = childrenAt(30 * HZ, s.children)
    for (const [i, child] of end.entries()) {
      expect(child.x).toBeLessThan(start[i].x)
      expect(child.x).toBeGreaterThan(schoolZone.map.roadHalfWidth + 0.2)
      expect(child.stride).toBe(0)
    }
    expect(startSchool(555).children[0].speed).not.toBe(s.children[0].speed)
  })
  it('ends an unfinished drive on timeout and freezes the terminal frame', () => {
    const s = stepSchool({ ...startSchool(1), tick: 90 * HZ - 1 }, neutral)
    expect(s.outcome).toBe('timeout')
    expect(stepSchool(s, neutral)).toBe(s)
  })
})
