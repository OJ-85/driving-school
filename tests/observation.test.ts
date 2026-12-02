import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { neutral, type Input } from '../src/sim/intersection'
import { newRecording, reconstruct } from '../src/sim/replay'
import { gazeTarget, observationLog, type Check } from '../src/sim/observation'

beforeAll(prepareCollisions)

it('reconstructs every mirror and shoulder check, keeping the start tick of each separate glance', () => {
  const record = newRecording()
  const checks: Check[] = ['mirror-left', 'mirror-center', 'mirror-right', 'shoulder-left', 'shoulder-right']
  for (const check of checks) {
    const input: Input = { ...neutral, check }
    record.inputs.push(input, input, neutral)
  }
  record.inputs.push({ ...neutral, check: checks[0] })
  const frames = reconstruct(JSON.parse(JSON.stringify(record)))
  expect(observationLog(frames)).toEqual([...checks, checks[0]].map((gaze, i) => ({ tick: 1 + 3 * i, gaze })))
  expect(frames[3].gaze).toBe('forward')
})

it('reads side views in recordings from before explicit mirror checks', () => {
  const record = newRecording()
  record.inputs = [{ ...neutral, look: -1 }, { ...neutral, look: 1 }, neutral]
  expect(observationLog(reconstruct(record))).toEqual([{ tick: 1, gaze: 'left' }, { tick: 2, gaze: 'right' }])
  expect(gazeTarget({ look: 1, check: 'mirror-left' })).toBe('mirror-left')
})
