import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { advanceSession, newRecording, reconstruct, retryBeforeEvent, startRecording } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'
import { nextPitch, pitchTrack } from '../src/view/body-pitch'

beforeAll(prepareCollisions)

it('eases acceleration and braking, limits sudden impacts and settles at steady speed',()=>{
  const pitch=pitchTrack([0,5,0,0].map(speed=>({speed})))
  expect(pitch[0]).toBe(0)
  expect(pitch[1]).toBeCloseTo(0.002,7)
  expect(pitch[2]).toBeCloseTo(-0.0012,7)
  expect(pitch[3]).toBeCloseTo(-0.00108,7)
})

it('matches live suspension during a seek and the first tick of a retry',()=>{
  const record=newRecording(85,'koivula-yield')
  let state=startRecording(record)
  const live=[0]
  for(let i=0;i<420;i++) {
    const input={...neutral,brake:i%90<50,gas:i%90>=50}
    const before=state.speed
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
    live.push(nextPitch(live[i],before,state.speed))
  }
  expect(state.outcome).toBe('driving')
  const track=pitchTrack(reconstruct(record))
  for(const tick of [210,34,299,0,60,55,419,34]) expect(track[tick]).toBe(live[tick])
  let resumed=0
  const retry=retryBeforeEvent(record,400,(frame,previousSpeed)=>{
    resumed=nextPitch(resumed,previousSpeed,frame.speed)
  })
  const at=retry.state.tick
  expect(resumed).not.toBe(0)
  expect(resumed).toBe(live[at])
  const next=advanceSession(retry.state,record.inputs[at],record.version)
  expect(nextPitch(resumed,retry.state.speed,next.speed)).toBe(track[at+1])
})
