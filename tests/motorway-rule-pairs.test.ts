import {beforeAll,expect,it} from 'vitest'
import {eventsFor} from '../src/learning/assessment'
import {motorwayGuide} from '../src/view/motorway-guide'
import {motorway,onMotorway} from '../src/content/motorway-road'
import {prepareCollisions,rapierContact} from '../src/sim/collisions'
import {motorwayLimit,type MotorwayState} from '../src/sim/motorway'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {bodyPoint,HZ,type Input} from '../src/sim/vehicle'
import {motorwayInput} from './motorway-driver'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)
const {map,triggers,rules,scenarios}=motorway
type Scenario=keyof typeof scenarios
type Change=(s:MotorwayState,i:Input)=>void

function drive(change?:Change,key:Scenario='koivula',merge=380) {
  const record=newRecording(motorway.seed,scenarios[key].id)
  let state=startRecording(record) as MotorwayState
  while(state.outcome==='driving') {
    const i=motorwayInput(state,key==='summer' ? 33 : 23,merge)
    change?.(state,i)
    record.inputs.push(i)
    state=advanceSession(state,i,record.version) as MotorwayState
  }
  return {state,record}
}

function pair(rule:keyof typeof rules,grade:number,good:ReturnType<typeof drive>,bad:ReturnType<typeof drive>) {
  const {cleanFrames,faultFrames,feedback}=checkRulePair(good,bad,rule,rules[rule],grade)
  const {tick}=feedback
  expect(feedback.lawCheckedOn).toBe(rule==='route' ? undefined : rule==='speed' ? '2026-12-04' : '2026-12-19')
  expect(faultFrames[tick].events).toEqual(bad.state.events)
  for(const lang of ['fi','sv','en'] as const) {
    const guide=motorwayGuide(faultFrames,lang,bad.record.inputs)!
    const event=eventsFor(bad.state,lang)[0]
    expect(guide.timeline.find(m=>m.key===rule)).toMatchObject({tick,label:event.title})
    expect(guide.describe(faultFrames[tick]).message).toBe(event.tip)
    expect(guide.timeline.map(m=>m.tick)).toEqual(guide.timeline.map(m=>m.tick).sort((a,b)=>a-b))
  }
  return {cleanFrames,faultFrames,cleanInputs:good.record.inputs,faultInputs:bad.record.inputs,at:faultFrames[tick],before:faultFrames[tick-1],end:bad.state}
}

// Match the recorded steering exactly while varying a single observation or signal.
for(const [side,phase,finish,look,signal] of [
  ['left','merging','mergedAt','mergeLook','mergeSignal'],
  ['right','leaving','exitAt','exitLook','exitSignal'],
] as const) {
  let good:ReturnType<typeof drive>,first:number,last:number
  beforeAll(()=>{
    good=drive()
    first=replayDrive(good).find(f=>f.phase===phase)!.tick
    last=good.state[finish]!
  })
  for(const kind of ['mirror','shoulder'] as const) {
    const check=`${kind}-${side}` as const
    function observe(at:number) {
      return drive((s,i)=>{
        if(i.check===check) i.check=undefined
        if(s.tick+1===at) i.check=check
      })
    }
    it('counts the oldest valid '+check+' but rejects one tick earlier',()=>{
      const oldest=first-triggers.checkSeconds*HZ
      const {at,before,cleanFrames,faultFrames,cleanInputs,faultInputs}=pair(look,3,observe(oldest),observe(oldest-1))
      expect(motorwayGuide(cleanFrames,'fi',cleanInputs)!.checks.find(c=>c.tick===oldest)?.status).toBe('valid')
      expect(motorwayGuide(faultFrames,'sv',faultInputs)!.checks.find(c=>c.tick===oldest-1)?.status).toBe('expired')
      const field=kind==='mirror' ? 'mirrorAt' : 'shoulderAt'
      expect(cleanFrames[first-1][field]).toBe(oldest)
      expect(before[field]).toBe(oldest-1)
      expect(at).toMatchObject({tick:first,phase})
    })
    it('requires '+check+' before the car starts crossing',()=>{
      const {at,before,faultFrames,faultInputs}=pair(look,3,observe(first-1),observe(first))
      expect(motorwayGuide(faultFrames,'en',faultInputs)!.checks.find(c=>c.tick===first)?.status).toBe('late')
      expect(before[kind==='mirror' ? 'mirrorAt' : 'shoulderAt']).toBeNull()
      expect(at).toMatchObject({tick:first,phase,gaze:check})
    })
  }
  it('requires the '+side+' indicator before the first corner crosses',()=>{
    const start=(tick:number)=>drive((s,i)=>{
      i.steer=good.record.inputs[s.tick].steer
      if(i.signal===side) i.signal=undefined
      if(s.tick+1===tick) i.signal=side
    })
    const {at,before,cleanFrames}=pair(signal,3,start(first-1),start(first))
    expect(cleanFrames[first-1].signal).toBe(side)
    expect(before.signal).not.toBe(side)
    expect(at).toMatchObject({tick:first,phase,signal:side,x:cleanFrames[first].x})
  })
  it('requires the '+side+' indicator until the last corner clears',()=>{
    const {before,at,cleanFrames}=pair(signal,3,good,drive((s,i)=>{if(s.tick+1===last)i.signal='off'}))
    expect(before.signal).toBe(side)
    expect(before.phase).toBe(phase)
    expect(at.tick).toBe(last)
    expect(at[finish]).toBe(last)
    expect(cleanFrames[last].signal).toBe(side)
    expect(at.signal).toBe('off')
  })
}

