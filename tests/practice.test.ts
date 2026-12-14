import { beforeAll, describe, expect, it } from 'vitest'
import { courseContact, prepareCourseCollisions } from '../src/sim/course-collisions'
import { packReplay, unpackReplay } from '../src/learning/history'
import { course, drills, startPractice, stepPractice, type PracticeState } from '../src/sim/practice'
import { newRecording, reconstruct } from '../src/sim/replay'
import { HZ, neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCourseCollisions)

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
    const recording = newRecording(85, drills.combined.id)
    let state = startPractice()
    const frames = [state]
    while (state.outcome === 'driving') {
      let input: Input
      if (state.phase === 'forward') {
        input = state.gear === 'P' ? { ...neutral, brake: true, selectGear: 'D' }
          : { ...neutral, brake: state.z < -4, gas: state.z >= -4 }
      } else if (!state.sawMirror) input = { ...neutral, brake: true, check: 'mirror-center' }
      else if (!state.sawShoulder) input = { ...neutral, brake: true, check: 'shoulder-right' }
      else if (state.gear === 'D') input = { ...neutral, brake: true, selectGear: 'R' }
      else if (state.reverseEntry && state.speed === 0) input = { ...neutral, brake: true, selectGear: 'P' }
      else input = { ...neutral, gas: state.z < 5, brake: state.z >= 5, check: 'mirror-center' }
      recording.inputs.push(input)
      state = stepPractice(state, input)
      frames.push(state)
    }
    expect(state).toMatchObject({ outcome: 'finished', gear: 'P', reverseEntry: true, contact: null, uncheckedReverseTick: null })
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

  it('distinguishes all four walls, cone layouts and clearance beside a rotated body', () => {
    for (const [x, z] of [[15, 0], [-15, 0], [0, 24], [0, -24]]) {
      expect(courseContact({ x, z, heading: 0.3 }, false)).toBe('edge')
    }
    const pose = { x: -0.65, z: 7, heading: 0 }
    expect(courseContact(pose, true)).toBe('cone')
    expect(courseContact(pose, false)).toBeNull()
    const heading = Math.PI / 4
    const [x, z] = course.cones[0]
    const nearCone = (side: number) => ({ x: x + side * Math.cos(heading), z: z + side * Math.sin(heading), heading })
    expect(courseContact(nearCone(1.13), false)).toBe('cone')
    expect(courseContact(nearCone(1.15), false)).toBeNull()
  })
  it('keeps the original edge rule for version 1 and reproduces collisions from saved inputs in both versions', () => {
    const tangent = { ...startPractice(), x: course.width / 2 - 0.9, z: 0 }
    expect(stepPractice(tangent, neutral, 1).contact).toBeNull()
    expect(stepPractice(tangent, neutral, 2).contact).toBe('edge')
    for (const version of [1, 2] as const) {
      for (const drill of ['combined', 'steering'] as const) {
        const recording = newRecording(42, drill === 'combined' ? drills.combined.id : 'course-steering')
        expect(recording.version).toBe(drill === 'combined' ? 65 : 2)
        recording.version = version
        let live = startPractice(drill)
        while (live.outcome === 'driving') {
          const input: Input = live.tick === 0 ? { ...neutral, brake: true, selectGear: 'D' } : { ...neutral, gas: true }
          recording.inputs.push(input)
          live = stepPractice(live, input, version)
        }
        expect(live.contact).toBe(drill === 'combined' ? 'edge' : 'cone')
        if (version === 1) expect(live.tick).toBe(drill === 'combined' ? 403 : 178)
        expect(reconstruct(unpackReplay(packReplay(recording))).at(-1)).toEqual(live)
      }
    }
  })

  it.each([
    { x: course.width / 2 - 1.5, z: 0, heading: Math.PI / 2, contact: 'edge' },
    { x: course.cones[0][0], z: course.cones[0][1] + 2.3, heading: 0, contact: 'cone' },
  ])('detects vehicle body contact with $contact', ({ x, z, heading, contact }) => {
    const end = stepPractice({ ...startPractice(), x, z, heading }, neutral)
    expect(end).toMatchObject({ contact, outcome: 'collision', eventTick: 1 })
  })
})
