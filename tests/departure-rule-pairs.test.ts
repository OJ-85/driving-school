import {beforeAll,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {departure,departureTrafficPosition,type DepartureRule,type DepartureState} from '../src/sim/departure'
import {advanceSession,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {assess} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {mergeInput} from './departure-driver'
import {checkRulePair} from './rule-pair'

beforeAll(prepareCollisions)

function drive(wait=5*HZ,adjust?:(s:DepartureState,input:Input)=>void) {
  const record=newRecording(departure.seed,departure.scenarios.standard.id)
  let state=startRecording(record)
  if(state.world!=='departure') throw Error('Expected curb departure')
  while(state.outcome==='driving') {
    const input=state.tick>=wait ? mergeInput(state) : {...neutral}
    if(state.tick===0) input.check='mirror-left'
    if(state.tick===1) input.check='shoulder-left'
    if(state.tick===2) input.signal='left'
    adjust?.(state,input)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as DepartureState
  }
  return {state,record}
}

const grades:Record<DepartureRule,number>={
  mirror:3,shoulder:3,signal:3,earlyCancel:3,traffic:2,nearMiss:1,collision:1,
}

function pair(rule:DepartureRule,bad:ReturnType<typeof drive>,good=drive()) {
  expect(bad.state.outcome).toBe(rule==='collision' ? 'collision' : 'finished')
  expect(bad.state.exit).toBeNull()
  const {cleanFrames,faultFrames,feedback}=checkRulePair(good,bad,rule,departure.rules[rule],grades[rule])
  expect(departureTrafficPosition(cleanFrames[good.state.movingSince!])).toBe('ahead')
  return {at:faultFrames[feedback.tick],before:faultFrames[feedback.tick-1],end:bad.state,feedback,cleanFrames}
}

it.each(['mirror','shoulder','signal'] as const)('requires the %s before the first movement',rule=>{
  const moving=drive().state.movingSince!
  function prepare(tick:number) {
    return drive(5*HZ,(s,input)=>{
      // Leave the other preparations in place and move just one to the boundary.
      if(rule==='signal') {
        delete input.signal
        if(s.tick+1===tick) input.signal='left'
      } else {
        if(input.check?.startsWith(rule)) delete input.check
        if(s.tick+1===tick) input.check=rule==='mirror' ? 'mirror-center' : 'shoulder-left'
      }
    })
  }
  const {at,before,cleanFrames}=pair(rule,prepare(moving),prepare(moving-1))
  expect(before.movingSince).toBeNull()
  expect(at.tick).toBe(moving)
  expect(at.movingSince).toBe(moving)
  expect(cleanFrames[moving].movingSince).toBe(moving)
  if(rule==='signal') {
    expect(before.signal).toBe('off')
    expect(at.signal).toBe('left')
  } else {
    expect(at.gaze).toBe(rule==='mirror' ? 'mirror-center' : 'shoulder-left')
  }
})

it.each(['mirror','shoulder','signal'] as const)('rejects a right-side %s in isolation',rule=>{
  const {at}=pair(rule,drive(5*HZ,(_,input)=>{
    if(rule==='signal' && input.signal) input.signal='right'
    if(rule==='mirror' && input.check==='mirror-left') input.check='mirror-right'
    if(rule==='shoulder' && input.check==='shoulder-left') input.check='shoulder-right'
  }))
  expect(at.movingSince).toBe(at.tick)
})

it('does not count the left stalk as a signal while the hazards are on',()=>{
  const {at}=pair('signal',drive(5*HZ,(s,input)=>{
    if(s.tick===0) input.hazardLights=true
  }))
  expect(at).toMatchObject({hazardsSince:1,signal:'off',movingSince:at.tick})
})

it('distinguishes manual cancellation during the merge from automatic cancellation',()=>{
  const {at,before,cleanFrames}=pair('earlyCancel',drive(5*HZ,(s,input)=>{
    if(s.tick===s.movingSince) input.signal='off'
  }))
  expect(before.signal).toBe('left')
  expect(at.signal).toBe('off')
  expect(cleanFrames[at.tick].signal).toBe('left')
  expect(cleanFrames.at(-1)!.signal).toBe('off')
})

it('detects the approaching driver braking without a close pass or contact',()=>{
  const {at,before}=pair('traffic',drive(35))
  expect(departureTrafficPosition(at)).toBe('behind')
  expect(before.trafficBraking).toBe(false)
  expect(at.trafficBraking).toBe(true)
  expect(at.trafficSpeed).toBeLessThan(before.trafficSpeed)
})

it('marks minimum clearance before confirming a close pass',()=>{
  const {at,end,feedback}=pair('nearMiss',drive(135))
  const pass=end.events[0].closePass!
  expect(at.events).toEqual([])
  expect(at.pendingPass).toMatchObject({tick:at.tick,closePass:pass})
  expect(pass.gap).toBeGreaterThan(0)
  expect(feedback.tip).toContain(Math.round(pass.gap*100)+' cm')
  expect(feedback.practiceId).toBe(end.scenarioId)
})

it('records vehicle contact without also scoring a close pass',()=>{
  const {at,before,end}=pair('collision',drive(90))
  expect(before.outcome).toBe('driving')
  expect(at).toEqual(end)
  expect(at.pendingPass).toBeUndefined()
})

// These two findings are derived from the road exit, outside the traffic rule list.
it.each([['kerb',0,'collision','Osuma reunakiveen'],['wrong-lane',-1,'off-route','Auto siirtyi vastaantulevien kaistalle']] as const)(
  'grades a %s exit as a handling fault',(exit,steer,outcome,title)=>{
    const clean=drive()
    const {state,record}=drive(5*HZ,(_,input)=>{if(input.gas) input.steer=steer})
    expect(clean.state.outcome).toBe('finished')
    expect(assess(clean.state).events).toEqual([])
    const frames=reconstruct(unpackReplay(packReplay(record)))
    expect(frames.at(-2)).toMatchObject({outcome:'driving',eventTick:null})
    expect(frames.at(-1)).toEqual(state)
    expect(state).toMatchObject({exit,outcome,eventTick:state.tick,events:[]})
    const {events,weakest}=assess(state)
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({title,tick:state.tick,section:'Harjoituksen ajolinja'})
    expect(weakest).toMatchObject({area:'Ajoneuvon käsittely',grade:2})
  })
