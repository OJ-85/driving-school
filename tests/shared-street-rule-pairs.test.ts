import {beforeAll,expect,it} from 'vitest'
import {sharedStreetDraft,type AuthoredSharedStreet} from '../src/content/authored-shared-street'
import {assess} from '../src/learning/assessment'
import {prepareCollisions,rapierContact} from '../src/sim/collisions'
import {advanceSession,authoredRecording,newRecording,startRecording} from '../src/sim/replay'
import {sharedStreet,sharedStreetLimit,sharedStreetZone,type SharedStreetState} from '../src/sim/shared-street'
import {bodyPoint,HZ,neutral,steerToLane,type Input} from '../src/sim/vehicle'
import {sharedStreetGuide} from '../src/view/shared-street-guide'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)
const {map,rules,scenarios}=sharedStreet
type Street=keyof typeof scenarios
type Driver=(s:SharedStreetState,input:Input)=>void
type Scenario=Street|AuthoredSharedStreet

function targetSpeed(s:SharedStreetState,input:Input,target:number) {
  input.gas=s.speed<target
  input.brake=target===0 || s.speed>target+.3
}

function drive(street:Scenario,change?:Driver) {
  const record=typeof street==='string' ? newRecording(sharedStreet.seed,scenarios[street].id) : authoredRecording(street)
  let state=startRecording(record) as SharedStreetState
  while(state.outcome==='driving') {
    const input:Input={...neutral}
    const stop=state.sign==='E26' && state.z< -28
    targetSpeed(state,input,stop ? 0 : state.z>38 ? 4.7 : state.sign==='E28' ? 2.4 : 1.5)
    change?.(state,input)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as SharedStreetState
  }
  return {state,record}
}

const launch=(ticks:number):Driver=>(s,i)=>{if(s.tick<ticks) targetSpeed(s,i,10)}
const follow=(speed:number,until:number):Driver=>(s,i)=>{
  if(s.z<=38 && s.tick<until) targetSpeed(s,i,speed)
}
// The editor can place a slow walker just beyond the entry sign. Changing
// only the decision to wait then isolates obstruction or contact at low speed.
const nearGate=(x:number,wait:boolean):Driver=>(s,i)=>{
  i.steer=steerToLane(s,x)
  const stop=wait && s.z>31.5 && s.z<36 && s.actorX>x-1.6
  targetSpeed(s,i,s.z>=36 ? 4.7 : stop || s.sign==='E26' && s.z< -28 ? 0 : 1)
}

function pair(street:Scenario,key:keyof typeof rules,grade:number,fault:Driver,clean?:Driver,rule=rules[key]) {
  const good=drive(street,clean),bad=drive(street,fault)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(good,bad,key,rule,grade)
  const tick=feedback.tick
  expect(assess(bad.state).suggestion).toBe(bad.state.scenarioId)
  expect(faultFrames[tick].events).toEqual(bad.state.events)
  return {at:faultFrames[tick],before:faultFrames[tick-1],end:bad.state,cleanFrames,faultFrames,feedback}
}

for(const [street,sign,lastClean] of [['home','E24',113],['walk','E26',112]] as const) {
  it('distinguishes walking pace from the speed limit at '+sign,()=>{
    const {at,before,end,cleanFrames,feedback}=pair(street,'pace',3,launch(lastClean+1),launch(lastClean),
      {...rules.pace,section:rules.pace.sections[sign]})
    expect(Math.max(...cleanFrames.map(s=>s.paceTicks))).toBeLessThan(HZ/3)
    expect(before.paceTicks).toBe(HZ/3-1)
    expect(at.paceTicks).toBe(HZ/3)
    expect(at.speed).toBeGreaterThan(at.cruise+sharedStreet.triggers.walkingPaceMargin)
    expect(at.speed*3.6).toBeLessThan(sharedStreetLimit(at))
    expect(feedback.lawCheckedOn).toBeTruthy()
    expect(end.outcome).toBe('finished')
  })

  it('keeps the '+sign+' entry citation when walking pace is exceeded later',()=>{
    const good=drive(street,launch(lastClean)),bad=drive(street,launch(118))
    expect({...good.record,inputs:[]}).toEqual({...bad.record,inputs:[]})
    const frames=replayDrive(bad)
    expect(frames[0]).toEqual(replayDrive(good)[0])
    expect(good.state).toMatchObject({outcome:'finished',events:[]})
    const tick=bad.state.enteredAt!
    expect(bad.state).toMatchObject({outcome:'finished',eventTick:tick,events:[
      {tick,rule:'limit',limitSign:sign},{tick:tick+HZ/3-1,rule:'pace'},
    ]})
    expect(frames[tick-1].events).toEqual([])
    expect(sharedStreetLimit(frames[tick-1])).toBe(30)
    expect(sharedStreetLimit(frames[tick])).toBe(20)
    expect(frames[tick].speed*3.6).toBeGreaterThan(20)
    expect(sharedStreetZone(bad.state)).toBe('beyond')
    const result=assess(bad.state)
    expect(result.weakest).toMatchObject({area:rules.limit.area,grade:3})
    expect(result.events).toMatchObject([
      {tick,title:rules.limit.title,tip:rules.limit.tip,section:rules.limit.sections[sign]},
      {tick:tick+HZ/3-1,title:rules.pace.title,section:rules.pace.sections[sign]},
    ])
  })

  const near={...sharedStreetDraft(street),distancePastSignM:1,streetUserKmh:2}
  it('makes the '+sign+' pedestrian wait without a collision, then releases them',()=>{
    const {at,before,end,faultFrames,cleanFrames}=pair(near,'blocked',2,nearGate(-.6,false),nearGate(-.6,true),
      {...rules.blocked,section:rules.blocked.sections[sign]})
    expect(cleanFrames.some(s=>s.speed===0 && s.actorSpeed>0)).toBe(true)
    expect(before.actorSpeed).toBeGreaterThan(0)
    expect(at).toMatchObject({waiting:true,actorX:before.actorX,actorSpeed:0})
    const walking=faultFrames.slice(at.tick+1).find(s=>!s.waiting && s.actorX<at.actorX)!
    expect(walking.tick).toBeGreaterThan(at.tick)
    const guide=sharedStreetGuide(faultFrames,'sv')!
    expect(guide.timeline.find(m=>m.key==='blocked')?.tick).toBe(at.tick)
    expect(guide.observations.find(m=>m.key==='walking')?.tick).toBe(walking.tick)
    expect(end.outcome).toBe('finished')
  })

  it('detects pedestrian contact at walking speed on '+sign,()=>{
    const {at,before,end}=pair(near,'touch',1,nearGate(1.55,false),nearGate(1.55,true))
    expect(rapierContact(before,before.actorX,before.actorZ,'pedestrian')).toBe(false)
    expect(rapierContact(at,at.actorX,at.actorZ,'pedestrian')).toBe(true)
    expect(at.speed).toBeLessThan(at.cruise+sharedStreet.triggers.walkingPaceMargin)
    expect(end).toMatchObject({outcome:'collision',tick:at.tick})
  })
}