it('grades a missed exit at the split, separate from leaving the pavement',()=>{
  const {before,at}=pair('missedExit',3,drive(),drive((s,i)=>{if(i.signal==='right') i.signal=undefined}))
  expect(before.z).toBeGreaterThan(map.splitZ)
  expect(at.z).toBeLessThanOrEqual(map.splitZ)
  expect(at).toMatchObject({phase:'main',outcome:'off-route'})
})

it('ends the drive as soon as a corner leaves the entry lane',()=>{
  const {before,at}=pair('route',2,drive(),drive((s,i)=>{i.steer=1}))
  function onRoad(s:MotorwayState) {
    return [-.9,.9].every(x=>[-2.2,2.2].every(z=>{
      const corner=bodyPoint(s,x,z)
      return onMotorway(corner.x,corner.z)
    }))
  }
  expect(onRoad(before)).toBe(true)
  expect(onRoad(at)).toBe(false)
  expect(at.outcome).toBe('off-route')
})

it('grades reversing on the first backwards movement after selecting R',()=>{
  const {before,at}=pair('reverse',1,drive(),drive((s,i)=>{
    i.brake=s.gear!=='R'
    if(s.speed===0 && i.brake) i.selectGear='R'
    i.gas=s.gear==='R'
  }))
  expect(before.gear).toBe('R')
  expect(Math.abs(before.speed)).toBe(0)
  expect(at.speed).toBeLessThan(0)
  expect(at.outcome).toBe('danger')
})

it('records a forced slowdown even when the merging car accelerates clear',()=>{
  const accelerate:Change=(s,i)=>{if(s.phase!=='exit') i.gas=s.speed<23}
  const {before,at,end,faultFrames,faultInputs}=pair('yield',2,drive(),drive(accelerate,'koivula',50))
  const guide=motorwayGuide(faultFrames,'en',faultInputs)!
  expect(guide.describe(before).reading).not.toContain('Braking')
  expect(guide.describe(at).reading).toMatch(/Gap to car behind.*Braking/)
  const follower=at.traffic[1]
  expect(before.traffic[1].braking).toBe(false)
  expect(follower.braking).toBe(true)
  expect(follower.speed).toBeLessThan(before.traffic[1].speed)
  expect(follower.z).toBeGreaterThan(at.z+4.4)
  expect(at.phase).toBe('merging')
  expect(end.outcome).toBe('finished')
})

it('isolates side contact from forcing the approaching driver to brake',()=>{
  const {before,at,end}=pair('contact',1,drive(),drive(undefined,'koivula',66))
  const hit=(s:MotorwayState)=>rapierContact(s,s.traffic[1].x,s.traffic[1].z,'car')
  expect(hit(before)).toBe(false)
  expect(hit(at)).toBe(true)
  expect(end).toMatchObject({outcome:'collision',tick:at.tick})
})

it('distinguishes 29 and 30 ticks below the following-distance target after joining',()=>{
  const {before,at,cleanFrames,end,faultFrames,faultInputs}=pair('gap',3,drive(undefined,'koivula',205),drive(undefined,'koivula',204))
  const guide=motorwayGuide(faultFrames,'en',faultInputs)!
  expect(Math.max(...cleanFrames.map(s=>s.followingTicks))).toBe(HZ/2-1)
  expect(before.followingTicks).toBe(HZ/2-1)
  expect(at.followingTicks).toBe(HZ/2)
  const front=Math.min(bodyPoint(at,-.9,-2.2).z,bodyPoint(at,.9,-2.2).z)
  const gap=front-at.traffic[1].z-2.2
  expect(guide.describe(at).reading).toContain('Gap to car ahead · '+gap.toLocaleString('en',{maximumFractionDigits:1})+'\u00a0m')
  expect(gap).toBeGreaterThan(0)
  expect(gap).toBeLessThan(at.speed*Math.cos(at.heading)*triggers.followingSeconds)
  expect(end.outcome).toBe('finished')
})

// The speed rule requires a continuous second over the currently posted limit.
// Vary when braking begins by one tick, allowing for the simulated pedal lag.
function slowAt(scenario:Scenario,zone:'main'|'exit',tick:number) {
  return drive((s,i)=>{
    if(s.phase!==zone) return
    const target=zone==='exit' ? 17.5 : scenario==='winter' ? 23 : 34
    i.gas=s.tick<tick && s.speed<target
    i.brake=s.tick<tick ? s.speed>target+.3 : s.speed>(zone==='exit' ? 15.7 : 21)
  },scenario)
}

for(const [scenario,zone,limit,cutoff] of [
  ['koivula','main',100,779],
  ['winter','main',80,997],
  ['summer','main',120,944],
  ['koivula','exit',60,2095],
] as const) {
  it('grades one full second above the '+limit+' km/h limit',()=>{
    const {at,before,cleanFrames,faultFrames,end}=pair('speed',3,slowAt(scenario,zone,cutoff-1),slowAt(scenario,zone,cutoff))
    expect(Math.max(...cleanFrames.map(s=>s.speedTicks))).toBe(HZ-1)
    expect(before.speedTicks).toBe(HZ-1)
    expect(at.speedTicks).toBe(HZ)
    expect(at.phase).toBe(zone)
    expect(motorwayLimit(at)).toBe(limit)
    expect(at.speed*3.6).toBeGreaterThan(limit)
    expect(end.outcome).toBe('finished')
    if(scenario==='winter' || zone==='exit') {
      const prior=faultFrames[at.tick-HZ]
      expect(motorwayLimit(prior)).toBe(100)
      expect(prior.speed*3.6).toBeGreaterThan(limit)
      expect(prior.speedTicks).toBe(0)
      expect(motorwayLimit(faultFrames[prior.tick+1])).toBe(limit)
    }
  })
}
