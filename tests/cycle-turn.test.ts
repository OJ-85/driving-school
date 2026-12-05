import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { cycleTurn, startCycleTurn, stepCycleTurn, type CycleTurnState } from '../src/sim/cycle-turn'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { turnCue } from '../src/view/exercises'

beforeAll(prepareCollisions)

function steering(s: CycleTurnState) {
  const cue = turnCue(s)
  return cue.startsWith('Ohjaa oikealle') ? 1 : cue.startsWith('Ohjaa vasemmalle') ? -1 : 0
}

function drive(waitTicks: number, prepare: boolean, version: 1 | 2 | 3 | 4 | 7 = 7, variant = cycleTurn.scenarios.standard) {
  let s = startCycleTurn(85, variant)
  const record = newRecording(85, variant.id)
  expect(record.version).toBe(34)
  record.version = version
  while (s.outcome === 'driving') {
    const wait = s.tick < waitTicks
    const input: Input = { ...neutral, gas: !wait, brake: wait, steer: steering(s) }
    if (prepare && s.tick === 2) input.signal = 'right'
    if (prepare && s.tick === 5) input.check = 'mirror-right'
    if (prepare && s.tick === 10) input.check = 'shoulder-right'
    record.inputs.push(input)
    s = stepCycleTurn(s, input, version)
  }
  return { s, record }
}

