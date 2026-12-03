import { expect, it } from 'vitest'
import { createGamepad, type DrivingGamepad } from '../src/controls/gamepad'
import { playRecording, driveScenario } from '../src/sim/headless'
import { moveVehicle, neutral } from '../src/sim/vehicle'

function device(index: number, mapping: GamepadMappingType = 'standard'): DrivingGamepad {
  return { index, mapping, id: 'Ohjain ' + index, connected: true, axes: [0.1, 0, -0.8, 0],
    buttons: Array.from({length: 17}, () => ({ pressed: false, value: 0, touched: false })) }
}

it('uses standard mapping, filters stick drift and fires each switch once per press', () => {
  const pad = device(1)
  let pads: (DrivingGamepad | null)[] = [device(0, ''), pad]
  const messages: string[] = []
  const read = createGamepad(() => pads, text => messages.push(text))
  expect(read()).toMatchObject({ steer: 0, look: -1, actions: [], disconnected: false })
  Object.assign(pad.axes, { 0: -0.56 })
  for (const n of [0, 4, 8, 9, 10, 11]) Object.assign(pad.buttons[n], { pressed: true, value: 1 })
  Object.assign(pad.buttons[7], { value: 0.45 })
  const held = read()
  expect(held.steer).toBeCloseTo(-0.5)
  expect(held).toMatchObject({ gas: 0.45, check: 'shoulder-left', actions: ['drive','signalLeft','hazardLights','pause','headlights'] })
  expect(read().actions).toEqual([])
  expect(messages).toHaveLength(1)
  pads = [device(0, ''), null]
  expect(read()).toMatchObject({ steer: 0, gas: 0, look: 0, disconnected: true, actions: [] })
  expect(read().disconnected).toBe(false)
  pads = [null, pad]
  expect(read().actions).toEqual([])
})

it('preserves partial steering and pedals through packing and headless replay', async () => {
  const { report, replay } = await driveScenario('course-start-stop', 85, 100, s =>
    s.tick === 0 ? { brake: 0.4, selectGear: 'D' } : { gas: 0.55, steer: -0.3 }, true)
  expect(report.state).toMatchObject({gear: 'D'})
  expect(report.state.speed).toBeGreaterThan(0)
  expect(replay!.runs[1].input).toMatchObject({gas: 0.55, steer: -0.3})
  expect((await playRecording(replay)).state).toEqual(report.state)
  const car = { speed: 5, gear: 'D' as const, steering: 0, pedal: 0, brake: 0, x: 0, z: 0, heading: 0 }
  const motion = moveVehicle(car, {...neutral, brake: 0.25, gas: 1, steer: -0.5})
  expect(motion.pedal).toBe(0)
  expect(motion.brake).toBeCloseTo(0.25 * 0.18)
  expect(motion.steering).toBeCloseTo(-0.5 * 0.52 * 0.065)
  for (const invalid of [{gas: 1.01}, {brake: -0.01}, {steer: -2}, {gas: NaN}]) {
    const input = {...neutral, ...invalid}
    await expect(playRecording({...replay, runs: [{input, ticks: 1}]})).rejects.toThrow(/ajosyötteen/)
  }
})
