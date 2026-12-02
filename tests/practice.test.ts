import { describe, expect, it } from 'vitest'
import { course, startPractice, stepPractice, type PracticeState } from '../src/sim/practice'
import { newRecording, reconstruct } from '../src/sim/replay'
import { HZ, neutral, type Input } from '../src/sim/vehicle'

describe('suljettu harjoitusrata', () => {
  it('requires a stationary brake-held selection, allows neutral coasting and refuses reverse while moving', () => {
    const parked = startPractice()
    for (const gear of ['D','R','N'] as const) {
      expect(stepPractice(parked, { ...neutral, selectGear: gear }).gear).toBe('P')
    }
    let s = stepPractice(parked, { ...neutral, brake: true, selectGear: 'D' })
    for (let i = 0; i < HZ; i++) s = stepPractice(s, { ...neutral, gas: true })
    expect(s.z).toBeLessThan(parked.z)
    expect(stepPractice(s, { ...neutral, brake: true, selectGear: 'R' }).gear).toBe('D')
    expect(stepPractice(s, { ...neutral, brake: true, selectGear: 'P' }).gear).toBe('D')
    const coast = stepPractice(s, { ...neutral, selectGear: 'N', gas: true })
    expect(coast.gear).toBe('N')
    expect(coast.speed).toBeLessThan(s.speed)
    expect(coast.speed).toBeGreaterThan(0)
  })

  it('smooths the steering and turns in opposite directions in forward and reverse', () => {
    for (const gear of ['D', 'R'] as const) {
      let state = stepPractice(startPractice(), { ...neutral, brake: true, selectGear: gear })
      const input: Input = { ...neutral, gas: true, steer: 1 }
      state = stepPractice(state, input)
      expect(state.steering).toBeGreaterThan(0)
      expect(state.steering).toBeLessThan(0.52)
      for (let i = 0; i < HZ; i++) state = stepPractice(state, input)
      expect(Math.sign(state.heading)).toBe(gear === 'D' ? 1 : -1)
      expect(state.x).toBeGreaterThan(0)
    }
  })

  it('replays a complete forward stop, reverse entry and final park from the actual spawn', () => {
    const recording = newRecording(85, course.id)
    let state = startPractice()
    const frames = [state]
    while (state.outcome === 'driving') {
      let input: Input
      if (state.phase === 'forward') {
        input = state.gear === 'P' ? { ...neutral, brake: true, selectGear: 'D' }
          : { ...neutral, brake: state.z < -4, gas: state.z >= -4 }
      } else if (state.gear === 'D') input = { ...neutral, brake: true, selectGear: 'R' }
      else if (state.reverseEntry && state.speed === 0) input = { ...neutral, brake: true, selectGear: 'P' }
      else input = { ...neutral, gas: state.z < 5, brake: state.z >= 5, check: 'mirror-center' }
      recording.inputs.push(input)
      state = stepPractice(state, input)
      frames.push(state)
    }
    expect(state).toMatchObject({ outcome: 'finished', gear: 'P', reverseEntry: true, contact: null })
    expect(reconstruct(JSON.parse(JSON.stringify(recording)))).toEqual(frames)
    expect(stepPractice(state, neutral)).toBe(state)
  })

  it('requires the whole vehicle in each bay and an actual reverse entry before parking', () => {
    const state: PracticeState = { ...startPractice(), z: course.stopBay.z, x: course.stopBay.width / 2, gear: 'D' }
    expect(stepPractice(state, neutral).phase).toBe('forward')
    expect(stepPractice({ ...state, x: 0, speed: 2 }, neutral).phase).toBe('forward')
    const shortcut: PracticeState = { ...state, x: 0, z: course.reverseBay.z, phase: 'reverse' }
    expect(stepPractice(shortcut, { ...neutral, brake: true, selectGear: 'P' }).outcome).toBe('driving')
  })

  it.each([
    { x: course.width / 2 - 1.5, z: 0, heading: Math.PI / 2, contact: 'edge' },
    { x: course.cones[0][0], z: course.cones[0][1] + 2.3, heading: 0, contact: 'cone' },
  ])('detects vehicle body contact with $contact', ({ x, z, heading, contact }) => {
    const end = stepPractice({ ...startPractice(), x, z, heading }, neutral)
    expect(end).toMatchObject({ contact, outcome: 'collision', eventTick: 1 })
  })
})
