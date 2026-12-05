import { beforeAll, expect, it } from 'vitest'
import { freeDriveId, freeLanes, freeStops } from '../src/content/free-driving'
import { assess } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { startFreeDrive, stepFreeDrive } from '../src/sim/free-driving'
import { playRecording } from '../src/sim/headless'
import { newRecording, reconstruct } from '../src/sim/replay'
import { bodyPoint, neutral } from '../src/sim/vehicle'
import { debugNetwork } from '../src/view/debug-network'

beforeAll(prepareCollisions)

it.each(['east','west'])('requires a new full stop at the %s end of Torikatu',end=>{
  const [lane,sign]=[...freeStops].find(([lane])=>lane.to.id===end)!
  for (const brakeAt of [3.5,9,0]) {
    const heading=Math.atan2(lane.dx,-lane.dz)
    let car={...startFreeDrive(0),lane:freeLanes.indexOf(lane),x:lane.end.x-lane.dx*27,z:lane.end.z,heading,speed:5}
    let stopped=false
    for (let t=0;t<500 && !car.events.length && !car.stop!.demonstrated;t++) {
      const gap=(lane.to.x-bodyPoint(car,0,-2.2).x)*lane.dx-sign.setback
      const brake=brakeAt>0 && gap<=brakeAt && !stopped
      car=stepFreeDrive(car,{...neutral,gas:!brake && car.speed<5,brake})
      stopped ||= car.speed===0
    }
    expect(car.events.map(e=>e.rule)).toEqual(brakeAt===3.5 ? [] : ['stop'])
    expect(car.stop!.demonstrated).toBe(brakeAt===3.5)
    const result=assess(stepFreeDrive(car,{...neutral,cabin:'finish'}),'en')
    if (brakeAt===3.5) expect(result.scores.some(s=>s.strength==='You stopped at the stop line for the STOP sign.')).toBe(true)
    else expect(result.events[0]).toMatchObject({section:'Liite 3.2, B6',practiceId:'koivula-stop'})
  }
})

it('rearms the line when the driver backs up and approaches again',()=>{
  let car={...startFreeDrive(0),x:79,z:2.5,heading:Math.PI/2}
  car=stepFreeDrive(car,neutral)
  car=stepFreeDrive(car,neutral)
  for(let t=0;t<200 && car.x<81;t++) car=stepFreeDrive(car,{...neutral,gas:true})
  expect(car.stop!.demonstrated).toBe(true)
  for(let t=0;t<160 && car.speed>0;t++) car=stepFreeDrive(car,{...neutral,brake:true})
  car=stepFreeDrive(car,{...neutral,brake:true,selectGear:'R'})
  for(let t=0;t<400 && car.x>75;t++) car=stepFreeDrive(car,{...neutral,gas:true})
  for(let t=0;t<160 && car.speed<0;t++) car=stepFreeDrive(car,{...neutral,brake:true})
  car=stepFreeDrive(car,{...neutral,brake:true,selectGear:'D'})
  for(let t=0;t<400 && car.x<81;t++) car=stepFreeDrive(car,{...neutral,gas:true})
  expect(car.events.map(e=>e.rule)).toEqual(['stop'])
})

it('assesses pulling in front of cross traffic separately from stopping',()=>{
  for (const depart of [4140,4360]) {
    let car={...startFreeDrive(0),x:79,z:2.5,heading:Math.PI/2}
    for(let t=0;t<4800 && car.x<92 && car.outcome==='driving';t++) {
      car=stepFreeDrive(car,{...neutral,gas:t>=depart})
    }
    expect(car.stop!.demonstrated).toBe(true)
    expect(car.events.map(e=>e.rule)).toEqual(depart===4140 ? ['stopYield'] : [])
    if (depart===4140) {
      const [event]=assess(car,'en').events
      expect(event.section).toContain('B6')
      expect(event.practiceId).toBe('koivula-stop')
    }
  }
})

it('stops the circulating car behind its line and holds it for a driver coming from its left',()=>{
  let car={...startFreeDrive(0),x:-87.5,z:52,heading:0}
  let stopped=false, cleared=false
  for(let t=0;t<1700;t++) {
    car=stepFreeDrive(car,{...neutral,gas:t>=800 && car.speed<6})
    const other=car.neighbour!
    if (other.stopTicks===1) {
      stopped=true
      expect(other.speed).toBe(0)
      const front=bodyPoint(other,0,-2.2)
      expect(front.x).toBeGreaterThanOrEqual(-82)
      expect(front.x).toBeLessThan(-80)
    }
    if (stopped && !cleared && other.speed>0) {
      expect(car.z).toBeLessThan(-5)
      cleared=true
    }
  }
  expect(stopped && cleared).toBe(true)
  expect(car.events).toEqual([])
})

it('restores a missed stop at the original tick and preserves the earlier equal-priority route',async()=>{
  const record=newRecording(85,freeDriveId)
  for(let tick=1;tick<=1340;tick++) record.inputs.push({...neutral,gas:tick<150 || tick%100<18 || tick>=900 && tick<1110,
    steer:tick>=776 && tick<859 ? 1 : 0,signal:tick===700 ? 'right' : undefined})
  record.inputs.push({...neutral,cabin:'finish'})
  const frames=reconstruct(record), end=frames.at(-1)!
  if (end.world!=='free-drive') throw Error('Wrong world')
  const stops=end.events.filter(e=>e.rule==='stop')
  expect(stops).toHaveLength(1)
  expect(stops[0].street).toBe('Torikatu')
  const at=frames[stops[0].tick], before=frames[stops[0].tick-1]
  expect(bodyPoint(before,0,-2.2).x).toBeLessThanOrEqual(82)
  expect(bodyPoint(at,0,-2.2).x).toBeGreaterThan(82)
  expect((await playRecording(packReplay(record))).state).toEqual(end)
  const {state:old}=await playRecording(packReplay({...record,version:25}))
  if (old.world!=='free-drive') throw Error('Wrong legacy world')
  expect(old.events.map(e=>e.rule)).toEqual(['speed','speed'])
  const signs=(s:typeof end)=>debugNetwork(s).filter(shape=>shape.kind==='junction-sign' && shape.code==='B6')
  expect(signs(old)).toHaveLength(0)
  expect(signs(end)).toHaveLength(2)
})
