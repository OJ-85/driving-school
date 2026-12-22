import {beforeAll,expect,it} from 'vitest'
import {collisionEngine,prepareCollisions} from '../src/sim/collisions'
import {busLaneStage,changeSteering,laneChange,type LaneChangeState} from '../src/sim/lane-change'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {HZ,neutral,steerToLane,type Input} from '../src/sim/vehicle'
import {assess,severityGrades} from '../src/learning/assessment'
import {laneChangeGuide} from '../src/view/lane-change-guide'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)

type Route=keyof typeof laneChange.scenarios
type Rule=keyof typeof laneChange.rules
type Driver=(s:LaneChangeState,input:Input)=>void

function drive(route:Route,wait:number,adjust?:Driver) {
  const record=newRecording(laneChange.seed,laneChange.scenarios[route].id)
  let state=startRecording(record)
  if(state.world!=='lane-change') throw Error('Expected lane change')
  while(state.outcome==='driving') {
    const input:Input={...neutral,gas:state.tick>=wait,steer:state.tick>=wait ? changeSteering(state) : 0}
    if(state.tick===Math.max(0,wait-42)) input.signal=state.target
    if(state.tick===Math.max(1,wait-30)) input.check=`mirror-${state.target}`
    if(state.tick===Math.max(2,wait-15)) input.check=`shoulder-${state.target}`
    adjust?.(state,input)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as LaneChangeState
  }
  return {state,record}
}

const grades:Record<Rule,number>={
  mirror:3,shoulder:3,signal:3,rear:2,front:3,contact:1,nearMiss:1,kerb:2,missed:3,
  reserved:3,order:3,slot:3,followerNearMiss:1,
  ambulanceBraked:2,ambulanceContact:1,ambulanceNearMiss:1,noPass:3,
}
const delay:Record<Route,number>={left:300,right:300,busLane:300,zipper:300,rearAmbulance:195}
function clean(route:Route) {
  return drive(route,delay[route],(s,input)=>{
    if(s.zipper && s.speed>=6.8) input.gas=false
  })
}

function pair(route:Route,key:Rule,bad:ReturnType<typeof drive>,good=clean(route)) {
  const outcome=['contact','ambulanceContact','kerb'].includes(key) ? 'collision' :
    ['missed','reserved'].includes(key) ? 'off-route' : 'finished'
  expect(bad.state.outcome).toBe(outcome)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(good,bad,key,laneChange.rules[key],grades[key])
  expect(feedback.lawCheckedOn).toBe(['nearMiss','followerNearMiss','ambulanceNearMiss','kerb','missed'].includes(key) ? undefined : '2026-12-19')
  const tick=feedback.tick
  if(!bad.state.events[0].closePass) expect(faultFrames[tick].events).toEqual([{tick,rule:key}])
  const guide=laneChangeGuide(faultFrames,'fi')!
  expect(guide.timeline.some(m=>m.tick===tick && m.view==='above')).toBe(true)
  expect(guide.describe(faultFrames[tick]).message).toContain(feedback.tip)
  return {at:faultFrames[tick],before:faultFrames[tick-1],end:bad.state,cleanFrames,feedback,guide}
}

