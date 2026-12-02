import { describe, expect, it } from 'vitest'
import { cycleTurn, startCycleTurn, stepCycleTurn, type CycleTurnState } from '../src/sim/cycle-turn'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { cycleTurnCue } from '../src/view/exercises'

function steering(s: CycleTurnState) {
  const cue = cycleTurnCue(s)
  return cue.startsWith('Ohjaa oikealle') ? 1 : cue.startsWith('Ohjaa vasemmalle') ? -1 : 0
}

function drive(yieldFirst: boolean, prepare: boolean) {
  let s = startCycleTurn(85)
  const record = newRecording(85, cycleTurn.id)
  while (s.outcome === 'driving') {
    const wait = yieldFirst && s.tick < 330
    const input: Input = { ...neutral, gas: !wait, brake: wait, steer: steering(s) }
    if (prepare && s.tick === 2) input.signal = 'right'
    if (prepare && s.tick === 5) input.check = 'mirror-right'
    if (prepare && s.tick === 10) input.check = 'shoulder-right'
    record.inputs.push(input)
    s = stepCycleTurn(s, input)
  }
  return { s, record }
}

describe('right turn across the cycle track', () => {
  it('can wait for the cyclist, signal, check and manually turn into the eastbound lane', () => {
    const { s, record } = drive(true, true)
    expect(s, JSON.stringify(s)).toMatchObject({ outcome: 'finished', events: [], signal: 'off' })
    expect(s.x).toBeGreaterThanOrEqual(cycleTurn.finishX)
    expect(s.z).toBeGreaterThan(0.9)
    expect(s.z).toBeLessThan(3.2)
    expect(reconstruct(record).at(-1)).toEqual(s)
  })
  it('a rushed turn affects the cyclist and replays the conflict at its original tick', () => {
    const { s, record } = drive(false, true)
    const conflict = s.events.find(e => e.rule === 'yield' || e.rule === 'contact')
    expect(conflict, JSON.stringify(s)).toBeDefined()
    const frame = reconstruct(record)[conflict!.tick] as CycleTurnState
    expect(frame.events.at(-1)?.tick).toBe(conflict!.tick)
    expect(frame.yielding || frame.outcome === 'collision').toBe(true)
  })
  it('scores missing checks and indicator independently of yielding', () => {
    const { s } = drive(true, false)
    expect(s.events.map(e => e.rule).sort()).toEqual(['mirror','shoulder','signal'])
  })
  it('checks bicycle contact against the rotated car body and freezes after a collision', () => {
    const s = startCycleTurn(35)
    const onTrack = { ...s, x: cycleTurn.trackX, z: 2, heading: Math.PI / 2, cyclistZ: 2, speed: 0 }
    const hit = stepCycleTurn(onTrack, neutral)
    expect(hit.outcome).toBe('collision')
    expect(hit.events.map(e => e.rule)).toContain('contact')
    expect(stepCycleTurn(hit, neutral)).toBe(hit)
    expect(stepCycleTurn({ ...onTrack, cyclistZ: -1 }, neutral).outcome).toBe('driving')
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
    for (const [x,z] of [[1.8,-7],[6,6]]) {
      const wrong = stepCycleTurn({ ...startCycleTurn(85), x, z }, neutral)
      expect(wrong.outcome).toBe('off-route')
      expect(wrong.events.at(-1)?.rule).toBe('route')
    }
  })
})
