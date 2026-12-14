import {expect,it} from 'vitest'
import {thawContact,thawRoad} from '../src/sim/gravel-thaw'
import {newRecording,startRecording} from '../src/sim/replay'
import {ruralTour,stepRuralTour,type RuralTourState} from '../src/sim/rural-tour'
import {bodyPoint,HZ,neutral,steerToLane,type Input} from '../src/sim/vehicle'
import {eventsFor} from '../src/learning/assessment'
import {ruralPracticeGuide} from '../src/view/rural-practice-guide'
import {checkRulePair as checkDrives} from './rule-pair'

const {rules,scenarios}=ruralTour
type Road='economy'|'thaw'
type Controls=(state:RuralTourState)=>Partial<Input>
function drive(road:Road,controls:Controls) {
  const record=newRecording(ruralTour.seed,scenarios[road].id)
  let state=startRecording(record)
  if(state.world!=='rural-tour') throw Error('Expected rural practice')
  while(state.outcome==='driving') {
    const input={...neutral,...controls(state)}
    record.inputs.push(input)
    state=stepRuralTour(state,input)
  }
  return {state,record}
}
function checkRulePair(...args:Parameters<typeof checkDrives<RuralTourState>>) {
  const result=checkDrives(...args)
  const [clean,bad,rule]=args
  for(const language of ['fi','sv','en'] as const) {
    const guide=ruralPracticeGuide(result.faultFrames,language,bad.record.inputs)!
    const [{title,tick,tip}]=eventsFor(bad.state,language)
    const key=rule+'-'+tick
    expect(guide.timeline.find(m=>m.key===key)).toEqual({key,tick,label:title})
    expect(guide.describe(result.faultFrames[tick]).message).toBe(tip)
    const good=ruralPracticeGuide(result.cleanFrames,language,clean.record.inputs)!
    expect(good.timeline).toEqual(good.observations)
  }
  return result
}

const pace=(s:RuralTourState,target:number)=>({gas:s.speed<target,brake:s.speed>target+.3})
const cruise=(s:RuralTourState)=>({gas:s.speed<(s.distance<260 ? 14 : 10.6)})
const cycle=(duration:number)=>drive('economy',s=>s.tick>=60 && s.tick<60+duration ? {brake:true} : cruise(s))
const village=(brake:number)=>drive('economy',s=>s.tick<brake ? {gas:s.speed<11.3} : {gas:s.speed<10.5,brake:s.speed>10.9})
const patch=(index:number,brake:number)=>drive('thaw',s=>{
  const accelerate=index===0 || s.distance>210
  return pace(s,accelerate && s.tick<brake ? 9.5 : 4.7)
})
const speeding=(road:Road,brake:number)=>drive(road,s=>
  s.tick<(road==='economy' ? 131 : 179) ? {gas:true} : s.tick<brake ? {} :
  road==='thaw' ? pace(s,4.7) : s.speed>14 ? {brake:true} : cruise(s))
const drift=(road:Road,steer:number,until:number)=>drive(road,s=>({
  ...(road==='thaw' ? pace(s,4.7) : cruise(s)),steer:s.tick<until ? steer : steerToLane(s,2.05),
}))

it('requires a full 8 km/h loss before counting a return to the original speed',()=>{
  const {cleanFrames,faultFrames,feedback}=checkRulePair(cycle(19),cycle(19+1),'speedCycle',rules.speedCycle,4)
  const pending=faultFrames[feedback.tick-1].economy!.pending!
  const losses=cleanFrames.map(s=>s.economy!.pending).map(p=>p ? p.entrySpeed-p.brakingLow : 0)
  expect(Math.max(...losses)).toBeLessThan(8/3.6)
  expect(pending.entrySpeed-pending.brakingLow).toBeGreaterThanOrEqual(8/3.6)
  expect(faultFrames[feedback.tick-1].speed).toBeLessThan(pending.entrySpeed-1/3.6)
  expect(faultFrames[feedback.tick].speed).toBeGreaterThanOrEqual(pending.entrySpeed-1/3.6)
  expect(faultFrames.at(-1)!.economy!.cycles).toBe(1)
})

it('checks the front of the car at the village sign even for a short overshoot',()=>{
  const good=village(2277),bad=village(2277+1)
  const {faultFrames,feedback}=checkRulePair(good,bad,'limit',rules.limit,3)
  const sign=scenarios.economy.economy.sections[1]
  expect(good.state.economy!.limitEntry!.speed*3.6).toBeLessThanOrEqual(sign.limit)
  expect(bad.state.economy!.limitEntry!.tick).toBe(feedback.tick)
  expect(faultFrames[feedback.tick-1].distance+2.2).toBeLessThan(sign.at)
  expect(faultFrames[feedback.tick].distance+2.2).toBeGreaterThanOrEqual(sign.at)
  expect(faultFrames[feedback.tick].overLimitTicks).toBe(1)
  expect(Math.max(...faultFrames.map(s=>s.overLimitTicks))).toBeLessThan(HZ)
})