for(const side of ['left','right'] as const) {
  it.each(['mirror','shoulder','signal'] as const)('rejects the opposite %s on a '+side+' change',key=>{
    const other=side==='left' ? 'right' : 'left'
    const bad=drive(side,delay[side],(_,input)=>{
      if(key==='signal' && input.signal) input.signal=other
      if(key==='mirror' && input.check==='mirror-'+side) input.check=`mirror-${other}`
      if(key==='shoulder' && input.check==='shoulder-'+side) input.check=`shoulder-${other}`
    })
    const {at,before,guide}=pair(side,key,bad)
    expect(guide.checks.find(m=>m.key==='missing-'+key+'-1')).toMatchObject({missing:'Puuttui'})
    expect(before.phase).toBe('approach')
    expect(at.phase).toBe('changing')
    if(key==='signal') expect(at.signal).toBe(other)
    else expect(at[key==='mirror' ? 'mirrorTick' : 'shoulderTick']).toBeNull()
  })

  it.each(['mirror','shoulder','signal'] as const)('checks the %s limit to one tick on a '+side+' change',key=>{
    let starts=0
    drive(side,delay[side],s=>{if(!starts && s.phase==='changing') starts=s.tick})
    function timed(age:number) {
      return drive(side,delay[side],(s,input)=>{
        if(key==='signal') {
          delete input.signal
          if(s.tick+1===starts-age) input.signal=side
        } else {
          if(input.check?.startsWith(key)) delete input.check
          if(s.tick+1===starts-age) input.check=`${key}-${side}`
        }
      })
    }
    const limit=key==='signal' ? HZ/2 : HZ*5
    const {at,cleanFrames,guide}=pair(side,key,timed(key==='signal' ? limit-1 : limit+1),timed(limit))
    const marker=key+'-1'
    const clean=laneChangeGuide(cleanFrames,'fi')!
    const check=clean.checks.find(m=>m.key===marker)!
    expect(check).toMatchObject({tick:starts-limit,view:'driver'})
    expect(check.label).not.toContain('Liian')
    expect(guide.checks.find(m=>m.key===marker)?.label).toContain(key==='signal'?'Liian myöhään':'Liian aikaisin')
    expect(guide.timeline.find(m=>m.key.startsWith('start-'))?.tick).toBe(starts)
    expect(at.tick).toBe(starts)
    expect(cleanFrames[starts-1].phase).toBe('approach')
    expect(cleanFrames[starts].phase).toBe('changing')
  })

  it('keeps the '+side+' signal on through the change',()=>{
    const bad=drive(side,delay[side],(s,input)=>{
      if(s.phase==='changing' && s.signal===side) input.signal='off'
    })
    const {at,before,cleanFrames}=pair(side,'signal',bad)
    expect(before.phase).toBe('changing')
    expect(before.signal).toBe(side)
    expect(at.signal).toBe('off')
    expect(cleanFrames[at.tick].signal).toBe(side)
  })

  it('separates a short forward gap from contact on the '+side,()=>{
    const {at}=pair(side,'front',drive(side,115))
    expect(at.z).toBeGreaterThan(at.trafficZ)
    expect(at.trafficBraking).toBe(false)
    const collision=pair(side,'contact',drive(side,35))
    expect(collision.before.outcome).toBe('driving')
    expect(collision.at).toEqual(collision.end)
  })
}

it('records the following driver braking even if the learner returns and retries safely',()=>{
  const bad=drive('left',29,(s,input)=>{
    input.analog=true
    input.gas=s.tick<60 || s.tick>=300
    input.brake=s.tick>=60 && s.tick<100
    if(s.tick>=29 && s.tick<52) input.steer=-1
    else if(s.tick>=52 && s.tick<300) input.steer=steerToLane(s,1.3)
    if(s.tick===260) input.signal='left'
    if(s.tick===270) input.check='mirror-left'
    if(s.tick===280) input.check='shoulder-left'
  })
  const {at,before,end}=pair('left','rear',bad)
  expect(before.trafficBraking).toBe(false)
  expect(at.trafficBraking).toBe(true)
  expect(at.trafficSpeed).toBeLessThan(before.trafficSpeed)
  expect(end.phase).toBe('settled')
})

