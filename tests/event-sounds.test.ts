import { expect, it } from 'vitest'
import { startPractice } from '../src/sim/practice'
import { eventSounds } from '../src/view/event-sounds'
import { drivingSoundLevels } from '../src/view/driving-sounds'
import { start } from '../src/sim/intersection'

it('plays one-shots only for changes between consecutive frames', () => {
  const car = startPractice('brakingDry')
  const next = { ...car, tick: car.tick + 1 }
  expect(eventSounds(car, next)).toEqual([])
  expect(eventSounds(undefined, next)).toEqual([])
  expect(eventSounds(car, { ...next, outcome: 'collision' })).toEqual(['collision'])
  expect(eventSounds(car, { ...next, parkingBrake: true })).toContain('parking-brake-on')
  expect(eventSounds({ ...car, parkingBrake: true }, next)).toContain('parking-brake-off')
  expect(eventSounds(car, { ...next, gear: car.gear === 'D' ? 'N' : 'D' })).toEqual(['gear'])
  // A jump in the drive (restart or seek) plays nothing.
  expect(eventSounds(car, { ...car, tick: car.tick + 100, outcome: 'collision' })).toEqual([])
})

it('sweeps once per wiper cycle and adds rain patter only in rain', () => {
  const dry = start()
  const wet = { ...dry, rain: { wipers: true, cycleStart: null, previousCycle: null } }
  const swept = { ...wet, tick: dry.tick + 1, rain: { wipers: true, cycleStart: dry.tick + 1, previousCycle: null } }
  expect(eventSounds(wet, swept)).toEqual(['wiper'])
  expect(eventSounds(swept, { ...swept, tick: swept.tick + 1 })).toEqual([])
  expect(drivingSoundLevels(dry).rainGain).toBe(0)
  expect(drivingSoundLevels(wet).rainGain).toBeGreaterThan(0)
})
