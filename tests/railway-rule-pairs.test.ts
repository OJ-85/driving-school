import {beforeAll,expect,it} from 'vitest'
import {assess} from '../src/learning/assessment'
import {prepareCollisions,roadUserContact} from '../src/sim/collisions'
import {railway,trainBody,trainPhase,type RailwayState} from '../src/sim/railway'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {bodyPoint,HZ,neutral,steerToLane,type Input} from '../src/sim/vehicle'
import {railwayGuide} from '../src/view/railway-guide'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)
const {map,rules,triggers}=railway
type Driver=(s:RailwayState,input:Input)=>void

function drive(seed:number,train:boolean,change?:Driver) {
  const scenario=train ? railway.scenarios.train : railway.scenarios.clear
  const record=newRecording(seed,scenario.id)
  let state=startRecording(record) as RailwayState
  while(state.outcome==='driving') {
    const input:Input={...neutral,gas:true}
    if(state.z<37) input.look=state.tick%60<30 ? -1 : 1
    change?.(state,input)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as RailwayState
  }
  return {state,record}
}

const brakeUntil=(release:number,from=35):Driver=>(s,i)=>{
  if(s.z<from && s.tick<release) {
    i.brake=true
    i.gas=false
  }
}

function pair(rule:keyof typeof rules,grade:number,clean:Driver,fault:Driver,train=false,seed=railway.seed) {
  const good=drive(seed,train,clean),bad=drive(seed,train,fault)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(good,bad,rule,rules[rule],grade)
  const tick=feedback.tick
  expect(feedback.lawCheckedOn).toBe(rule==='edge' ? undefined : '2026-12-19')
  expect(faultFrames[tick].events).toEqual(bad.state.events)
  expect(assess(bad.state).suggestion).toBe(bad.state.scenarioId)
  return {at:faultFrames[tick],before:faultFrames[tick-1],end:bad.state,cleanFrames,faultFrames}
}

const nose=(s:RailwayState)=>bodyPoint(s,0,-2.2).z
const entry=(frames:RailwayState[])=>frames.find(s=>nose(s)<=map.deckHalfWidth)!
const tail=(s:RailwayState)=>s.train!.direction*s.train!.x-trainBody.y
const contact=(s:RailwayState)=>roadUserContact(s,s.train!.x,0,'train',2,Math.PI/2)

for(const seed of [85,86]) {
  it('distinguishes entering just before and just after the train clears the whole road, seed '+seed,()=>{
    const {at,before,end,cleanFrames,faultFrames}=pair('yield',1,brakeUntil(646),brakeUntil(645),true,seed)
    expect(at.train!.direction).toBe(seed===85 ? 1 : -1)
    expect(nose(before)).toBeGreaterThan(map.deckHalfWidth)
    expect(nose(at)).toBeLessThanOrEqual(map.deckHalfWidth)
    expect(trainPhase(at.train)).toBe('on-road')
    expect(tail(at)).toBeLessThanOrEqual(map.halfWidth)
    expect(end.outcome).toBe('finished')
    const clear=entry(cleanFrames)
    expect(tail(cleanFrames[clear.tick-1])).toBeLessThanOrEqual(map.halfWidth)
    expect(tail(clear)).toBeGreaterThan(map.halfWidth)
    const good=railwayGuide(cleanFrames,'en')!,bad=railwayGuide(faultFrames,'en')!
    expect(good.observations.find(m=>m.key==='cleared')?.tick).toBe(clear.tick)
    expect(good.observations.find(m=>m.key==='entry')?.tick).toBe(clear.tick)
    expect(bad.timeline.find(m=>m.key==='yield')?.tick).toBe(at.tick)
    expect(bad.describe(at).label).toContain(seed===85 ? 'From the left' : 'From the right')
    expect(bad.describe(at).message).toContain(assess(end,'en').events[0].tip)
    expect(good.describe(clear).label).toBe('Track clear')
  })

  it('keeps the first failure to yield and the later train impact as separate events, seed '+seed,()=>{
    const good=drive(seed,true,brakeUntil(855))
    const bad=drive(seed,true)
    const clean=replayDrive(good),frames=replayDrive(bad)
    expect(clean[0]).toEqual(frames[0])
    expect(good.state).toMatchObject({outcome:'finished',events:[]})
    expect(clean.some(s=>s.speed===0 && trainPhase(s.train)==='on-road')).toBe(true)
    const tick=bad.state.tick,first=entry(frames).tick
    expect(first).toBeLessThan(tick)
    expect(bad.state).toMatchObject({outcome:'collision',eventTick:first,events:[
      {tick:first,rule:'yield'},{tick,rule:'contact'},
    ]})
    expect(frames[first-1].events).toEqual([])
    expect(frames[tick-1].events).toEqual([{tick:first,rule:'yield'}])
    expect(contact(frames[tick-1])).toBe(false)
    expect(contact(frames[tick])).toBe(true)
    const guide=railwayGuide(frames,'fi')!
    expect(guide.observations.some(m=>m.key==='cleared' || m.key==='exit')).toBe(false)
    expect(guide.timeline.find(m=>m.key==='contact')?.tick).toBe(tick)
    expect(guide.describe(bad.state).message).toBe(rules.contact.tip)
    const result=assess(bad.state)
    expect(result.weakest).toMatchObject({area:rules.contact.area,grade:1})
    expect(result.events).toMatchObject([
      {tick:first,title:rules.yield.title,tip:rules.yield.tip},
      {tick,title:rules.contact.title,tip:rules.contact.tip,severity:rules.contact.severity,section:rules.contact.section},
    ])
  })
}

