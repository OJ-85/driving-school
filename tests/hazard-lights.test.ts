import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { newRecording, reconstruct } from '../src/sim/replay'
import { indicatorBeat, neutral } from '../src/sim/vehicle'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'

beforeAll(prepareCollisions)

it('flashes immediately, holds through steering and retains its phase on backward replay seeks', async () => {
  const record = newRecording(85,'course-steering')
  record.inputs = Array.from({length:94},()=>({...neutral}))
  record.inputs[26] = {...neutral,signal:'left'}
  record.inputs[27] = {...neutral,hazardLights:true}
  record.inputs[28] = {...neutral,signal:'right',steer:1}
  record.inputs[32] = {...neutral,hazardLights:true} // Repeated on requests do not restart the cycle.
  record.inputs[84] = {...neutral,hazardLights:false}
  record.inputs[85] = {...neutral,signal:'right'}
  const frames = reconstruct(record)
  expect(frames[27]).toMatchObject({signal:'left'})
  expect(frames[27]).not.toHaveProperty('hazardsSince')
  for (const tick of [28,47,48,67,68,84]) {
    expect(frames[tick]).toMatchObject({signal:'off',hazardsSince:28})
    expect(indicatorBeat(frames[tick])).toBe(Math.floor((tick-28)/20))
  }
  expect(indicatorBeat(frames[85])).toBe(-1)
  expect(frames[86]).toMatchObject({signal:'right',hazardsSince:null})
  const saved = packReplay(record)
  for (const tick of [86,48,28,0]) expect((await playRecording(saved,tick)).state).toEqual(frames[tick])
  await expect(playRecording({...record,inputs:[{...neutral,hazardLights:1}]})).rejects.toThrow()
})
