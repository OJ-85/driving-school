import {beforeAll,expect,it} from 'vitest'
import {roadworksGuide} from '../src/view/roadworks-guide'
import {roadworksText} from '../src/content/roadworks-text'
import {assess,eventsFor} from '../src/learning/assessment'
import {pavementContact,prepareCollisions,rapierContact} from '../src/sim/collisions'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {closedLane,controllerX,roadworks,workLimit,workSteering,type RoadworksState} from '../src/sim/roadworks'
import {bodyPoint,HZ,neutral,steerToLane,type Input} from '../src/sim/vehicle'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)
const {map,triggers,rules}=roadworks
type Driver=(s:RoadworksState,input:Input)=>void

function drive(change?:Driver,seed=roadworks.seed) {
  const record=newRecording(seed,roadworks.scenarios.controller.id)
  let state=startRecording(record) as RoadworksState
  while(state.outcome==='driving') {
    const wait=!state.released && state.z<46
    const input:Input={...neutral,brake:wait,gas:!wait && state.speed<7.8,steer:workSteering(state)}
    if(state.released) {
      if(state.z>map.nearZ && state.z<map.controllerZ+5 && state.x>0) input.signal='left'
      if(state.z<map.farZ-2 && state.x<0) input.signal='right'
    }
    change?.(state,input)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as RoadworksState
  }
  return {state,record}
}

const leaveAt=(tick:number):Driver=>(s,i)=>{
  if(s.tick>=tick && !s.released) {
    i.brake=false
    i.gas=s.speed<7.8
  }
}

const accelerateFrom=(tick:number):Driver=>(s,i)=>{if(s.tick>=tick)i.gas=true}
const approach=(ticks:number):Driver=>(s,i)=>{if(s.tick<ticks)i.gas=true}
const moveLeft=(tick:number):Driver=>(s,i)=>{if(s.tick<tick)i.steer=0}
const leftBeforeStop=(tick:number):Driver=>(s,i)=>{
  if(s.tick>=tick && !s.released) {
    i.signal='left'
    i.steer=-1
  }
}
const nearWorker=(x:number,wait:boolean):Driver=>(s,i)=>{
  if(!wait && !s.released) {
    i.brake=false
    i.gas=s.speed<7.8
  }
  if(!s.released) i.steer=steerToLane(s,x)
}
const returnAt=(z:number):Driver=>(s,i)=>{if(s.z<map.farZ-3 && s.z>=z)i.steer=steerToLane(s,-map.halfWidth/2)}
const signalAt=(side:'left'|'right',tick:number):Driver=>(s,i)=>{
  if(i.signal===side) i.signal=undefined
  if(s.tick+1===tick) i.signal=side
}

function pair(rule:keyof typeof rules,grade:number,clean:Driver,fault:Driver,seed=roadworks.seed) {
  const good=drive(clean,seed),bad=drive(fault,seed)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(good,bad,rule,rules[rule],grade)
  const tick=feedback.tick
  expect(feedback.lawCheckedOn).toBe(rule==='edge' ? undefined : '2026-12-19')
  expect(faultFrames[tick].events).toEqual(bad.state.events)
  for(const lang of ['fi','sv','en'] as const) {
    const guide=roadworksGuide(faultFrames,lang)!
    const event=eventsFor(bad.state,lang)[0]
    expect(guide.timeline.find(m=>m.key===rule)).toMatchObject({tick,label:event.title})
    expect(guide.describe(faultFrames[tick]).message).toBe(event.tip)
    expect(guide.timeline.map(m=>m.tick)).toEqual(guide.timeline.map(m=>m.tick).sort((a,b)=>a-b))
  }
  expect(assess(bad.state).suggestion).toBe(bad.state.scenarioId)
  return {at:faultFrames[tick],before:faultFrames[tick-1],end:bad.state,cleanFrames,faultFrames}
}

for(const [seed,start] of [[85,718],[12345,706]] as const) {
  it('distinguishes the last stop frame from permission after traffic clears, seed '+seed,()=>{
    const {at,before,end,cleanFrames,faultFrames}=pair('stop',1,leaveAt(start),leaveAt(start-1),seed)
    const passed=at.clearedTick!,release=passed+triggers.releaseDelaySeconds*HZ
    expect(faultFrames[passed-1].oncomingZ-2.2).toBeLessThanOrEqual(map.controllerZ)
    expect(faultFrames[passed].oncomingZ-2.2).toBeGreaterThan(map.controllerZ)
    expect(at.tick).toBe(release-1)
    expect(at.released).toBe(false)
    expect(before.z-2.2).toBeGreaterThan(map.controllerZ)
    expect(at.z-2.2).toBeLessThanOrEqual(map.controllerZ)
    expect(cleanFrames[release-1].z-2.2).toBeGreaterThan(map.controllerZ)
    expect(cleanFrames[release].z-2.2).toBeLessThanOrEqual(map.controllerZ)
    expect(cleanFrames[release].released).toBe(true)
    const guide=roadworksGuide(cleanFrames,'en')!
    expect(guide.observations.find(m=>m.key==='passed')?.tick).toBe(passed)
    expect(guide.observations.find(m=>m.key==='released')?.tick).toBe(release)
    expect(guide.observations.find(m=>m.key==='controller')?.tick).toBe(release)
    expect(guide.describe(cleanFrames[release-1]).message).toBe(roadworksText.en.tip)
    expect(guide.describe(cleanFrames[release]).message).toBe(roadworksText.en.proceed)
    expect(end.outcome).toBe('finished')
  })
}