// Hold a single glance for one tick on each side so a later input cannot
// silently refresh the first observation during the wait for the train.
function glance(side:-1|1,when:number,wait=false):Driver {
  const stop=brakeUntil(855)
  return (s,input)=>{
    if(wait) stop(s,input)
    const tick=s.tick+1
    input.look=tick===when ? side : tick===(wait ? 1000 : 570) ? (side===1 ? -1 : 1) : 0
  }
}

for(const [direction,side,field] of [['left',-1,'leftTick'],['right',1,'rightTick']] as const) {
  it('only credits the '+direction+' glance once the nose reaches the observation zone',()=>{
    const {at,cleanFrames,faultFrames}=pair('look',3,glance(side,508),glance(side,507))
    expect(nose(faultFrames[507])).toBeGreaterThan(triggers.observationDistance)
    expect(nose(cleanFrames[508])).toBeLessThanOrEqual(triggers.observationDistance)
    expect(faultFrames[507].gaze).toBe(direction)
    expect(at[field]).toBeNull()
    expect(cleanFrames[at.tick][field]).toBe(508)
    const clean=railwayGuide(cleanFrames,'en')!,fault=railwayGuide(faultFrames,'en')!
    expect(clean.observations.find(m=>m.key==='window')?.tick).toBe(508)
    expect(clean.checks.find(c=>c.key==='check-'+direction)).toMatchObject({status:'valid',tick:508})
    expect(fault.checks.find(c=>c.key==='check-'+direction)).toMatchObject({status:'early',tick:507})
    const {message,reading}=fault.describe(at)
    expect(reading).toContain(triggers.observationDistance+' m')
    expect(message).not.toContain(triggers.observationDistance+' m')
  })

  it('requires the '+direction+' glance before entering the deck',()=>{
    const {at,before,cleanFrames,faultFrames}=pair('look',3,glance(side,625),glance(side,626))
    expect(nose(before)).toBeGreaterThan(map.deckHalfWidth)
    expect(nose(at)).toBeLessThanOrEqual(map.deckHalfWidth)
    expect(at.gaze).toBe(direction)
    expect(at[field]).toBeNull()
    expect(cleanFrames[at.tick][field]).toBe(at.tick-1)
    const guide=railwayGuide(faultFrames,'sv')!
    expect(guide.checks.find(c=>c.key==='check-'+direction)).toMatchObject({status:'late',tick:626})
    expect(guide.describe(at).reading).toContain('För sent')
  })

  it('accepts a '+direction+' glance exactly six seconds old and rejects one tick older after waiting',()=>{
    const {at,cleanFrames,faultFrames}=pair('look',3,glance(side,699,true),glance(side,698,true),true)
    expect(trainPhase(at.train)).toBe('clear')
    expect(at.tick-at[field]!).toBe(triggers.observationSeconds*HZ+1)
    expect(at.tick-cleanFrames[at.tick][field]!).toBe(triggers.observationSeconds*HZ)
    const good=railwayGuide(cleanFrames,'fi')!,bad=railwayGuide(faultFrames,'fi')!
    expect(good.checks.every(c=>c.status==='valid')).toBe(true)
    expect(bad.checks.find(c=>c.key==='check-'+direction)).toMatchObject({status:'expired',tick:698})
    expect(bad.describe(faultFrames[698]).reading).toContain('Vanhentunut')
  })
}

it('keeps missing checks untimed and avoids invented train events on a clear track',()=>{
  const frames=replayDrive(drive(85,false,(_,input)=>{input.look=0}))
  const guide=railwayGuide(frames,'en')!
  expect(guide.checks.map(c=>c.status)).toEqual(['missing','missing'])
  expect(guide.checks.every(c=>c.tick===undefined)).toBe(true)
  expect(guide.observations.map(m=>m.key)).toEqual(['window','entry','exit'])
  expect(railwayGuide(frames.slice(0,600),'en')!.checks).toEqual([])
})

it('separates stopping before the track from stopping on it one brake tick later',()=>{
  const {at,before,end,cleanFrames,faultFrames}=pair('stopped',2,brakeUntil(800,24.9),brakeUntil(800,24.8))
  expect(faultFrames.findIndex(s=>s.brake>0)).toBe(cleanFrames.findIndex(s=>s.brake>0)+1)
  expect(nose(cleanFrames.find(s=>s.speed===0)!)).toBeGreaterThan(map.deckHalfWidth)
  expect(before.speed).toBeGreaterThan(0)
  expect(at.speed).toBe(0)
  expect(nose(at)).toBeLessThan(map.deckHalfWidth)
  expect(end.outcome).toBe('finished')
})

const steerTowards=(x:number):Driver=>(s,i)=>{i.steer=steerToLane(s,s.z>60 ? x : railway.spawn.x)}

it('records crossing the centre line even after the driver recovers',()=>{
  const {before,at,end}=pair('lane',3,steerTowards(.3),steerTowards(.2))
  expect(before.x).toBeGreaterThanOrEqual(0)
  expect(at.x).toBeLessThan(0)
  expect(end.x).toBeGreaterThan(0)
  expect(end.outcome).toBe('finished')
})

it('ends the drive when the front right corner goes off the road',()=>{
  const {before,at,end}=pair('edge',3,steerTowards(2.4),steerTowards(2.5))
  expect(bodyPoint(before,.9,-2.2).x).toBeLessThanOrEqual(map.halfWidth)
  expect(bodyPoint(at,.9,-2.2).x).toBeGreaterThan(map.halfWidth)
  expect(end).toMatchObject({outcome:'off-route',tick:at.tick})
})
