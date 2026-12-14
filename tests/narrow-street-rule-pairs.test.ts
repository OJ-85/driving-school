import {beforeAll,expect,it} from 'vitest'
import {narrowRoad} from '../src/content/road-scenarios'
import {prepareCollisions,roadUserContact} from '../src/sim/collisions'
import {approachingLastCar,behindParkedRow,narrowStreet,narrowStreetSteering,shouldWaitForOncoming,startNarrowStreet,type NarrowStreetState} from '../src/sim/narrow-street'
import {advanceSession,newRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {checkRulePair} from './rule-pair'

beforeAll(prepareCollisions)

type Street=keyof typeof narrowStreet.scenarios
type Rule=keyof typeof narrowStreet.rules
type Driver=(s:NarrowStreetState,input:Input)=>void

function drive(street:Street,change?:Driver) {
  const scenario=narrowStreet.scenarios[street]
  const record=newRecording(narrowStreet.seed,scenario.id)
  let state=startNarrowStreet(record.seed,scenario)
  let started=false,indicatedReturn=false
  while(state.outcome==='driving') {
    const wait=!started && shouldWaitForOncoming(state)
    const input:Input={...neutral,brake:wait,gas:!wait,steer:wait ? 0 : narrowStreetSteering(state)}
    if(!state.movedOut) input.check=state.outMirror ? 'shoulder-left' : 'mirror-left'
    if(approachingLastCar(state)) input.check=state.backMirror ? 'shoulder-right' : 'mirror-right'
    if(!wait && !started) input.signal='left'
    if(!indicatedReturn && behindParkedRow(state)) {
      input.signal='right'
      indicatedReturn=true
    }
    change?.(state,input)
    if(input.gas) started=true
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as NarrowStreetState
  }
  return {state,record}
}

function startAt(start:number):Driver {
  return (s,input)=>{
    const moving=s.tick>=start
    input.gas=moving
    input.brake=!moving
    input.steer=moving ? narrowStreetSteering(s) : 0
    if(!s.movedOut) input.signal=s.tick===start ? 'left' : undefined
  }
}

// Pull out too soon, then brake and steer back to let the other car through.
// Resume after it passes, isolating the forced brake from a contact or near miss.
function pullBack(start:number):Driver {
  const go=startAt(start)
  return (s,input)=>{
    go(s,input)
    const t=s.tick-start
    if(t>=55 && t<220) {
      input.steer=0
      if(t<88 || (t>=168 && t<177)) input.steer=-1
      if(t>=122 && t<164) input.steer=1
    }
    if(t>=165 && t<310) {
      input.brake=true
      input.gas=false
    }
  }
}

function pair(street:Street,rule:Rule,grade:number,fault:Driver,clean?:Driver,firstWarning?:number) {
  const good=drive(street,clean),bad=drive(street,fault)
  const {faultFrames,cleanFrames,feedback}=checkRulePair(good,bad,rule,narrowStreet.rules[rule],grade,firstWarning)
  const tick=feedback.tick
  const warning=firstWarning ?? tick
  expect(faultFrames[warning].events).toMatchObject([{rule,tick:warning}])
  return {at:faultFrames[tick],before:faultFrames[tick-1],end:bad.state,cleanFrames,faultFrames,feedback}
}

for(const [street,rule,start] of [
  ['standard','yield',250],['priority','blockedPass',456],['yield','signedYield',456],
] as const) {
  it('isolates forced braking on the '+street+' street after the driver pulls back',()=>{
    const {at,before,end,faultFrames,cleanFrames}=pair(street,rule,2,pullBack(start))
    expect(before.braking).toBe(false)
    expect(at.braking).toBe(true)
    expect(at.oncomingSpeed).toBeLessThan(before.oncomingSpeed)
    expect(at.yieldingAtSign).toBeFalsy()
    expect(at.oncomingZ).toBeLessThan(at.z)
    expect(faultFrames.slice(at.tick).some(s=>s.oncomingSpeed>at.oncomingSpeed && !s.braking)).toBe(true)
    expect(end.outcome).toBe('finished')
    if(street==='priority') {
      const sign=narrowRoad.meetings.get(at.scenarioId)!.oncoming
      expect(at.oncomingZ).toBeGreaterThan(sign.z)
      expect(cleanFrames.some(s=>s.yieldingAtSign && !s.oncomingSpeed && s.oncomingZ<sign.z)).toBe(true)
    } else {
      expect(cleanFrames.some(s=>s.braking)).toBe(false)
    }
  })
}

for(const [rule,move,check,signal] of [
  ['outMirror','movedOut','mirror-left',undefined],
  ['outShoulder','movedOut','shoulder-left',undefined],
  ['outSignal','movedOut',undefined,'left'],
  ['backMirror','returning','mirror-right',undefined],
  ['backShoulder','returning','shoulder-right',undefined],
  ['backSignal','returning',undefined,'right'],
] as const) {
  it('requires '+rule+' before the manoeuvre begins',()=>{
    // These are the two lane shifts in the seed 85 priority drive. Supply
    // the other check independently so that a late mirror is the only fault.
    const transition=move==='movedOut' ? 98 : 375
    const actionAt=(tick:number):Driver=>(s,input)=>{
      if(check) {
        if(move==='movedOut' && !s.movedOut) input.check=check==='mirror-left' ? 'shoulder-left' : 'mirror-left'
        if(move==='returning' && approachingLastCar(s)) input.check=check==='mirror-right' ? 'shoulder-right' : 'mirror-right'
        if(s.tick+1===tick) input.check=check
      } else {
        if(input.signal===signal) input.signal=undefined
        if(s.tick+1===tick) input.signal=signal
      }
    }
    const {before,at,cleanFrames,end}=pair('priority',rule,3,actionAt(transition),actionAt(transition-1))
    expect(before[move]).toBe(false)
    expect(at[move]).toBe(true)
    expect(at.tick).toBe(transition)
    expect(end.outcome).toBe('finished')
    const field=check ? 'gaze' : 'signal'
    expect(at[field]).toBe(check ?? signal)
    expect(cleanFrames[transition-1][field]).toBe(check ?? signal)
  })
}

const delayTurn=(ticks:number):Driver=>(s,input)=>{if(s.tick<ticks) input.steer=0}

it('warns at entry into the parked car buffer and grades the closest frame',()=>{
  const {at,end,feedback}=pair('priority','clearance',4,delayTurn(130),delayTurn(129),182)
  expect(end.outcome).toBe('finished')
  expect(at.tick).toBe(191)
  expect(at.events[0]).toMatchObject({parkedIndex:0,tick:182})
  expect(end.events[0].closePass!.gap).toBeCloseTo(0.743,3)
  expect(feedback.title).toContain('1. pysäköity auto')
  expect(feedback.tip).toContain('74 cm')
})

for(const [street,start] of [['standard',308],['priority',514],['yield',514]] as const) {
  it('distinguishes a close meeting from a safe pass one tick later on '+street,()=>{
    const {at,end,feedback}=pair(street,'meetingSpace',3,startAt(start),startAt(start+1))
    expect(end.outcome).toBe('finished')
    expect(at.braking).toBe(false)
    const gap=end.events[0].closePass!
    expect(gap.gap).toBeGreaterThan(0.47)
    expect(gap.gap).toBeLessThan(narrowStreet.map.meetingClearance)
    expect(gap.otherSpeedKmh).toBeCloseTo(at.oncomingSpeed*3.6)
    expect(feedback.tip).toContain(Math.round(gap.gap*100)+' cm')
  })
}

it('moves the replay marker from the first warning to the closest meeting',()=>{
  const {at,end,feedback}=pair('standard','meetingSpace',3,startAt(275),startAt(309),460)
  expect(at.tick).toBe(476)
  expect(at.events[0].tick).toBe(460)
  expect(end.events[0].closePass!.gap).toBeCloseTo(0.087,3)
  expect(feedback.tip).toContain('9 cm')
})

it('ends at first contact with the first parked car',()=>{
  const {at,before,end}=pair('priority','parked',1,delayTurn(150),delayTurn(129))
  const {x,z}=narrowRoad.parked[0]
  expect(roadUserContact(before,x,z,'car',2)).toBe(false)
  expect(roadUserContact(at,x,z,'car',2)).toBe(true)
  expect(end).toMatchObject({outcome:'collision',tick:at.tick,events:[{parkedIndex:0}]})
})

const stayLeft:Driver=(s,input)=>{if(s.z<narrowStreet.map.parkedZ.at(-1)!) input.steer=0}

it('identifies the stopped oncoming car when the driver stays left after the row',()=>{
  const {at,before,end}=pair('priority','oncoming',1,stayLeft)
  expect(at.yieldingAtSign).toBe(true)
  expect(at.oncomingSpeed).toBe(0)
  expect(roadUserContact(before,before.oncomingX,before.oncomingZ,'car',2)).toBe(false)
  expect(roadUserContact(at,at.oncomingX,at.oncomingZ,'car',2)).toBe(true)
  expect(end).toMatchObject({outcome:'collision',tick:at.tick})
})

it('requires a return to the right by the finish once the other car has passed',()=>{
  const {at,before,end}=pair('standard','return',3,stayLeft)
  expect(before.z).toBeGreaterThan(narrowStreet.triggers.finishZ)
  expect(at.z).toBeLessThanOrEqual(narrowStreet.triggers.finishZ)
  expect(at.x).toBeLessThan(0)
  expect(end).toMatchObject({outcome:'off-route',tick:at.tick,returning:false})
})

it('detects the front corner crossing the edge before reaching the row',()=>{
  const {at,before,end}=pair('priority','edge',2,(_,input)=>{input.steer=1})
  const corner=(s:NarrowStreetState)=>s.x+0.9*Math.cos(s.heading)+2.2*Math.sin(s.heading)
  expect(corner(before)).toBeLessThanOrEqual(narrowStreet.map.roadHalfWidth)
  expect(corner(at)).toBeGreaterThan(narrowStreet.map.roadHalfWidth)
  expect(end).toMatchObject({outcome:'off-route',tick:at.tick})
})