for(const [index,brake,mask] of [[0,1079,2],[1,2850,1]]) {
  it('isolates a late slowdown at gravel patch '+index,()=>{
    const good=patch(index,brake),bad=patch(index,brake+1)
    const {faultFrames,feedback}=checkRulePair(good,bad,'roughSpeed',rules.roughSpeed,3)
    const at=faultFrames[feedback.tick]
    expect(good.state.thaw!.entries[index].speed*3.6).toBeLessThanOrEqual(thawRoad.targetKmh)
    expect(thawContact(faultFrames[feedback.tick-1]).patch).toBeNull()
    expect(thawContact(at)).toMatchObject({patch:index,wheelMask:mask})
    expect(at.speed*3.6).toBeGreaterThan(thawRoad.targetKmh)
    expect(at.overLimitTicks).toBe(0)
    expect(bad.state.events[0].patch).toBe(index)
    expect(bad.state.outcome).toBe('finished')
  })
}

const resume=(tick:number)=>drive('economy',s=>s.tick>=60 && s.tick<80 ? {brake:true} :
  s.tick>=80 && s.tick<tick ? {} : cruise(s))

const accelerate=(entry:number,count:number)=>drive('thaw',s=>
  s.tick>=entry && s.tick<entry+count ? {gas:true} : pace(s,4.7))

it('closes the ten-second cycle window immediately after its last valid frame',()=>{
  const {cleanFrames,faultFrames,feedback}=checkRulePair(resume(497),resume(496),'speedCycle',rules.speedCycle,4)
  const pending=faultFrames[feedback.tick-1].economy!.pending!
  expect(feedback.tick-pending.startTick).toBe(10*HZ)
  expect(cleanFrames[feedback.tick].economy!.pending).not.toBeNull()
  expect(cleanFrames[feedback.tick+1].economy!.pending).toBeNull()
  expect(cleanFrames.at(-1)!.economy!.cycles).toBe(0)
})

for(const [index,start,count] of [[0,2221,57],[1,3051,60]]) {
  it('detects acceleration on gravel patch '+index+' after a slow entry',()=>{
    const clean=accelerate(start,count-1),bad=accelerate(start,count)
    const {faultFrames,feedback}=checkRulePair(clean,bad,'roughSpeed',rules.roughSpeed,3)
    const entry=bad.state.thaw!.entries[index]
    expect(clean.state.thaw!.entries[index]).toEqual(entry)
    expect(entry.speed*3.6).toBeLessThan(thawRoad.targetKmh)
    expect(feedback.tick).toBeGreaterThan(entry.tick)
    expect(faultFrames[feedback.tick-1].speed*3.6).toBeLessThanOrEqual(thawRoad.targetKmh)
    expect(faultFrames[feedback.tick].speed*3.6).toBeGreaterThan(thawRoad.targetKmh)
    expect(faultFrames[feedback.tick].thaw!.patch).toBe(index)
  })
}

function halfWidth(s:RuralTourState) {
  return Math.max(...[-2.2,2.2].map(z=>bodyPoint(s,.9,z).x-s.x))
}

for(const [road,until,left,right] of [['thaw',179,71,71],['economy',132,23,15]] as const) {
  it('checks one second of speeding on the '+road+' route',()=>{
    const {cleanFrames,faultFrames,feedback}=checkRulePair(speeding(road,until),speeding(road,until+1),'limit',rules.limit,3)
    expect(Math.max(...cleanFrames.map(s=>s.overLimitTicks))).toBe(HZ-1)
    expect(faultFrames[feedback.tick-1].overLimitTicks).toBe(HZ-1)
    expect(faultFrames[feedback.tick].overLimitTicks).toBe(HZ)
    expect(faultFrames[feedback.tick].events[0].section).toBe(0)
  })

  // On the unmarked gravel road the full vehicle must stay on the right.
  // The straight through the village uses the centre of the car.
  it('checks the centreline using the '+road+' lane rule',()=>{
    const {faultFrames,feedback}=checkRulePair(drift(road,-1,left),drift(road,-1,left+1),'lane',rules.lane,2)
    const clearance=(s:RuralTourState)=>s.x-(s.thaw ? halfWidth(s) : 0)
    expect(clearance(faultFrames[feedback.tick-1])).toBeGreaterThanOrEqual(0)
    expect(clearance(faultFrames[feedback.tick])).toBeLessThan(0)
    expect(faultFrames.at(-1)!.outcome).toBe('finished')
  })

  it('ends the '+road+' drive as the front corner leaves the road',()=>{
    const {faultFrames,feedback}=checkRulePair(drift(road,1,right),drift(road,1,right+1),'edge',rules.edge,2)
    const before=faultFrames[feedback.tick-1],at=faultFrames[feedback.tick]
    expect(before.x+halfWidth(before)).toBeLessThanOrEqual(ruralTour.map.width/2)
    expect(at.x+halfWidth(at)).toBeGreaterThan(ruralTour.map.width/2)
    expect(at.outcome).toBe('off-route')
    expect(at.tick).toBe(faultFrames.length-1)
  })
}
