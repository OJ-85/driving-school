import { describe, expect, it } from 'vitest'
import { availableKeys, fallbackAction, keyName, readBindings } from '../src/controls/bindings'
import { easeTurn, readComfort, stickValue } from '../src/controls/comfort'
import { slipBetween } from '../src/view/tyre-slip'

describe('key fallbacks', () => {
  it('lets Esc pause and W/S drive while those keys are unbound', () => {
    const none = () => undefined
    expect(fallbackAction('Escape', none)).toBe('pause')
    expect(fallbackAction('KeyW', none)).toBe('gas')
    expect(fallbackAction('KeyS', none)).toBe('brake')
    expect(fallbackAction('KeyP', none)).toBeUndefined()
    expect(fallbackAction('KeyW', () => 'horn')).toBeUndefined()
  })
  it('offers modifier and punctuation keys and keeps them after saving', () => {
    for (const code of ['ShiftLeft', 'ControlRight', 'Comma', 'Slash']) expect(availableKeys).toContain(code)
    expect(keyName('ShiftLeft')).toBe('Vasen Shift')
    expect(keyName('ShiftLeft', 'en')).toBe('Left Shift')
    expect(keyName('Comma')).toBe(',')
    const saved = readBindings(JSON.stringify({ version: 1, keys: { gas: 'ShiftLeft', brake: 'ControlLeft' } }))
    expect(saved.gas).toBe('ShiftLeft')
    expect(saved.brake).toBe('ControlLeft')
  })
})

describe('comfort settings', () => {
  it('clamps saved values and falls back on damaged data', () => {
    expect(readComfort(JSON.stringify({ version: 1, fov: 200, deadZone: 0, reducedMotion: true })))
      .toEqual({ fov: 90, deadZone: 0.04, reducedMotion: true, captions: true, latchPedals: false, gameSpeed: 1 })
    expect(readComfort('{').fov).toBe(69)
    expect(readComfort(JSON.stringify({ version: 1, gameSpeed: 0.5, latchPedals: true }))).toMatchObject({ gameSpeed: 0.5, latchPedals: true })
    expect(readComfort(JSON.stringify({ version: 1, gameSpeed: 0.1 })).gameSpeed).toBe(1)
  })
  it('eases a head turn over roughly 120 ms unless motion is reduced', () => {
    let turn: number | undefined = 0
    for (let i = 0; i < 7; i++) turn = easeTurn(turn, 0.77, 1000 / 60, false)
    expect(turn).toBeGreaterThan(0.7)
    expect(easeTurn(0, 0.77, 1000 / 60, false)).toBeLessThan(0.3)
    expect(easeTurn(0, 0.77, 1000 / 60, true)).toBe(0.77)
  })
  it('applies the stick dead zone', () => {
    expect(stickValue(0.1, 0.12)).toBe(0)
    expect(stickValue(0.1, 0.05)).toBeGreaterThan(0)
    expect(stickValue(-1, 0.2)).toBe(-1)
  })
})

describe('tyre slip', () => {
  const pose = (tick: number, heading: number) => ({ tick, heading, speed: 12, steering: 0.2 })
  const yaw = 12 * Math.tan(0.2) / 2.65 / 60
  it('is zero when the car turns as far as the wheels ask', () => {
    expect(slipBetween(pose(0, 0), pose(1, yaw))).toBe(0)
  })
  it('rises when the car turns much less than asked', () => {
    expect(slipBetween(pose(0, 0), pose(1, yaw * 0.4))).toBeGreaterThan(0.9)
  })
  it('ignores jumps and slow speeds', () => {
    expect(slipBetween(pose(0, 0), pose(20, 0))).toBe(0)
    expect(slipBetween({ ...pose(0, 0), speed: 2 }, { ...pose(1, 0), speed: 2 })).toBe(0)
  })
})