it('keeps the original and repeated checks separate after abandoning a change',()=>{
  const run=drive('left',500,(s,input)=>{
    if(s.tick===190) input.signal='left'
    if(s.tick===198 || s.tick===199) input.check='mirror-left'
    if(s.tick===210) input.check='mirror-left'
    if(s.tick===220) input.check='shoulder-left'
    if(s.tick>=240 && s.tick<500) input.steer=s.tick<254?-1:steerToLane(s,1.9)
    if(s.tick===440) input.signal='off'
  })
  const frames=replayDrive(run)
  const guide=laneChangeGuide(frames,'en')!
  const starts=guide.timeline.filter(m=>m.key.startsWith('start-'))
  expect(starts).toHaveLength(2)
  const returned=guide.timeline.find(m=>m.key.startsWith('abort-'))!
  expect(returned.tick).toBeGreaterThan(starts[0].tick)
  expect(returned.tick).toBeLessThan(starts[1].tick)
  expect(guide.checks.filter(m=>m.key.startsWith('firstMirror-'))).toMatchObject([{key:'firstMirror-1',tick:199}])
  expect(guide.checks.find(m=>m.key==='mirror-1')).toMatchObject({tick:211})
  expect(guide.checks.find(m=>m.key==='mirror-2')).toMatchObject({tick:471})
  expect(guide.checks.find(m=>m.key==='signal-2')).toMatchObject({tick:459})
})

it.each(['left','right','rearAmbulance','busLane','zipper'] as const)('shows the recorded %s manoeuvre and the correct traffic',route=>{
  const frames=replayDrive(clean(route))
  const settled=frames.find(f=>f.phase==='settled')!
  for(const language of ['fi','en','sv'] as const) {
    const guide=laneChangeGuide(frames,language)!
    expect(guide.checks).toHaveLength(3)
    expect(guide.timeline.find(m=>m.key.startsWith('settled-'))?.tick).toBe(settled.tick)
    expect(guide.describe(settled).reading.split('\n')).toHaveLength(settled.zipper || settled.rearAmbulance?3:2)
    if(route==='rearAmbulance') expect(guide.timeline.find(m=>m.key.startsWith('passed-'))?.tick).toBe(frames.at(-1)!.rearAmbulance!.passedAt)
    if(route==='busLane') {
      for(const stage of ['active','after']) expect(guide.timeline.find(m=>m.key.startsWith('bus-'+stage))?.tick)
        .toBe(frames.find(f=>busLaneStage(f)===stage)!.tick)
    }
    if(route==='zipper') expect(guide.timeline.some(m=>m.label==='E30')).toBe(true)
  }
})

const straight:Driver=(_,input)=>{input.gas=true;input.steer=0}
it('detects the wrong lane at the finish without an impact',()=>{
  const {at,before}=pair('right','missed',drive('right',300,straight))
  expect(before.z).toBeGreaterThan(laneChange.triggers.finishZ)
  expect(at.z).toBeLessThanOrEqual(laneChange.triggers.finishZ)
})

it('dates bus lane entry at the first overlap and retains the finding after the end sign',()=>{
  const {before,at,end}=pair('busLane','reserved',drive('busLane',300,straight))
  expect(busLaneStage(before)).toBe('before')
  expect(busLaneStage(at)).toBe('active')
  expect(busLaneStage(end)).toBe('after')
})

it('detects the taper kerb when the learner stays in the closing lane',()=>{
  const {at,end}=pair('zipper','kerb',drive('zipper',300,straight))
  expect(at.phase).toBe('approach')
  expect(at).toEqual(end)
})

it('distinguishes cutting ahead of the lead car from taking the open slot',()=>{
  const {at,cleanFrames}=pair('zipper','order',drive('zipper',225,(_,input)=>{input.gas=true}))
  expect(at.z).toBeLessThan(at.trafficZ)
  const merged=cleanFrames.find(s=>s.phase==='settled')!
  expect(merged.z).toBeGreaterThan(merged.trafficZ+4.4)
  expect(merged.z).toBeLessThan(merged.zipper!.followerZ-4.4)
})

// The follower automatically opens a gap. For these stress cases only, back up
// in the closing lane, stop, then drive past the follower again. No pose edits.
function reapproach(reverseUntil:number,passWide:boolean) {
  const start=reverseUntil+40
  return drive('zipper',start,(s,input)=>{
    const gear=s.tick<reverseUntil ? 'R' : 'D'
    input.brake=s.gear!==gear
    input.gas=!input.brake
    if(input.brake) input.selectGear=gear
    if(passWide && s.tick>=start && s.tick<start+350) input.steer=steerToLane(s,0.2)
  })
}

