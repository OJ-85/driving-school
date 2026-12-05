import { beforeAll, expect, it } from 'vitest'
import { freeDriveId } from '../src/content/free-driving'
import { packReplay } from '../src/learning/history'
import { prepareCollisions, rapierContact } from '../src/sim/collisions'
import { startFreeDrive, stepFreeDrive } from '../src/sim/free-driving'
import { playRecording } from '../src/sim/headless'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it('adds district traffic near the learner, keeps spawn points clear and records contact with an extra car',()=>{
  let state=startFreeDrive(1,85,27,'busy')
  state=stepFreeDrive(state,neutral)
  const market=state.districtTraffic!.cars[0]
  expect(state.districtTraffic!.cars.map(a=>a.district)).toEqual(['market'])
  expect(Math.hypot(market.x-state.x,market.z-state.z)).toBeGreaterThan(35)
  const occupied=stepFreeDrive({...startFreeDrive(1,85,27,'busy'),x:market.x,z:market.z},neutral)
  expect(occupied.districtTraffic!.cars).toEqual([])
  const collision=stepFreeDrive({...state,x:market.x,z:market.z,heading:market.heading},neutral)
  expect(collision.outcome).toBe('collision')
  expect(collision.events.map(e=>e.rule)).toEqual(['contact'])
  state=stepFreeDrive({...state,z:-40},neutral)
  expect(state.districtTraffic!.cars.map(a=>a.district)).toEqual(['market','library'])
})

it.each([85,104])('keeps three cars circulating past signed junctions without contact for seed %i',seed=>{
  let state=stepFreeDrive(startFreeDrive(1,seed,27,'busy'),neutral)
  state=stepFreeDrive({...state,z:-22},neutral)
  const distance=[0,0,0], fullStops=new Set<number>()
  for (let tick=0;tick<10500;tick++) {
    state=stepFreeDrive(state,neutral)
    const cars=[state.neighbour!,...state.districtTraffic!.cars]
    cars.forEach((car,i)=>{
      distance[i]+=car.speed/60
      if (car.stopTicks && car.speed===0) fullStops.add(i)
      for (const other of cars.slice(i+1)) {
        if (Math.hypot(car.x-other.x,car.z-other.z)<5 && rapierContact(car,other.x,other.z,'car',other.heading)) throw Error('Traffic collision at '+tick)
      }
    })
  }
  expect(distance.every(metres=>metres>950)).toBe(true)
  expect(fullStops.size).toBe(3)
  expect(state.events).toEqual([])
})

it('queues the second car behind stopped traffic and releases both when the learner moves',()=>{
  let state=stepFreeDrive(startFreeDrive(0,85,27,'busy'),neutral)
  state={...state,x:15,z:-2.5,heading:-Math.PI/2}
  for (let t=0;t<2700;t++) state=stepFreeDrive(state,neutral)
  const follower=state.districtTraffic!.cars[0]
  expect(state.neighbour!.speed).toBe(0)
  expect(follower.speed).toBe(0)
  expect(follower.x-state.neighbour!.x).toBeGreaterThan(5)
  expect(follower.x-state.neighbour!.x).toBeLessThan(7)
  for (let t=0;t<240;t++) state=stepFreeDrive(state,{...neutral,gas:state.speed<5})
  expect(state.districtTraffic!.cars[0].speed).toBeGreaterThan(3)
  expect(state.events).toEqual([])
})

it('preserves traffic in packed replays and rejects incompatible metadata',async()=>{
  const busy=newRecording(85,freeDriveId,'busy')
  busy.inputs=Array(550).fill({...neutral,gas:true})
  const frames=reconstruct(busy)
  busy.inputs.length=frames.at(-1)!.tick
  expect((await playRecording(packReplay(busy))).state).toEqual(frames.at(-1))
  const quiet=newRecording(85,freeDriveId,'quiet')
  quiet.inputs=busy.inputs
  expect(reconstruct({...quiet,version:27})).toEqual(reconstruct({...quiet,version:26,trafficDensity:undefined}))
  expect(()=>startRecording({...busy,version:26})).toThrow()
  expect(()=>startRecording({...busy,trafficDensity:'unknown'})).toThrow()
  expect(()=>startRecording({...busy,entryKmh:30})).toThrow()
})
