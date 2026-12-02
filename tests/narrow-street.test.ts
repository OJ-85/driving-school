import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { approachingLastCar, behindParkedRow, narrowStreet, narrowStreetSteering, shouldWaitForOncoming, startNarrowStreet, stepNarrowStreet, type NarrowStreetState } from '../src/sim/narrow-street'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function checkTraffic(s: NarrowStreetState): Input['check'] {
  if (!s.movedOut) return s.outMirror ? 'shoulder-left' : 'mirror-left'
  if (approachingLastCar(s)) return s.backMirror ? 'shoulder-right' : 'mirror-right'
}

function drive(waitForOncoming: boolean, indicate: boolean, observe = true) {
  let s = startNarrowStreet(85)
  const record = newRecording(85, narrowStreet.scenarios.standard.id)
  let started = false, indicatedReturn = false
  while (s.outcome === 'driving') {
    const wait = waitForOncoming && s.oncomingZ - 2.2 < s.z + 2.2 && !started
    const input: Input = { ...neutral, brake: wait, gas: !wait, steer: wait ? 0 : narrowStreetSteering(s) }
    if (observe) input.check = checkTraffic(s)
    if (!wait && !started) {
      started = true
      if (indicate) input.signal = 'left'
    }
    if (indicate && !indicatedReturn && behindParkedRow(s)) {
      input.signal = 'right'
      indicatedReturn = true
    }
    record.inputs.push(input)
    s = stepNarrowStreet(s, input)
  }
  return { s, record }
}

describe('meeting on a narrow residential street', () => {
  it('lets the oncoming car through, passes all parked cars and finishes wholly on the right', () => {
    const { s, record } = drive(true, true)
    expect(s, JSON.stringify(s)).toMatchObject({ outcome: 'finished', movedOut: true, returning: true, events: [] })
    expect(s.x - 0.9).toBeGreaterThan(0)
    const frames = reconstruct(record)
    expect(frames.at(-1)).toEqual(s)
    expect(frames.some(f => f.x < 0)).toBe(true)
  })
  it('records the first forced brake and replays the conflict at that tick', () => {
    const { s, record } = drive(false, true)
    const yieldEvent = s.events.find(e => e.rule === 'yield')
    expect(yieldEvent, JSON.stringify(s)).toBeDefined()
    expect(s.events.filter(e => e.rule === 'yield')).toHaveLength(1)
    const frames = reconstruct(record) as NarrowStreetState[]
    const tick = yieldEvent!.tick
    expect(frames[tick].braking).toBe(true)
    expect(frames[tick].oncomingSpeed).toBeLessThan(frames[tick - 1].oncomingSpeed)
    expect(frames.at(-1)).toEqual(s)
  })
  it('evaluates the outward and return signals independently of a successful yield', () => {
    const { s } = drive(true, false)
    expect(s.outcome).toBe('finished')
    expect(s.events.map(e => e.rule)).toEqual(['outSignal','backSignal'])
  })
  it('assesses each mirror and blind-spot check before its own manoeuvre', () => {
    const { s } = drive(true, true, false)
    expect(s.events.map(e => e.rule)).toEqual(['outMirror','outShoulder','backMirror','backShoulder'])
    const early = stepNarrowStreet(startNarrowStreet(85), { ...neutral, check: 'shoulder-right' })
    expect(early.backShoulder).toBe(false)
  })
  it.each([0,1,2])('distinguishes low clearance from hitting parked car %i', i => {
    const s = { ...startNarrowStreet(85), z: narrowStreet.map.parkedZ[i], speed: 0 }
    const close = stepNarrowStreet({ ...s, x: -0.15 }, neutral)
    expect(close.outcome).toBe('driving')
    expect(close.events).toContainEqual({ tick: 1, rule: 'clearance', parkedIndex: i })
    const hit = stepNarrowStreet({ ...s, x: 1.15 }, neutral)
    expect(hit.outcome).toBe('collision')
    expect(hit.events).toContainEqual({ tick: 1, rule: 'parked', parkedIndex: i })
    expect(stepNarrowStreet(hit, neutral)).toBe(hit)
  })
  it.each([1, 2] as const)('replays the first parked car impact at tick 177 in version %i', version => {
    const record = newRecording(85, narrowStreet.scenarios.standard.id)
    expect(record.version).toBe(2)
    record.version = version
    let s = startNarrowStreet(record.seed)
    const input = { ...neutral, gas: true }
    while (s.outcome === 'driving') {
      record.inputs.push(input)
      s = stepNarrowStreet(s, input, version)
    }
    expect(s).toMatchObject({ outcome: 'collision', tick: 177, events: [{ rule: 'parked', parkedIndex: 0, tick: 177 }] })
    expect(reconstruct(record).at(-1)).toEqual(s)
  })
  it('accepts a safe moving pass if the driver can clear the entire row ahead of distant traffic', () => {
    let s = { ...startNarrowStreet(85), oncomingZ: -160 }
    expect(shouldWaitForOncoming(s)).toBe(false)
    let indicatedReturn = false, lowest = s.speed
    while (s.outcome === 'driving') {
      const input: Input = { ...neutral, gas: true, steer: narrowStreetSteering(s), check: checkTraffic(s) }
      if (!s.tick) input.signal = 'left'
      if (!indicatedReturn && behindParkedRow(s)) {
        input.signal = 'right'
        indicatedReturn = true
      }
      s = stepNarrowStreet(s, input)
      lowest = Math.min(lowest, s.speed)
    }
    expect(lowest).toBeGreaterThan(0)
    expect(s).toMatchObject({ outcome: 'finished', events: [] })
  })
  it('distinguishes a close meeting from both a parked-car clearance error and a collision', () => {
    const s = { ...startNarrowStreet(85), z: 22, x: 0.5, oncomingZ: 22, speed: 0 }
    const close = stepNarrowStreet(s, neutral)
    expect(close.outcome).toBe('driving')
    expect(close.events.map(e => e.rule)).toContain('meetingSpace')
    expect(close.events.map(e => e.rule)).not.toContain('clearance')
    const clear = stepNarrowStreet({ ...s, x: 1.0 }, neutral)
    expect(clear.events.map(e => e.rule)).not.toContain('meetingSpace')
  })
  it('lets the oncoming car resume if the player pulls back into a gap', () => {
    const s = { ...startNarrowStreet(85), x: -1.05, z: 22, oncomingZ: 13, speed: 0 }
    const blocked = stepNarrowStreet(s, neutral)
    expect(blocked.braking).toBe(true)
    const clear = stepNarrowStreet({ ...blocked, x: 1.5 }, neutral)
    expect(clear.braking).toBe(false)
    expect(clear.oncomingSpeed).toBeGreaterThan(blocked.oncomingSpeed)
  })
  it('distinguishes an oncoming collision, kerb excursion and failure to return', () => {
    const s = startNarrowStreet(85)
    const hit = stepNarrowStreet({ ...s, x: s.oncomingX, z: s.oncomingZ, speed: 0 }, neutral)
    expect(hit.outcome).toBe('collision')
    expect(hit.events.map(e => e.rule)).toContain('oncoming')
    for (const [x, z, rule] of [[2.3,25,'edge'],[-1.3,-33,'return']] as const) {
      const wrong = stepNarrowStreet({ ...s, x, z }, neutral)
      expect(wrong.outcome).toBe('off-route')
      expect(wrong.events.map(e => e.rule)).toContain(rule)
    }
  })
})