it('checks the gap to the second zipper car independently of queue order',()=>{
  const {at,before}=pair('zipper','slot',reapproach(350,false))
  expect(at.z).toBeGreaterThan(at.trafficZ)
  const rear=at.z+2.2*Math.abs(Math.cos(at.heading))+0.9*Math.abs(Math.sin(at.heading))
  const gap=before.zipper!.followerZ-2.2-rear
  expect(gap).toBeGreaterThanOrEqual(0)
  expect(gap).toBeLessThan(0.8*at.zipper!.followerSpeed)
})

it.each([
  ['left','nearMiss'],['zipper','followerNearMiss'],['rearAmbulance','ambulanceNearMiss'],
] as const)('pins the %s clearance warning to the closest frame of the correct vehicle',(route,key)=>{
  const bad=route==='zipper' ? reapproach(500,true) :
    route==='left' ? drive(route,60,(s,input)=>{
      if(s.tick>=60 && s.tick<325) {
        input.steer=steerToLane(s,0.2)
        input.gas=s.speed<6
      }
    }) : drive(route,160,(s,input)=>{
      if(s.tick>=160 && s.tick<650) input.steer=steerToLane(s,0.15)
    })
  const {at,end,feedback}=pair(route,key,bad)
  const pass=end.events[0].closePass!
  expect(at.events).toEqual([])
  expect(at.pendingPasses?.[key]).toMatchObject({tick:at.tick,closePass:pass})
  const actor=at.rearAmbulance ?? {x:at.trafficX,z:at.zipper?.followerZ ?? at.trafficZ}
  const shapes=collisionEngine()
  const body=at.rearAmbulance ? shapes.ambulance : shapes.car
  const gap=shapes.car.contactShape({x:at.x,y:at.z},at.heading,body,{x:actor.x,y:actor.z},0,1)!.distance
  expect(pass.gap).toBeCloseTo(gap,5)
  expect(pass.gap).toBeGreaterThan(0)
  expect(pass.gap).toBeLessThanOrEqual(0.5)
  expect(feedback.tip).toContain(Math.round(pass.gap*100)+' cm')
  expect(feedback.practiceId).toBe(end.scenarioId)
})

it('detects returning into the path of a passing ambulance',()=>{
  const bad=drive('rearAmbulance',195,(s,input)=>{
    if(s.tick>=520 && s.tick<585) input.steer=steerToLane(s,-1)
  })
  const {at,end}=pair('rearAmbulance','ambulanceContact',bad)
  expect(at.rearAmbulance!.passedAt).toBeNull()
  expect(at).toEqual(end)
})

it('distinguishes delayed passage from failing to let the ambulance pass by the finish',()=>{
  const route='rearAmbulance'
  const accelerate:Driver=(_,input)=>{input.gas=true}
  const delayed=drive(route,700,accelerate)
  const {at,before,end}=pair(route,'ambulanceBraked',delayed)
  expect(at.rearAmbulance!.speed).toBeLessThan(before.rearAmbulance!.speed)
  expect(at.rearAmbulance!.braking).toBe(true)
  expect(end.rearAmbulance!.passedAt).toBeGreaterThan(at.tick)

  // Both drivers force identical braking. Only the later change leaves the
  // ambulance behind at the finish, so check the additional finding separately.
  const blocked=drive(route,800,accelerate)
  const frames=replayDrive(blocked)
  const last=blocked.state
  expect(frames[at.tick]).toEqual(at)
  expect(frames.at(-2)!.events).toEqual(end.events)
  expect(last).toMatchObject({outcome:'off-route',phase:'settled',eventTick:at.tick,rearAmbulance:{passedAt:null}})
  expect(last.events).toEqual([...end.events,{tick:last.tick,rule:'noPass'}])
  const {events,weakest}=assess(last)
  expect(events).toHaveLength(2)
  expect(events[1]).toMatchObject({...laneChange.rules.noPass,tick:last.tick})
  expect(weakest).toMatchObject({grade:grades.ambulanceBraked,worst:events[0]})
  expect(severityGrades[events[1].severity]).toBe(grades.noPass)
})
