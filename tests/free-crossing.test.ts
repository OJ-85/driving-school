import { beforeAll, expect, it } from 'vitest'
import { freeCrossing, freeCrossingPaint, freeDriveId } from '../src/content/free-driving'
import { assess } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { startFreeDrive, stepFreeDrive } from '../src/sim/free-driving'
import { playRecording } from '../src/sim/headless'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it('waits for a driver on Keskuskatu, then crosses the marked road once',()=>{
  let state=startFreeDrive(0)
  for (let i=0;i<600;i++) state=stepFreeDrive(state,neutral)
  expect(state.walker).toMatchObject({started:false,x:freeCrossing.startX})
  expect(freeCrossingPaint.stripes.every(s=>s.z===freeCrossing.z)).toBe(true)
  expect(freeCrossingPaint.signs.map(s=>s.direction)).toEqual([1,-1])
  expect(startFreeDrive(0,86).walker!.speed).not.toBe(state.walker!.speed)
})

it.each([1,-1])('gives the pedestrian room from approach %i and credits the completed crossing',side=>{
  let car={...startFreeDrive(0),x:side*2.5,z:freeCrossing.z+side*(side===1 ? 35 : 18),heading:side===1 ? 0 : Math.PI}
  let stopped=false
  for (let i=0;i<2500 && side*(car.z-freeCrossing.z)>-10;i++) {
    const brake=side*(car.z-freeCrossing.z)<13 && car.walker!.x>freeCrossing.endX
    car=stepFreeDrive(car,{...neutral,gas:!brake && car.speed<6,brake})
    stopped ||= brake && car.speed===0
  }
  expect(stopped).toBe(true)
  expect(car.walker).toMatchObject({yielded:true,x:freeCrossing.endX})
  expect(car.events).toEqual([])
  expect(assess(stepFreeDrive(car,{...neutral,cabin:'finish'}),'en').scores.some(s=>s.strength==='You gave the pedestrian room to cross.')).toBe(true)
})

it('accepts a slow northbound approach that leaves room without stopping',()=>{
  let car=startFreeDrive(0)
  for(let t=0;t<2700 && car.z>-51;t++) car=stepFreeDrive(car,{...neutral,gas:t>240 && car.speed<3.8})
  expect(car.z).toBeLessThan(-51)
  expect(car.walker?.yielded).toBe(true)
  expect(car.events).toEqual([])
})

it('records one obstruction, allows walking to resume, and distinguishes a measured close pass',()=>{
  let south={...startFreeDrive(0),x:-2.5,z:-63,heading:Math.PI,speed:2.6}
  let held=false
  for(let i=0;i<1200 && south.walker!.x>freeCrossing.endX;i++) {
    const prev=south
    south=stepFreeDrive(south,{...neutral,gas:south.speed<2.6})
    held ||= south.walker!.blocked && south.walker!.x===prev.walker!.x
  }
  expect(held).toBe(true)
  expect(south.walker).toMatchObject({blocked:false,x:freeCrossing.endX})
  expect(south.events.map(e=>e.rule)).toEqual(['walkerYield'])
  expect(assess(south,'en').suggestion).toBe('koivula-pedestrian')
  let north=startFreeDrive(0)
  for(let t=0;t<1800 && north.z>-51;t++) north=stepFreeDrive(north,{...neutral,gas:t>240 && north.speed<6})
  expect(north.outcome).toBe('driving')
  expect(north.events).toEqual([{tick:1445,rule:'walkerNearMiss',street:'Keskuskatu',
    position:{x:2.5,z:expect.closeTo(-42.775,3)},closePass:{gap:expect.closeTo(.015325,6),speedKmh:expect.closeTo(21.6064,4)}}])
})

it('reconstructs the collision, event street and pedestrian position while older recordings keep their original road',async()=>{
  const record=newRecording(85,freeDriveId)
  for(let t=1;t<=1400;t++) record.inputs.push({...neutral,gas:t>240 && (t<445 || t%100<18)})
  const end=reconstruct(record).at(-1)!
  if(end.world!=='free-drive') throw Error('Wrong world')
  expect(end.outcome).toBe('collision')
  expect(end.events).toEqual([{tick:end.tick,rule:'walkerContact',street:'Keskuskatu'}])
  expect(end.walker!.x).toBeLessThan(freeCrossing.halfWidth)
  expect(assess(end,'en').events[0]).toMatchObject({title:'Collision with the pedestrian · Keskuskatu',section:'27 §, 1 mom.'})
  record.inputs.length=end.tick
  expect((await playRecording(packReplay(record))).state).toEqual(end)
  for(const version of [21,22,23] as const) {
    const {state}=await playRecording(packReplay({...record,version}))
    expect(state).toMatchObject({world:'free-drive',outcome:'driving',events:[]})
    expect(state).not.toHaveProperty('walker')
  }
})