describe('right turn across the cycle track', () => {
  it.each([
    {delay:330, outcome:'finished', rule:null},
    {delay:0, outcome:'finished', rule:'scooterYield'},
    {delay:15, outcome:'collision', rule:'scooterContact'},
  ])('replays the scooter encounter after waiting $delay ticks', ({delay,outcome,rule}) => {
    const {s,record} = drive(delay, true, 7, cycleTurn.scenarios.scooter)
    expect(s.riderKind).toBe('scooter')
    expect(s.outcome).toBe(outcome)
    expect(s.events.map(event => event.rule)).toEqual(rule ? [rule] : [])
    const frames = reconstruct(record)
    expect(frames.at(-1)).toEqual(s)
    if (rule === 'scooterYield') {
      const first = frames[s.events[0].tick] as CycleTurnState
      expect(first.yielding).toBe(true)
      expect(first.cyclistSpeed).toBeLessThan(first.cruise)
      expect(s.yielding).toBe(false)
      const beforeFinish = frames.at(-2) as CycleTurnState
      expect(s.cyclistSpeed).toBeGreaterThan(beforeFinish.cyclistSpeed)
    }
  })
  it('distinguishes the shorter scooter footprint from a bicycle at the same position', () => {
    for (const [variant, outcome] of [[cycleTurn.scenarios.scooter,'driving'],[cycleTurn.scenarios.standard,'collision']] as const) {
      const state = {...startCycleTurn(85, variant), x:cycleTurn.map.trackX, z:2, speed:0, heading:Math.PI/2, cyclistZ:0.45, cyclistSpeed:0}
      expect(stepCycleTurn(state, neutral).outcome).toBe(outcome)
    }
  })
  it('can wait for the cyclist, signal, check and manually turn into the eastbound lane', () => {
    const { s, record } = drive(330, true)
    expect(s, JSON.stringify(s)).toMatchObject({ outcome: 'finished', events: [], signal: 'off' })
    expect(s.x).toBeGreaterThanOrEqual(cycleTurn.triggers.finishX)
    expect(s.z).toBeGreaterThan(0.9)
    expect(s.z).toBeLessThan(3.2)
    expect(reconstruct(record).at(-1)).toEqual(s)
  })
  it('a rushed turn affects the cyclist and replays the conflict at its original tick', () => {
    const { s, record } = drive(0, true)
    const conflict = s.events.find(e => e.rule === 'yield' || e.rule === 'contact')
    expect(conflict, JSON.stringify(s)).toBeDefined()
    const frame = reconstruct(record)[conflict!.tick] as CycleTurnState
    expect(frame.events.at(-1)?.tick).toBe(conflict!.tick)
    expect(frame.yielding || frame.outcome === 'collision').toBe(true)
  })
  it('scores missing checks and indicator independently of yielding', () => {
    const { s } = drive(330, false)
    expect(s.events.map(e => e.rule).sort()).toEqual(['mirror','shoulder','signal'])
  })
  it('checks bicycle contact against the rotated car body and freezes after a collision', () => {
    const s = startCycleTurn(35)
    const onTrack = { ...s, x: cycleTurn.map.trackX, z: 2, heading: Math.PI / 2, cyclistZ: 2, speed: 0 }
    const hit = stepCycleTurn(onTrack, neutral)
    expect(hit.outcome).toBe('collision')
    expect(hit.events.map(e => e.rule)).toContain('contact')
    expect(stepCycleTurn(hit, neutral)).toBe(hit)
    expect(stepCycleTurn({ ...onTrack, cyclistZ: -1 }, neutral).outcome).toBe('driving')
  })
  it.each([1, 2] as const)('replays the cyclist strike from the spawn at tick 221 for version %i', version => {
    const { record, s } = drive(9, true, version)
    expect(s).toMatchObject({ tick: 221, outcome: 'collision' })
    expect(s.events).toContainEqual({ rule: 'contact', tick: 221 })
    const frames = reconstruct(record)
    expect(frames[220].outcome).toBe('driving')
    expect(frames[221]).toEqual(s)
  })
  it('keeps the legacy overlap calculation at the edge of a rotated body', () => {
    const s = { ...startCycleTurn(35), heading: Math.PI / 2, x: cycleTurn.map.trackX + 2.52 + 1e-8,
      speed: 0, z: 1.85, cyclistZ: 1.85 }
    expect(stepCycleTurn(s, neutral, 1).outcome).toBe('driving')
    expect(stepCycleTurn(s, neutral, 2).outcome).toBe('collision')
    expect(stepCycleTurn({ ...s, x: s.x + 0.001 }, neutral, 2).outcome).toBe('driving')
  })
  it('detects a curb between the vehicle corners and preserves the earlier replay boundary', () => {
    let s = startCycleTurn(85)
    const record = newRecording(85, cycleTurn.scenarios.standard.id)
    while (s.tick < 573 && s.outcome === 'driving') {
      const input: Input = { ...neutral, gas:s.tick >= 330, brake:s.tick < 330, steer:s.tick >= 544 ? 1 : 0 }
      record.inputs.push(input)
      s = stepCycleTurn(s, input)
    }
    expect(s).toMatchObject({tick:573, outcome:'off-route'})
    expect(s.events.at(-1)).toEqual({tick:573, rule:'route'})
    const frames = reconstruct(record)
    expect(frames[572].outcome).toBe('driving')
    expect(frames[573]).toEqual(s)
    for (const version of [1,2,3] as const) {
      expect(reconstruct({ ...record, version }).at(-1)).toMatchObject({tick:573, outcome:'driving'})
    }
  })
  it('resumes cycling after the car clears and never requires a priority cyclist to wait for an empty lane', () => {
    const s = startCycleTurn(85)
    const blocked = stepCycleTurn({ ...s, x: 5.2, z: 1.9, heading: Math.PI / 2, speed: 0, cyclistZ: 7 }, neutral)
    expect(blocked.yielding).toBe(true)
    const clear = stepCycleTurn({ ...blocked, x: 11 }, neutral)
    expect(clear.yielding).toBe(false)
    expect(clear.cyclistSpeed).toBeGreaterThan(blocked.cyclistSpeed)
    expect(clear.events.filter(e => e.rule === 'yield')).toHaveLength(1)
  })
  it('taking the wrong exit or cutting over the kerb ends the exercise', () => {
    for (const [x,z,rule] of [[1.8,-7,'laneArrow'],[6,6,'route']] as const) {
      const approach = { ...startCycleTurn(85), x, z }
      const wrong = stepCycleTurn(approach, neutral)
      expect(wrong.outcome).toBe('off-route')
      expect(wrong.events.at(-1)?.rule).toBe(rule)
      expect(stepCycleTurn(approach, neutral,4).events.at(-1)?.rule).toBe('route')
    }
  })
})
