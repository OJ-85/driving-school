import {beforeAll,expect,it} from 'vitest'
import {sharedStreetGuide} from '../src/view/shared-street-guide'
import {assess} from '../src/learning/assessment'
import {prepareCollisions} from '../src/sim/collisions'
import {newRecording,reconstruct} from '../src/sim/replay'
import {sharedStreet,sharedStreetLimit,startSharedStreet,stepSharedStreet,type SharedStreetState} from '../src/sim/shared-street'
import {neutral} from '../src/sim/vehicle'

beforeAll(prepareCollisions)
const {scenarios,map}=sharedStreet
it.each(Object.values(scenarios))('replays a clean journey on $name including the other road user',variant=>{
  const record=newRecording(85,variant.id)
  let s=startSharedStreet(85,variant)
  while(s.outcome==='driving'){
    let target=s.z>38 ? 4.7 : s.sign==='E28' ? 2.4 : 1.55
    if(s.sign!=='E28' && s.z>s.actorZ && s.z-s.actorZ<=7.5 && s.actorX>-.2) target=0
    if(s.sign==='E26' && s.z< -28) target=0
    const input={...neutral,gas:s.speed<target,brake:target===0 || s.speed>target+.3}
    record.inputs.push(input)
    s=stepSharedStreet(s,input)
  }
  expect(s).toMatchObject({outcome:'finished',events:[]})
  const frames=reconstruct(record)
  expect(frames.at(-1)).toEqual(s)
  const guide=sharedStreetGuide(frames,'en')!
  const tick=(key:string)=>guide.observations.find(event=>event.key===key)!.tick
  expect(tick('entry')).toBe(s.enteredAt)
  expect(tick('start')).toBe(s.startedAt)
  expect(guide.observations.map(row=>row.tick)).toEqual(guide.observations.map(row=>row.tick).sort((a,b)=>a-b))
  const closest=frames[tick('closest')] as SharedStreetState
  // These drives go straight. Check the replay against independent distances
  // to the front of the car or to the nearest point of its rectangular body.
  const gap=(frame:SharedStreetState)=>frame.sign==='E28' ? frame.z-frame.actorZ-3.1 :
    Math.hypot(Math.max(0,Math.abs(frame.actorX-frame.x)-.9),Math.max(0,Math.abs(frame.actorZ-frame.z)-2.2))-.25
  const minimum=Math.min(...(frames as SharedStreetState[]).map(gap))
  expect(gap(closest)).toBeCloseTo(minimum,4)
  expect(guide.describe(closest).reading).toContain('Gap '+minimum.toLocaleString('en',{maximumFractionDigits:1})+' m')
  if(s.sign==='E28') {
    const at=(key:string)=>frames[tick(key)] as SharedStreetState
    expect(tick('start')).toBeLessThan(tick('entry'))
    expect(at('slow').actorSpeed).toBeLessThan((frames[tick('slow')-1] as SharedStreetState).actorSpeed)
    expect(at('resume').actorSpeed).toBeGreaterThan((frames[tick('resume')-1] as SharedStreetState).actorSpeed)
    expect(tick('resume')).toBeLessThan(tick('exit'))
  } else {
    expect((frames[tick('clear')-1] as SharedStreetState).actorX).toBeGreaterThan(-map.halfWidth)
    expect((frames[tick('clear')] as SharedStreetState).actorX).toBeLessThanOrEqual(-map.halfWidth)
    if(s.sign==='E26') {
      expect(tick('gate')).toBeLessThan(tick('parked'))
      expect(tick('parked')).toBe(s.tick)
      expect(guide.timeline.some(m=>m.key==='exit')).toBe(false)
    } else expect(tick('exit')).toBeGreaterThan(tick('clear'))
  }
  expect(s.enteredAt).toBeGreaterThan(0)
  expect(s.startedAt).toBeGreaterThan(0)
  if(s.sign==='E26') expect(s.speed).toBe(0)
  if(s.sign==='E28'){
    const slow=frames.find(f=>f.world==='shared-street' && f.actorZ<0)
    expect(slow).toMatchObject({actorSpeed:s.cruise*.48})
  }else expect(s.actorX).toBeLessThan(0)
})
it.each(Object.values(scenarios))('catches speeding and contact on $name',variant=>{
  let s=startSharedStreet(85,variant)
  while(s.outcome==='driving') s=stepSharedStreet(s,{...neutral,gas:true})
  expect(s.outcome).toBe('collision')
  expect(s.events.map(e=>e.rule)).toEqual(['limit',s.sign==='E28'?'cycleGap':'pace','touch'])
  expect(assess(s).suggestion).toBe(variant.id)
})
it('uses the statutory maximum between the walking-street signs and the posted limit on the bicycle street',()=>{
  for(const variant of Object.values(scenarios)){
    const s=startSharedStreet(85,variant)
    expect(sharedStreetLimit(s)).toBe(30)
    expect(sharedStreetLimit({...s,z:map.entryZ+2.19})).toBe(s.sign==='E28'?30:20)
    expect(sharedStreetLimit({...s,z:map.exitZ+2.19})).toBe(30)
  }
})
it('lets walkers wait for a stationary obstruction and continue when clear',()=>{
  const base=startSharedStreet(85,scenarios.home)
  const s={...base,z:base.actorZ,speed:0,actorX:base.x+1.4}
  const blocked=stepSharedStreet(s,neutral)
  expect(blocked).toMatchObject({waiting:true,actorX:s.actorX,outcome:'driving',events:[{rule:'blocked'}]})
  const clear=stepSharedStreet({...blocked,z:s.z-5},neutral)
  expect(clear.waiting).toBe(false)
  expect(clear.actorX).toBeLessThan(s.actorX)
})

it.each(Object.values(scenarios))('preserves the speed citation from the sign at the event on $name',variant=>{
  const base=startSharedStreet(85,variant)
  for(const z of [map.entryZ+6,map.entryZ,map.exitZ-5]){
    const s=stepSharedStreet({...base,z,speed:9},neutral)
    const event=assess({...s,z:map.entryZ-2}).events.find(e=>e.title===sharedStreet.rules.limit.title)!
    const inside=z===map.entryZ && base.sign!=='E28'
    expect(event.section).toBe(inside ? base.sign==='E24'?'43 §':'44 §' : 'Liite 3.3, C32')
    expect(event.lawCheckedOn).toBeTruthy()
  }
})
it('grades closing speed before the gap becomes dangerously short',()=>{
  let s={...startSharedStreet(85,scenarios.cycle),z:5,actorZ:-6.6,speed:5,actorSpeed:1.6}
  for(let i=0;i<20;i++) s=stepSharedStreet(s,neutral)
  expect(s.events.map(e=>e.rule)).toEqual(['cyclePace'])
})
it('requires a stop on private land and catches through traffic and leaving the road',()=>{
  const s={...startSharedStreet(85,scenarios.walk),speed:0,actorX:-4}
  expect(stepSharedStreet({...s,z:map.exitZ-1},neutral).outcome).toBe('driving')
  expect(stepSharedStreet({...s,z:map.exitZ-3},neutral).outcome).toBe('finished')
  expect(stepSharedStreet({...s,z:map.exitZ,x:-5,heading:-Math.PI/2},neutral)).toMatchObject({outcome:'off-route',events:[{rule:'through'}]})
  expect(stepSharedStreet({...s,z:3,x:7},neutral)).toMatchObject({outcome:'off-route',events:[{rule:'route'}]})
})
