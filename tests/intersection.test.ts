import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { HZ, neutral, start, step } from '../src/sim/intersection'
import { junctionFile } from '../src/content/road-scenarios'
import type { Input, State } from '../src/sim/intersection'

beforeAll(prepareCollisions)

function run(drive: (state: State) => Input) {
  let state = start()
  while (state.outcome === 'driving') state = step(state, drive(state))
  return state
}
const accelerate = () => ({ ...neutral, gas: true })
const yieldThenDrive = (s: State) => ({
  ...neutral, gas: s.traffic[0].x < -4, brake: s.traffic[0].x >= -4,
})

describe('Koivukadun risteys', () => {
  it('records the first right-of-way conflict and leaves a terminal drive closed', () => {
    const result = run(accelerate)
    expect(result.eventTick).toBeGreaterThan(0)
    expect(result.outcome).not.toBe('timeout')
    expect(step(result, neutral)).toBe(result)
  })
  it('allows the player to yield and finish without a rule event', () => {
    expect(run(yieldThenDrive)).toMatchObject({ outcome: 'finished', eventTick: null })
  })
  it('does not penalize a car already clearing the crossing before cross traffic arrives', () => {
    let state: State = { ...start(), z: -4.5, speed: 9 }
    state.traffic[0].x = 9
    while (state.outcome === 'driving') state = step(state, neutral)
    expect(state).toMatchObject({ outcome: 'finished', eventTick: null })
  })
  it('reproduces a drive with the same seed and varies traffic by seed', () => {
    expect(run(yieldThenDrive)).toEqual(run(yieldThenDrive))
    expect(start(2000).traffic[0].x).not.toBe(start(0).traffic[0].x)
  })
  it('ends a stopped drive at the time limit without inventing a violation', () => {
    expect(run(() => ({ ...neutral, brake: true }))).toMatchObject({
      tick: HZ * junctionFile.triggers.timeLimitSeconds, outcome: 'timeout', speed: 0, eventTick: null,
    })
  })
})
