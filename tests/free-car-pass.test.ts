import { beforeAll, expect, it } from 'vitest'
import { freeDriveId } from '../src/content/free-driving'
import { eventsFor } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { checkFreeCarPasses } from '../src/sim/free-car-pass'
import { startFreeDrive, type FreeDriveState } from '../src/sim/free-driving'
import { startNeighbourCar } from '../src/sim/free-traffic'
import { playRecording } from '../src/sim/headless'
import { finishPausedFreeDrive, newRecording, reconstruct, recordInput } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it.each(['quiet','busy'] as const)('reports the closest frame of a crossing encounter in %s traffic',async density=>{
  const record=newRecording(85,freeDriveId,density)
  record.inputs=Array.from({length:575},(_,t)=>({...neutral,gas:t>=55}))
  const frames=reconstruct(record) as FreeDriveState[]
  const end=frames.at(-1)!
  const passes=end.events.filter(e=>e.rule==='carNearMiss')
  expect(passes).toHaveLength(1)
  const [pass]=passes
  expect(pass).toMatchObject({actor:'torikatu',street:'Keskuskatu',tick:546,position:{x:frames[546].x,z:frames[546].z}})
  expect(pass.closePass.gap).toBeCloseTo(0.22,2)
  expect(pass.closePass.speedKmh).toBeCloseTo(61.1,1)
  for (const [language,word] of [['fi','Toisen auton'],['sv','Nära kollision'],['en','Near miss']] as const) {
    const event=eventsFor(end,language).find(e=>e.title.startsWith(word))
    expect(event).toMatchObject({tick:546,severity:'vaaratilanne',tip:expect.stringMatching(/22 cm.*61 km\/h/)})
    expect(event?.title).toContain(pass.street)
  }
  expect((await playRecording(packReplay(record))).state).toEqual(end)
  const old=reconstruct({...record,version:27}).at(-1) as FreeDriveState
  expect(old.events).toEqual(end.events.filter(e=>e.rule!=='carNearMiss'))
  expect(old.neighbour).toEqual(end.neighbour)
})

it.each([[545,false],[548,true]] as const)('finishing the drive at tick %i scores only a separating pass', (tick,expected)=>{
  const record=newRecording(85,freeDriveId)
  record.inputs=Array.from({length:tick},(_,t)=>({...neutral,gas:t>=55,...(t+1===tick && {cabin:'finish' as const})}))
  const end=reconstruct(record).at(-1) as FreeDriveState
  expect(end.outcome).toBe('finished')
  expect(end.events.some(e=>e.rule==='carNearMiss')).toBe(expected)
})

it.each([[545,false],[548,true]] as const)('ends a paused drive at %i without moving or losing close pass evidence',async(tick,expected)=>{
  const record=newRecording(85,freeDriveId,'busy')
  for(let t=0;t<tick;t++) recordInput(record.inputs,{...neutral,gas:t>=55})
  const frames=reconstruct(record) as FreeDriveState[]
  const paused=frames[tick]
  const shared=record.inputs[tick-1]
  expect(record.inputs[tick-2]).toBe(shared)
  const end=finishPausedFreeDrive(record,frames[tick-1])
  expect(end).toMatchObject({tick,outcome:'finished',x:paused.x,z:paused.z,speed:paused.speed,
    distance:paused.distance,neighbour:paused.neighbour,districtTraffic:paused.districtTraffic})
  expect(end.events.some(e=>e.rule==='carNearMiss')).toBe(expected)
  expect(record.inputs).toHaveLength(tick)
  expect(shared.cabin).toBeUndefined()
  expect(record.inputs[tick-1]).toEqual({...shared,cabin:'finish'})
  expect((await playRecording(packReplay(record))).state).toEqual(end)
})

it('preserves a destination change on the final recorded frame and rejects a stale frame',async()=>{
  const record=newRecording(85,freeDriveId)
  record.inputs.push(neutral,{...neutral,navigate:'park',signal:'right'})
  const frames=reconstruct(record) as FreeDriveState[]
  expect(()=>finishPausedFreeDrive(record,frames[0])).toThrow()
  expect(record.inputs[1].cabin).toBeUndefined()
  const end=finishPausedFreeDrive(record,frames[1])
  expect(end).toMatchObject({outcome:'finished',destination:2,signal:'right',tick:2})
  expect((await playRecording(packReplay(record))).state).toEqual(end)
})

it('measures turned bodies and keeps simultaneous encounters with district cars separate',()=>{
  const heading=Math.PI/4
  const car={...startFreeDrive(0),x:0,z:0,heading,speed:5}
  const other=startNeighbourCar(85)
  const alongside=(gap:number,district:'library'|'market',side:number)=>({...other,district,heading,
    x:side*(1.8+gap)*Math.cos(heading),z:side*(1.8+gap)*Math.sin(heading)})
  const track=(gap:number,tick:number,previous:ReturnType<typeof checkFreeCarPasses>['active'])=>
    checkFreeCarPasses(previous,car,[alongside(gap,'library',1),alongside(0.35,'market',-1)],'Torikatu',tick)
  let frame=track(0.45,10,[])
  frame=track(0.2,11,frame.active)
  frame=track(0.51,12,frame.active)
  expect(frame.completed).toEqual([])
  frame=track(1,13,frame.active)
  expect(frame.completed).toMatchObject([{actor:'library',tick:11}])
  expect(frame.completed[0].closePass.gap).toBeCloseTo(0.2)
  expect(frame.active.map(e=>e.actor)).toEqual(['market'])
  frame=track(0.3,14,frame.active)
  expect(track(1,15,frame.active).completed).toMatchObject([{actor:'library',tick:14}])
})

it.each([[0.55,7,false],[0.2,4,false],[0.2,5,true],[0.2,-5,true]] as const)('filters gap %s at speed %s', (gap,speed,expected)=>{
  const car={...startFreeDrive(0),x:0,z:0,heading:0,speed}
  const other={...startNeighbourCar(85),x:1.8+gap,z:0,heading:0}
  const close=checkFreeCarPasses([],car,[other],'Torikatu',1)
  const clear=checkFreeCarPasses(close.active,car,[{...other,x:5}],'Torikatu',2)
  expect(clear.completed.length).toBe(expected ? 1 : 0)
  const impact=checkFreeCarPasses(close.active,car,[{...other,x:1}],'Torikatu',2)
  expect(impact).toEqual({active:[],completed:[]})
})
