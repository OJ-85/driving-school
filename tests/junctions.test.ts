import { scanned } from './scan'
import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { HZ, junctions, lineZ, neutral, start, step, type Input, type State } from '../src/sim/intersection'
import { newRecording, reconstruct } from '../src/sim/replay'

beforeAll(prepareCollisions)

function drive(key: keyof typeof junctions, control: (s: State) => Input) {
  let state = start(85, key)
  const recording = newRecording(85, junctions[key].id)
  const frames = [state]
  while (state.outcome === 'driving') {
    const input = scanned(state.tick, control(state))
    recording.inputs.push(input)
    state = step(state, input, true, true, true)
    frames.push(state)
  }
  return { state, recording, frames }
}
const go = { ...neutral, gas: true }
const brake = { ...neutral, brake: true }

describe('MVP junctions', () => {
  it('crosses an empty junction after looking both ways, without requiring a stop', () => {
    const { state, frames } = drive('empty', s => ({ ...go, look: s.tick < 25 ? -1 : s.tick < 50 ? 1 : 0 }))
    expect(state).toMatchObject({ outcome: 'finished', traffic: [], events: [], sawLeft: true, sawRight: true })
    expect(frames.every(s => s.speed > 0)).toBe(true)
  })
  it('records an omitted observation at entry without inventing a traffic conflict', () => {
    const { state } = drive('empty', s => ({ ...go, look: s.z > 3 ? 1 : -1 }))
    expect(state.events.map(e => e.rule)).toEqual(['scan'])
    expect(state.sawLeft).toBe(false)
  })
  it('requires giving way to left-hand traffic under the triangle', () => {
    const { state } = drive('yield', () => go)
    expect(state.events.some(event => event.side === 'left' && ['yield','collision'].includes(event.rule))).toBe(true)
    expect(state.events.some(event => event.rule === 'stop')).toBe(false)
  })
  it('permits a safe moving crossing under B5 with traffic already clear', () => {
    let s = start(85, 'yield')
    s.traffic = s.traffic.map(car => ({ ...car, x: car.direction * 12 }))
    while (s.outcome === 'driving') {
      s = step(s, go)
      expect(s.speed).toBeGreaterThan(0)
    }
    expect(s).toMatchObject({ outcome: 'finished', events: [] })
  })
  it('changes the priority of the same left-hand approach when B5 is present', () => {
    const signed = start(85, 'yield')
    const car = { ...signed.traffic[0], x: -7.5 }
    const encounter: State = { ...signed, z: car.z, speed: 0, traffic: [car] }
    expect(step(encounter, brake).events.map(event => event.rule)).toEqual(['yield'])
    expect(step({ ...encounter, junction: 'right' }, brake).events).toEqual([])
  })
  it('detects an actual right-side conflict under a sign independently of stopping at the line', () => {
    let s = start(85, 'stop')
    s = { ...s, stoppedAtLine: true, z: -1.8, speed: 0, traffic: [{ ...s.traffic[1], x: 9 }] }
    s = step(s, brake)
    expect(s.events).toEqual([expect.objectContaining({ rule: 'yield', side: 'right' })])
  })
  it('requires a full stop at the line even after stopping well before it', () => {
    const { state } = drive('stop', s => s.tick < 12 * HZ ? brake : {...go,look:-1})
    expect(state).toMatchObject({ outcome: 'finished', stoppedAtLine: false })
    expect(state.events.map(e => e.rule)).toEqual(['stop'])
  })
  it('seeks to a rolling-stop event on the tick the front bumper crosses the line', () => {
    let s = { ...start(85, 'stop'), z: lineZ + 2.2 + 0.001, speed: 0.3 }
    s = step(s, neutral)
    expect(s.events).toEqual([expect.objectContaining({ rule: 'stop', tick: 1 })])
    expect(s.stoppedAtLine).toBe(false)
  })
  it('accepts a complete stop with no arbitrary dwell and reproduces all traffic from recorded inputs', () => {
    const { state, frames, recording } = drive('stop', s => {
      if (s.stoppedAtLine) return s.tick < 12 * HZ ? {...brake,look:-1} : s.speed*3.6<28 ? go : neutral
      return s.z - 2.2 - lineZ <= 1.4 + s.speed ** 2 / 14.4 ? brake : neutral
    })
    expect(state).toMatchObject({ stoppedAtLine: true, outcome: 'finished', events: [] })
    const stopIndex = frames.findIndex(s => s.stoppedAtLine)
    expect(frames[stopIndex - 1].speed).toBeGreaterThan(0)
    expect(frames[stopIndex].speed).toBe(0)
    expect(reconstruct(JSON.parse(JSON.stringify(recording)))).toEqual(frames)
  })
})

describe('side-street scan grading', () => {
  it('grades the scan in every unsignalled junction from replay version 44 and keeps older replays unchanged', () => {
    for (const key of ['right', 'yield', 'stop', 'priority'] as const) {
      const record = newRecording(85, junctions[key].id)
      expect(record.version).toBe(key==='priority' ? 81 : 70)
      record.inputs = Array.from({ length: 200 }, () => ({ ...neutral, gas: true }))
      const graded = reconstruct(record).at(-1)!
      const legacy = reconstruct({ ...record, version: 10 }).at(-1)!
      if (graded.world !== 'street' || legacy.world !== 'street') throw Error('Expected junction')
      expect(graded.events.map(e => e.rule)).toContain('scan')
      expect(legacy.events.map(e => e.rule)).not.toContain('scan')
    }
  })
  it('does not ask for a scan at traffic lights', () => {
    const record = newRecording(85, junctions.signalsRed.id)
    record.inputs = Array.from({ length: 200 }, () => ({ ...neutral, brake: true }))
    const final = reconstruct(record).at(-1)!
    if (final.world !== 'street') throw Error('Expected junction')
    expect(final.events.map(e => e.rule)).not.toContain('scan')
  })
})
