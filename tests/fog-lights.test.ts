import { beforeAll, expect, it } from 'vitest'
import { roadScenarios } from '../src/content/road-scenarios'
import { prepareCollisions } from '../src/sim/collisions'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { advanceSession, newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it('keeps front and rear switches independent through each scenario’s normal update', () => {
  for (const scenarios of Object.values(roadScenarios)) {
    for (const id of scenarios.keys()) {
      const record = newRecording(85,id)
      const initial = startRecording(record)
      const both = advanceSession(initial,{...neutral,frontFog:true,rearFog:true},record.version)
      const rear = advanceSession(both,{...neutral,frontFog:false},record.version)
      const held = advanceSession(rear,neutral,record.version)
      expect(both,id).toMatchObject({frontFog:true,rearFog:true})
      expect(held,id).toMatchObject({frontFog:false,rearFog:true})
      expect(initial,id).not.toHaveProperty('frontFog')
    }
  }
})

it('recovers both switches at their recorded ticks and defaults to off for older inputs', async () => {
  const record = newRecording(85,'koivula-pedestrian-fog')
  record.inputs = [neutral,{...neutral,rearFog:true},{...neutral,frontFog:true},{...neutral,rearFog:false}]
  const frames = reconstruct(record)
  expect(frames[1]).not.toHaveProperty('rearFog')
  expect(frames[2].rearFog).toBe(true)
  expect(frames[2].frontFog).toBeUndefined()
  expect(frames[3]).toMatchObject({frontFog:true,rearFog:true})
  expect(frames[4]).toMatchObject({frontFog:true,rearFog:false})
  const saved = packReplay(record)
  for (const tick of [4,2,0]) expect((await playRecording(saved,tick)).state).toEqual(frames[tick])
  await expect(playRecording({...record,inputs:[{...neutral,rearFog:'on'}]})).rejects.toThrow()
})
