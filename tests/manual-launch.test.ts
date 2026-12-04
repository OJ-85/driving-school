import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { startPractice, stepPractice, drills } from '../src/sim/practice'
import { newRecording } from '../src/sim/replay'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'
import { drivingSoundLevels } from '../src/view/driving-sounds'
import { assess } from '../src/learning/assessment'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function exercise() {
  let state = startPractice('manual')
  const record = newRecording(42, drills.manual.id)
  function step(input: Partial<Input>, count = 1) {
    for (let i = 0; i < count; i++) {
      const value = { ...neutral, ...input }
      state = stepPractice(state, value)
      record.inputs.push(value)
    }
    return state
  }
  return { step, record }
}

it.each([false, true])('completes a manual launch and reconstructs the saved drive (stall first: %s)', async stall => {
  const { step, record } = exercise()
  expect(step({ selectGear: 'D', brake: true }).gear).toBe('N')
  step({ clutch: 1, selectGear: 'D' })
  expect(step({ gas: true }, 30).speed).toBe(0)
  if (stall) {
    expect(step({ clutch: 0 }).manual).toMatchObject({ running: false, stalls: [33] })
    const stopped = step({ restart: true, gas: true }, 10)
    expect(stopped.speed).toBe(0)
    expect(drivingSoundLevels(stopped).engineGain).toBe(0)
    expect(step({ clutch: 1, restart: true }).manual?.running).toBe(false)
    step({ selectGear: 'N' })
    expect(step({ restart: true }).manual?.running).toBe(true)
    step({ selectGear: 'D' })
  }
  const moving = step({ clutch: 0.45, gas: true }, 110)
  expect(moving.speed).toBeGreaterThan(0.7)
  expect(step({ clutch: 'lift', gas: true }, 50).manual?.launched).toBe(true)
  let state = step({ gas: true })
  while (state.z > -8 && state.outcome === 'driving') state = step({ gas: true })
  state = step({ clutch: 1, brake: true }, 90)
  expect(state).toMatchObject({ speed: 0, outcome: 'driving', manual: { running: true } })
  state = step({ selectGear: 'N' })
  expect(state.outcome).toBe('finished')
  expect(assess(state).events.map(event => event.tick)).toEqual(stall ? [33] : [])
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('stalls when braking to a stop in first with the clutch engaged', () => {
  const { step } = exercise()
  step({ clutch: 1, selectGear: 'D' })
  step({ clutch: 0.45, gas: true }, 120)
  step({ clutch: 0, gas: true }, 60)
  expect(step({ brake: true }, 100)).toMatchObject({ speed: 0, manual: { running: false } })
})
