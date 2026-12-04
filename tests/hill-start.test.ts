import { beforeAll, expect, it } from 'vitest'
import { assess } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording } from '../src/sim/headless'
import { course, drills, startPractice } from '../src/sim/practice'
import { advanceSession, newRecording } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it.each([false, true])('secures the car in the uphill bay and replays the launch (rollback: %s)', async roll => {
  const recording = newRecording(42, drills.hillStart.id)
  let state = startPractice('hillStart')
  const step = (partial: Partial<Input>, count = 1) => {
    for (let i = 0; i < count; i++) {
      const input = {...neutral, ...partial}
      const next = advanceSession(state, input, recording.version)
      if (next.world !== 'course' || state.outcome !== 'driving') throw Error('Unexpected end of hill exercise')
      state = next
      recording.inputs.push(input)
    }
    return state
  }
  expect(step({}, 90)).toMatchObject({ parkingBrake:true, speed:0, z:17 })
  if (roll) {
    step({ parkingBrake:false })
    expect(step({}, 155).speed).toBeLessThan(0)
    expect(state.manual?.hill?.rollbackTick).toBeGreaterThan(90)
    expect(step({ brake:true }, 90).speed).toBe(0)
    step({ parkingBrake:true })
  }
  step({ clutch:1, selectGear:'D' })
  step({ clutch:0.25, gas:true }, 90)
  expect(state.speed).toBe(0)
  step({ parkingBrake:false, gas:true })
  expect(step({ gas:true }, 90).speed).toBeGreaterThan(0.7)
  step({ clutch:'lift', gas:true }, 30)
  expect(state.manual?.launched).toBe(true)
  while (state.z > course.stopBay.z + 1.8) step({gas:true})
  step({clutch:1, brake:true}, 100)
  expect(step({selectGear:'N', brake:true})).toMatchObject({outcome:'driving', speed:0})
  expect(step({parkingBrake:true})).toMatchObject({outcome:'finished', gear:'N', parkingBrake:true})
  const hill = state.manual!.hill!
  expect(assess(state).events.map(event => event.tick)).toEqual(roll ? [hill.rollbackTick] : [])
  expect(hill.maxRollback).toBeGreaterThanOrEqual(roll ? 0.30 : 0)
  if (!roll) expect(hill.maxRollback).toBe(0)
  const saved = packReplay(recording)
  expect((await playRecording(saved)).state).toEqual(state)
  if (hill.rollbackTick !== null) expect((await playRecording(saved, hill.rollbackTick)).state).toMatchObject({
    speed:expect.any(Number), manual:{ hill:{rollbackTick:hill.rollbackTick} }, eventTick:hill.rollbackTick,
  })
})
