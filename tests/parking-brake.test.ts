import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { advanceSession, newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { neutral, type Gear } from '../src/sim/vehicle'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'
import { startPractice } from '../src/sim/practice'
import { startRoad } from '../src/sim/exam-route'
import { parkingBrakeApplied } from '../src/sim/vehicle-exit'

beforeAll(prepareCollisions)

it.each([['D',1],['R',-1]] as const)('holds in %s without pressing the service pedal, then releases', (gear: Gear, sign) => {
  const record = newRecording(85,'course-steering')
  let state = advanceSession(startRecording(record),{...neutral,parkingBrake:true,selectGear:gear}, 12)
  expect(state).toMatchObject({gear:'P',speed:0,brake:0})
  state = advanceSession(state,{...neutral,selectGear:gear,brake:true}, 12)
  const z = state.z
  for (let i=0;i<80;i++) state=advanceSession(state,{...neutral,gas:true}, 12)
  expect(state).toMatchObject({gear,z,parkingBrake:true})
  for (let i=0;i<20;i++) state=advanceSession(state,{...neutral,gas:true,parkingBrake:false}, 12)
  expect(sign * state.speed).toBeGreaterThan(0)
  expect(sign * (z-state.z)).toBeGreaterThan(0)
})

it('slows a moving car according to surface grip and preserves switch times in archived drives', async () => {
  const speeds = []
  for (const surface of ['dry','ice']) {
    const record = newRecording(85,'course-braking-'+surface)
    record.inputs = Array.from({length:61},(_,i)=>i === 0 || i === 60 ? {...neutral,parkingBrake:i===0} : neutral)
    const frames = reconstruct(record)
    speeds.push(frames[60].speed)
    expect(frames[60].speed).toBeLessThan(frames[0].speed)
    expect(frames[60]).toMatchObject({parkingBrake:true,brake:0,braking:{startTick:null}})
    expect(frames[61].parkingBrake).toBe(false)
    for (const tick of [61,1,0]) expect((await playRecording(packReplay(record),tick)).state).toEqual(frames[tick])
  }
  expect(speeds[0]).toBeLessThan(speeds[1])
})

it('holds a lane-following car against the accelerator', () => {
  let state = advanceSession(startRoad(),{...neutral,parkingBrake:true}, 12)
  const z = state.z
  for (let i=0;i<90;i++) state=advanceSession(state,{...neutral,gas:true}, 12)
  expect(state).toMatchObject({speed:0,z})
  expect(advanceSession(state,{...neutral,parkingBrake:false,gas:true}, 12).speed).toBeGreaterThan(0)
})

it('carries the brake into the exam exit and shares its state with the cabin control', () => {
  const parking = {...startPractice('reverse'),z:6,tick:402,reverseEntry:true,phase:'reverse' as const,gear:'R' as const}
  let state = advanceSession({...startRoad(),parking,gear:parking.gear,tick:55000},
    {...neutral,parkingBrake:true,brake:true,selectGear:'P'}, 12)
  expect(state).toMatchObject({parking:{exit:{parkingBrake:true}}})
  state = advanceSession(state,{...neutral,parkingBrake:false}, 12)
  expect(parkingBrakeApplied(state)).toBe(false)
  state = advanceSession(state,{...neutral,cabin:'parking-brake'}, 12)
  expect(parkingBrakeApplied(advanceSession(state,neutral, 12))).toBe(true)
  state = advanceSession(state,{...neutral,parkingBrake:false}, 12)
  state = advanceSession(state,{...neutral,cabin:'stop-engine'}, 12)
  state = advanceSession(state,{...neutral,cabin:'open-driver-door'}, 12)
  state = advanceSession(state,{...neutral,cabin:'leave-vehicle'}, 12)
  expect(state).toMatchObject({parking:{exit:{parkingBrake:false,events:expect.arrayContaining([expect.objectContaining({rule:'secure'})])}}})
})
