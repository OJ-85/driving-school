import { expect, it } from 'vitest'
import { gazeTarget, isCheck } from '../src/sim/observation'
import { newRecording, reconstruct } from '../src/sim/replay'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'
import { neutral } from '../src/sim/vehicle'

it('separates forward, side, shoulder and vertical mouse observations', () => {
  const gaze = (yaw: number, pitch = 0) => gazeTarget({...neutral, head:{yaw,pitch}})
  expect([gaze(15), gaze(-65), gaze(80), gaze(-140), gaze(135)]).toEqual(['forward','left','right','shoulder-left','shoulder-right'])
  expect([gaze(120, 35), gaze(-120,-40)]).toEqual(['up','down'])
  expect(isCheck('up')).toBe(false)
})

it('grades and replays the same side checks after a packed recording round trip', async () => {
  const record = newRecording()
  record.inputs.push(...[-61.25, 77.5].map(yaw => ({...neutral, head:{yaw, pitch:5}})), neutral)
  const saved = packReplay(record)
  const played = await playRecording(saved)
  expect(played.state).toMatchObject({gaze:'forward', sawLeft:true, sawRight:true})
  expect(played.state).toEqual(reconstruct(record).at(-1))
  expect(saved.runs[0].input.head?.yaw).toBe(-61.25)
  for (const head of [{yaw:150.1,pitch:0}, {yaw:0,pitch:NaN}, {yaw:0,pitch:'5'}, null]) {
    await expect(playRecording({...record, inputs:[{...neutral,head}]})).rejects.toThrow(/ajosyötteen/)
  }
})
