import { expect, it } from 'vitest'
import { createGamepad, type DrivingGamepad } from '../src/controls/gamepad'
import { captureTravel, neutralControls, validProfile, wheelInput, type Devices, type WheelProfile } from '../src/controls/wheel'

function rig(wheel: number, pedal: number, index = 0): DrivingGamepad {
  return { id: 'Ratti', mapping: 'standard', index, connected: true, axes: [wheel, pedal], buttons: [] }
}

it('calibrates a reversed, asymmetric wheel and opposite pedals sharing one axis', () => {
  const neutral = neutralControls([rig(0.1, -0.1)])
  const sample = (wheel: number, pedal: number) => captureTravel(neutral, [rig(wheel, pedal)], () => true)!
  const profile: WheelProfile = {version: 1, left: sample(0.8, -0.1), right: -0.95,
    gas: sample(0.1, -1), brake: sample(0.1, 0.9)}
  expect(validProfile(profile)).toBe(true)
  expect(wheelInput(profile, [rig(0.11, -0.11)])).toMatchObject({steer: 0, gas: 0, brake: 0})
  expect(wheelInput(profile, [rig(1, -1)])).toMatchObject({steer: -1, gas: 1, brake: 0})
  expect(wheelInput(profile, [rig(-1, 1)])).toMatchObject({steer: 1, gas: 0, brake: 1})
  expect(wheelInput(profile, [rig(-0.4355, 0.41, 3)])!.steer).toBeCloseTo(0.5)
  expect(wheelInput(profile, [rig(-0.4355, 0.41, 3)])!.brake).toBeCloseTo(0.5)
  expect(sample(0.11, -0.1)).toBeUndefined()
  expect(validProfile({...profile, right: 0.9})).toBe(false)
  expect(validProfile({...profile, brake: profile.gas})).toBe(false)
  expect(validProfile({...profile, gas: {...profile.gas, rest: NaN}})).toBe(false)
  expect(wheelInput(profile, [rig(0.1, -0.1), rig(0.4, 1, 1)])).toBeUndefined()
})

it('pauses and releases controls when a separate pedal unit disappears', () => {
  const wheel = rig(-1, 0)
  const pedals: DrivingGamepad = {id: 'Polkimet', index: 1, mapping: '', connected: true, axes: [1],
    buttons: [{value: 0.51, pressed: true, touched: true}]}
  const profile: WheelProfile = {version: 1, left: {device: wheel.id, kind: 'axis', channel: 0, rest: 0, end: -1}, right: 1,
    gas: {device: pedals.id, kind: 'axis', channel: 0, rest: 1, end: -1},
    brake: {device: pedals.id, kind: 'button', channel: 0, rest: 0, end: 1}}
  let devices: Devices = [wheel, pedals]
  const read = createGamepad(() => devices, () => {}, pads => ({profile, input: wheelInput(profile, pads)}))
  expect(read().brake).toBeCloseTo(0.5)
  devices = [wheel]
  expect(read()).toMatchObject({steer: 0, gas: 0, brake: 0, disconnected: true, actions: []})
  expect(read().disconnected).toBe(false)
  devices = [wheel, {...pedals, index: 3}]
  expect(read()).toMatchObject({steer: -1, gas: 0, disconnected: false})
})

it('reads an optional clutch pedal as pressed travel', () => {
  const wheel: DrivingGamepad = { id: 'Ratti', mapping: '', index: 0, connected: true, axes: [0], buttons: [] }
  const pedals: DrivingGamepad = { id: 'Polkimet', mapping: '', index: 1, connected: true, axes: [1, 1, 1], buttons: [] }
  const pedal = (channel: number) => ({device: pedals.id, kind: 'axis' as const, channel, rest: 1, end: -1})
  const base: WheelProfile = {version: 1, left: {device: wheel.id, kind: 'axis', channel: 0, rest: 0, end: -1}, right: 1,
    gas: pedal(0), brake: pedal(1)}
  const profile = {...base, clutch: pedal(2)}
  expect(validProfile(profile)).toBe(true)
  expect(validProfile({...base, clutch: pedal(1)})).toBe(false)
  expect(wheelInput(base, [wheel, pedals])!.clutch).toBeUndefined()
  expect(wheelInput(profile, [wheel, pedals])!.clutch).toBe(0)
  expect(wheelInput(profile, [wheel, {...pedals, axes: [1, 1, -1]}])!.clutch).toBe(1)
  const read = createGamepad(() => [wheel, {...pedals, axes: [1, 1, 0]}], () => {}, pads => ({profile, input: wheelInput(profile, pads)}))
  expect(read().clutch).toBeCloseTo(0.5, 1)
})
