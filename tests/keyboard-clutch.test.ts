import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { keyboardClutch } from '../src/controls/steering'
import { startPractice, stepPractice } from '../src/sim/practice'
import { neutral } from '../src/sim/intersection'

beforeAll(() => prepareCollisions())

function launch(lift: (tick: number) => boolean) {
  let s = startPractice('manual')
  for (let i = 0; i < 10; i++) s = stepPractice(s, { ...neutral, brake: true, clutch: 1 })
  s = stepPractice(s, { ...neutral, brake: true, clutch: 1, selectGear: 'D' })
  let held = 0
  for (let t = 0; t < 600 && s.manual!.running && !s.manual!.launched; t++) {
    held = lift(t) ? held + 1 : 0
    s = stepPractice(s, { ...neutral, gas: true, ...(held && { clutch: keyboardClutch(s.manual!.clutch, held) }) })
  }
  return s.manual!
}

it('slows the first part of a key hold and then lets the clutch up quickly', () => {
  expect(keyboardClutch(1, 1)).toBeCloseTo(1 - 0.6 / 60)
  expect(keyboardClutch(1, 40)).toBeCloseTo(1 - 2.4 / 60)
  expect(keyboardClutch(0.01, 40)).toBe(0)
})

it('stalls when the lift key is held down and launches with short taps', () => {
  const held = launch(() => true)
  expect(held.stalls.length).toBe(1)
  const tapped = launch(t => t % 20 < 10)
  expect(tapped.stalls).toEqual([])
  expect(tapped.launched).toBe(true)
})