it('enforces the temporary limit as soon as the front reaches the first sign',()=>{
  const {at,before,end}=pair('limit',3,approach(51),approach(52))
  expect(before.z-2.2).toBeGreaterThan(map.limitZ)
  expect(at.z-2.2).toBeLessThanOrEqual(map.limitZ)
  expect(workLimit(before)).toBe(map.limit)
  expect(workLimit(at)).toBe(map.workLimit)
  expect(at.speed*3.6).toBeGreaterThan(map.workLimit)
  expect(end.outcome).toBe('finished')
})

it('keeps the work limit in force until the front passes the second sign',()=>{
  const {at,before,faultFrames,cleanFrames}=pair('limit',3,accelerateFrom(1793),accelerateFrom(1792))
  expect(before.speed*3.6).toBeLessThanOrEqual(map.workLimit)
  expect(at.speed*3.6).toBeGreaterThan(map.workLimit)
  expect(workLimit(at)).toBe(map.workLimit)
  expect(workLimit(faultFrames[at.tick+1])).toBe(map.limit)
  expect(cleanFrames.at(-1)!.speed*3.6).toBeGreaterThan(map.workLimit)
})

for(const [side,crossing] of [['left',1176],['right',1687]] as const) {
  it('records a late '+side+' signal at the centre line',()=>{
    const {before,at,cleanFrames,faultFrames,end}=pair('signal',3,signalAt(side,crossing-1),signalAt(side,crossing+1))
    expect(at.tick).toBe(crossing)
    expect(before.x>0).toBe(side==='left')
    expect(at.x>0).toBe(side==='right')
    expect(cleanFrames[crossing-1].signal).toBe(side)
    expect(at.signal).not.toBe(side)
    expect(faultFrames[crossing+1].signal).toBe(side)
    const guide=roadworksGuide(faultFrames,'sv')!
    expect(guide.observations.find(m=>m.key===side)?.tick).toBe(crossing+1)
    expect(guide.observations.find(m=>m.key===(side==='left'?'outbound':'inbound'))?.tick).toBe(crossing)
    expect(end.outcome).toBe('finished')
  })
}

it('separates controller contact from passing the stop sign',()=>{
  const {at,before,end,cleanFrames}=pair('worker',1,nearWorker(2.6,true),nearWorker(2.6,false))
  const hit=(s:RoadworksState)=>rapierContact(s,controllerX(s.released),map.controllerZ,'pedestrian')
  expect(hit(before)).toBe(false)
  expect(hit(at)).toBe(true)
  expect(at.released).toBe(false)
  expect(cleanFrames.find(s=>s.z<map.controllerZ+2.2)?.released).toBe(true)
  expect(end).toMatchObject({outcome:'collision',tick:at.tick})
})

it('detects an angled car intruding into the oncoming path even with its centre on the right',()=>{
  const {before,at,end,faultFrames}=pair('contact',1,leftBeforeStop(386),leftBeforeStop(385))
  const guide=roadworksGuide(faultFrames,'en')!
  const corner=guide.observations.find(m=>m.key==='corner')!
  expect(corner.tick).toBeLessThan(at.tick)
  expect(guide.describe(faultFrames[corner.tick]).message).toContain('front corner')
  expect(guide.observations.some(m=>['outbound','released'].includes(m.key))).toBe(false)
  const hit=(s:RoadworksState)=>rapierContact(s,-map.halfWidth/2,s.oncomingZ,'car')
  expect(at.x).toBeGreaterThan(0)
  expect(bodyPoint(at,-.9,-2.2).x).toBeLessThan(0)
  expect(at.speed).toBe(0)
  expect(hit(before)).toBe(false)
  expect(hit(at)).toBe(true)
  expect(end).toMatchObject({outcome:'collision',tick:at.tick})
})

it('checks the full car footprint at the leading corner of the closure',()=>{
  const {at,before,end}=pair('closed',1,moveLeft(1200),moveLeft(1201))
  const hit=pavementContact([closedLane])
  expect(hit(before)).toBe(false)
  expect(hit(at)).toBe(true)
  expect(at.x).toBeLessThan(0)
  expect(at.released).toBe(true)
  expect(end).toMatchObject({outcome:'collision',tick:at.tick})
})

it('records a late return even if the driver finishes in the correct lane',()=>{
  const {at,before,end}=pair('lane',3,returnAt(-52.5),returnAt(-53))
  expect(before.z).toBeGreaterThanOrEqual(map.restoreZ)
  expect(at.z).toBeLessThan(map.restoreZ)
  expect(at.x).toBeLessThan(0)
  expect(end.x).toBeGreaterThan(.9)
  expect(end.outcome).toBe('finished')
})

it('ends the drive when a corner crosses the outer edge of the road',()=>{
  const {at,before,end}=pair('edge',3,nearWorker(2.7,true),nearWorker(2.85,true))
  const outer=(s:RoadworksState)=>Math.max(bodyPoint(s,.9,-2.2).x,bodyPoint(s,.9,2.2).x)
  expect(outer(before)).toBeLessThanOrEqual(map.halfWidth)
  expect(outer(at)).toBeGreaterThan(map.halfWidth)
  expect(end).toMatchObject({outcome:'off-route',tick:at.tick})
})
