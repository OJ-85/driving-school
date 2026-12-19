import { beforeAll, expect, it } from 'vitest'
import { freeCycleCrossing as path, freeDriveId } from '../src/content/free-driving'
import { assess } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { startFreeDrive, stepFreeDrive, type FreeDriveState } from '../src/sim/free-driving'
import { playRecording } from '../src/sim/headless'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'
import { debugNetwork } from '../src/view/debug-network'

beforeAll(prepareCollisions)

it.each([1,-1])('gives the cyclist room from approach %i and records the completed pass',side=>{
  let car={...startFreeDrive(0),x:side*2.5,z:path.z+side*21,heading:side===1 ? 0 : Math.PI,speed:5}
  let stopped=false
  for (let t=0;t<1350 && side*(car.z-path.z)>-8;t++) {
    const brake=side*(car.z-path.z)<12 && car.cyclist!.x<7
    car=stepFreeDrive(car,{...neutral,brake,gas:!brake && car.speed<5})
    stopped ||= brake && car.speed===0
  }
  expect(car.cyclist).toMatchObject({started:true,heldUp:false,yielded:true})
  expect(stopped).toBe(true)
  expect(car.events).toEqual([])
  expect(assess(stepFreeDrive(car,{...neutral,cabin:'finish'}),'en').scores.some(s=>s.strength?.includes('cyclist'))).toBe(true)
})

it.each([[1,4.25,'cycleYield'],[-1,5.25,'cycleYield'],[1,3.75,'cycleContact'],[-1,4.5,'cycleContact']] as const)(
  'assesses approach %i at %s m/s as %s',(side,speed,rule)=>{
  let car:FreeDriveState={...startFreeDrive(0),x:side*2.5,z:path.z+side*20.8,heading:side===1 ? 0 : Math.PI,speed}
  for(let t=0;t<700 && car.outcome==='driving' && side*(car.z-path.z)>-8;t++) car=stepFreeDrive(car,{...neutral,gas:car.speed<speed})
  expect(car.events.map(e=>e.rule)).toEqual(rule==='cycleYield' ? ['cycleYield','cycleNearMiss'] : [rule])
  expect(car.outcome).toBe(rule==='cycleContact' ? 'collision' : 'driving')
  expect(car.cyclist?.yielded).toBe(false)
  for(const lang of ['fi','sv','en'] as const) {
    const [event]=assess(car,lang).events
    expect(event).toMatchObject({section:'8 § ja liite 3.2, B7',practiceId:'koivula-cycle-crossing',title:expect.stringContaining('Keskuskatu')})
  }
})

it('credits a slow rolling approach and lets unrelated traffic pass without a yield event',()=>{
  for (const speed of [2,8]) {
    let car={...startFreeDrive(0),x:2.5,z:path.z+21,heading:0,speed}
    for(let t=0;t<1500 && car.z>path.z-8;t++) car=stepFreeDrive(car,{...neutral,gas:car.speed<speed})
    expect(car.events).toEqual([])
    expect(car.cyclist?.yielded).toBe(speed===2)
  }
})

it('restores a seeded cyclist encounter in history while old replays retain the unmarked road',async()=>{
  const record=newRecording(85,freeDriveId,'busy')
  for(let t=1;t<=2600;t++) record.inputs.push({...neutral,gas:t<=1810 ? t>240 && t<1190 && (t<445 || t%100<18) : t<1938 || t%100<18,brake:t>=1190 && t<=1810})
  const frames=reconstruct(record),end=frames.at(-1)!
  if(end.world!=='free-drive') throw Error('Wrong world')
  expect(end.events).toMatchObject([{rule:'cycleContact',tick:end.tick,street:'Keskuskatu'}])
  expect(end.outcome).toBe('collision')
  record.inputs.length=end.tick
  expect((await playRecording(packReplay(record))).state).toEqual(end)
  const signs=debugNetwork(end,30).filter(s=>s.kind==='junction-sign' && s.code==='B7')
  expect(signs.map(s=>s.points[0])).toEqual(path.signs)
  const old=reconstruct({...record,version:29}).at(-1)!
  expect(old).toMatchObject({world:'free-drive',events:[],outcome:'driving'})
  expect(old).not.toHaveProperty('cyclist')
  expect(debugNetwork(old,29).some(s=>s.kind==='cycleway')).toBe(false)
  expect(startFreeDrive(0,86).cyclist!.cruise).not.toBe(startFreeDrive(0,85).cyclist!.cruise)
})