it('records C32 on the bicycle street approach without a following error',()=>{
  const {at,before,end}=pair('cycle','limit',3,launch(119),launch(118),
    {...rules.limit,section:rules.limit.sections.C32,tip:'Seuraa nopeusrajoitusmerkin lukemaa ja sovita vauhti ennen merkkiä.'})
  expect(sharedStreetZone(at)).toBe('approach')
  expect(before.speed*3.6).toBeLessThanOrEqual(map.approachLimit)
  expect(at.speed*3.6).toBeGreaterThan(map.approachLimit)
  expect(at.events[0].limitSign).toBe('C32')
  expect(end.outcome).toBe('finished')
})

it('detects closing too fast while the cyclist is slow and still has room',()=>{
  const {at,before,end}=pair('cycle','cyclePace',3,follow(2.8,808),follow(2.8,807))
  expect(before.paceTicks).toBe(HZ/3-1)
  expect(at.paceTicks).toBe(HZ/3)
  expect(at.actorSpeed).toBeCloseTo(at.cruise*.48)
  expect(at.speed-at.actorSpeed).toBeGreaterThan(1)
  expect(at.z-at.actorZ-3.1).toBeGreaterThan(at.speed*1.3)
  expect(end.outcome).toBe('finished')
})

it('detects a short gap even when the cyclist is pulling away again',()=>{
  const {at,before,end}=pair('cycle','cycleGap',2,follow(4.2,421),follow(4.2,420))
  expect(before.paceTicks).toBe(HZ/3-1)
  expect(at.paceTicks).toBe(HZ/3)
  expect(at.actorSpeed).toBeGreaterThan(at.speed)
  expect(at.z-at.actorZ-3.1).toBeLessThan(at.speed*1.3)
  expect(end.outcome).toBe('finished')
})

it('escalates from a short gap to a bicycle collision without overwriting the first warning',()=>{
  const good=drive('cycle',follow(4.2,420)),bad=drive('cycle',follow(4.2,525))
  const frames=replayDrive(bad)
  expect(frames[0]).toEqual(replayDrive(good)[0])
  expect(good.state).toMatchObject({outcome:'finished',events:[]})
  const {events,tick}=bad.state
  expect(events).toMatchObject([{rule:'cycleGap'},{rule:'touch',tick}])
  expect(bad.state).toMatchObject({outcome:'collision',eventTick:events[0].tick})
  expect(events[0].tick).toBeLessThan(tick)
  expect(frames[tick-1].events).toEqual([events[0]])
  expect(rapierContact(bad.state,bad.state.actorX,bad.state.actorZ,'bicycle')).toBe(true)
  expect(assess(bad.state).weakest).toMatchObject({grade:1,worst:{tick,title:rules.touch.title}})
  const guide=sharedStreetGuide(frames,'fi')!
  expect(guide.timeline.some(m=>m.key==='closest')).toBe(false)
  expect(guide.timeline.find(m=>m.key==='touch')?.tick).toBe(tick)
  expect(guide.describe(bad.state).message).toBe(rules.touch.tip)
  expect(guide.describe(bad.state).reading).toContain('Väli 0 cm')
})

it.each(['home','walk','cycle'] as const)('ends the %s drive when the front corner leaves the road',street=>{
  const {at,before,end}=pair(street,'route',3,(_,i)=>{i.steer=1})
  expect(bodyPoint(before,.9,-2.2).x).toBeLessThanOrEqual(map.halfWidth)
  expect(bodyPoint(at,.9,-2.2).x).toBeGreaterThan(map.halfWidth)
  expect(end).toMatchObject({outcome:'off-route',tick:at.tick})
})

it('distinguishes following the pedestrian street from stopping inside the property',()=>{
  const {at,before,end,cleanFrames}=pair('walk','through',2,(s,i)=>{if(s.z< -18) i.steer=-1})
  expect(before.x).toBeGreaterThanOrEqual(-map.halfWidth)
  expect(at.x).toBeLessThan(-map.halfWidth)
  expect(Math.abs(at.z-map.exitZ)).toBeLessThanOrEqual(map.halfWidth)
  expect(end).toMatchObject({outcome:'off-route',tick:at.tick})
  const parked=cleanFrames.at(-1)!
  expect(parked.speed).toBe(0)
  expect(parked.z+2.2).toBeLessThan(map.exitZ)
})
