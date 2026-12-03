import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'
import { defaultKeys, readBindings } from '../src/controls/bindings'

beforeAll(prepareCollisions)

it('reconstructs horn holds and single-tick taps from archived inputs', async () => {
  const record = newRecording(85,'course-inspection')
  record.inputs = [neutral, {...neutral,horn:true}, {...neutral,horn:true}, neutral, {...neutral,horn:true}, neutral]
  const frames = reconstruct(record)
  expect(frames.map(frame => frame.horn)).toEqual([undefined, undefined, true, true, false, true, false])
  const archive = packReplay(record)
  for (const tick of [6,3,5,0]) expect((await playRecording(archive,tick)).state).toEqual(frames[tick])
  await expect(playRecording({...record,inputs:[{...neutral,horn:1}]})).rejects.toThrow()
})

it('preserves an existing T binding when adding the horn', () => {
  const {horn,...older} = defaultKeys
  const bindings = readBindings(JSON.stringify({version:1,keys:{...older,gas:horn}}))
  expect(bindings.gas).toBe('KeyT')
  expect(new Set(Object.values(bindings)).size).toBe(Object.keys(defaultKeys).length)
})
