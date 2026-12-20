import {beforeAll,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {roundaboutDraft} from '../src/content/authored-scenario'
import {advanceSession,authoredRecording,newRecording,startRecording} from '../src/sim/replay'
import type {RoundaboutState} from '../src/sim/roundabout'
import {roundabout,roundaboutSteering} from '../src/sim/roundabout-road'
import {roundaboutNavigation} from '../src/sim/roundabout-navigation'
import {bodyPoint,HZ,neutral,type Input} from '../src/sim/vehicle'
import {roundaboutReplay} from '../src/view/roundabout-replay'
import {checkRulePair} from './rule-pair'

beforeAll(prepareCollisions)

type Route=keyof typeof roundabout.scenarios
type Rule=keyof typeof roundabout.rules
type Driver=(s:RoundaboutState)=>Input

function drive(route:Route,driver:Driver,entryGapM?:number) {
  const record=entryGapM!==undefined && route!=='twoLane'
    ? authoredRecording({...roundaboutDraft(route),entryGapM}) : newRecording(85,roundabout.scenarios[route].id)
  let state=startRecording(record)
  if(state.world!=='roundabout') throw Error('Expected roundabout')
  while(state.outcome==='driving') {
    const input=driver(state)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as RoundaboutState
  }
  return {state,record}
}

type Single=Exclude<Route,'twoLane'>
const prompt={first:'approach',standard:'past-first',third:'past-second'} as const
// The steering guide can follow a different exit from the one requested.
// The simulated car still receives only steering and pedal inputs plus driver actions.
function single(route:Single,delay=230,indicate:'early'|'skip'|'normal'='normal'):Driver {
  let signalled=false
  return s=>{
    const steer=roundaboutSteering({...s,scenarioId:roundabout.scenarios[route].id})
    const input:Input={...neutral,brake:s.tick<delay,gas:s.tick>=delay && s.speed*3.6<28.5,steer,look:s.tick<12?-1:0}
    if(!signalled && indicate!=='skip' && (indicate==='early' || s.phase===prompt[route])) {
      signalled=true
      input.signal='right'
    }
    return input
  }
}

function dual(change:number,omit?:'mirror'|'shoulder'|'change'|'exit',leave?:number):Driver {
  return s=>{
    const angle=Math.atan2(s.x,s.z)
    const input:Input={...neutral,gas:s.speed<4.2,steer:roundaboutSteering(s)}
    if(omit!=='mirror' && s.tick===change+8) input.check='mirror-right'
    if(omit!=='shoulder' && s.tick===change+20) input.check='shoulder-right'
    if(omit!=='change' && s.tick===change+26) input.signal='right'
    // Steer independently of the indicator when testing a missing signal.
    if(omit==='change' && s.tick>change+26 && s.dual!.outerAt===null) input.steer=roundaboutSteering({...s,signal:'right'})
    if(s.dual!.outerAt!==null && angle>1.65 && angle<2.35 && s.signal!=='right') {
      if(omit!=='exit') input.signal='right'
    }
    if(omit==='exit' && s.dual!.outerAt!==null && angle>1.65) input.steer=roundaboutSteering({...s,signal:'right'})
    if(leave!==undefined && s.tick>=leave) input.steer=roundaboutSteering({...s,dual:{...s.dual!,exiting:true}})
    return input
  }
}

const grades:Record<Rule,number>={
  early:3,signal:3,exit:3,route:2,direction:2,yield:2,contact:1,nearMiss:1,
  outerCheck:3,outerSignal:3,outerGap:2,outerExit:3,
}

function pair(route:Route,key:Rule,fault:Driver,entryGapM?:number) {
  const clean=drive(route,route==='twoLane' ? dual(400) : single(route),entryGapM)
  const bad=drive(route,fault,entryGapM)
  const outcome=key==='contact' ? 'collision' : ['route','exit','direction'].includes(key) ? 'off-route' : 'finished'
  expect(bad.state.outcome).toBe(outcome)

  // The assessment names the requested exit and the last arm to pass before
  // signalling, so those tips differ from the generic second-exit wording.
  const source=roundabout.rules[key]
  const rule=key==='exit' ? {...source,tip:roundaboutNavigation(bad.state).destination} :
    key==='early' && route==='third' ? {...source,title:'Poistumismerkki liian aikaisin',tip:'Näytä oikeaa vilkkua ohitettuasi toisen liittymän.'} : source
  const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,bad,key,rule,grades[key])
  const tick=feedback.tick
  const timeline=roundaboutReplay(faultFrames)!.timeline
  expect(timeline.filter(m=>m.key===key)).toEqual([{tick,key}])
  expect(roundaboutReplay(cleanFrames)!.timeline.some(m=>m.key===key)).toBe(false)
  return {at:faultFrames[tick],before:faultFrames[tick-1],end:bad.state,feedback,timeline}
}

it.each(['first','standard','third'] as const)('requires the right signal at the %s exit',route=>{
  const {at,before}=pair(route,'signal',single(route,230,'skip'))
  expect(at.phase).toBe('exit')
  expect(before.signal).toBe('off')
})

it.each(['standard','third'] as const)('rejects a premature indicator for the %s exit',route=>{
  const {at,before}=pair(route,'early',single(route,230,'early'))
  expect(before.signal).toBe('right')
  expect(at.phase).toBe('past-first')
})

it.each([['first','standard','ensimmäisestä'],['standard','first','toisesta'],['third','first','kolmannesta']] as const)(
  'identifies the intended %s exit when the driver follows the %s route',(requested,taken,ordinal)=>{
    const {feedback}=pair(requested,'exit',single(taken))
    expect(feedback.tip).toContain(ordinal)
  })

it('distinguishes entering too soon from contact at the same edited 20 m gap',()=>{
  const {at,end}=pair('standard','yield',single('standard',0),20)
  expect(at.braking).toBe(true)
  expect(end.outcome).toBe('finished')
})

it.each([['standard',single('standard',20)],['twoLane',dual(100)]] as const)(
  'ends the %s drive on contact without also scoring a near miss',(route,driver)=>{
    const {at,end}=pair(route,'contact',driver)
    expect(at).toEqual(end)
    expect(end.events[0].closePass).toBeUndefined()
  })

it('places the close pass at minimum clearance even though it is confirmed later',()=>{
  const {at,end,feedback}=pair('standard','nearMiss',single('standard',22))
  expect(at.events).toEqual([])
  expect(Math.round(end.events[0].closePass!.gap*100)).toBe(18)
  expect(feedback.tip).toContain('18 cm')
})

it('detects driving straight into the central island',()=>{
  const {at,before}=pair('standard','route',s=>({...neutral,gas:s.tick>=230 && s.speed*3.6<28.5,brake:s.tick<230}))
  function frontLeftRadius(s:RoundaboutState) {
    const corner=bodyPoint(s,-0.9,-2.2)
    return Math.hypot(corner.x,corner.z)
  }
  expect(frontLeftRadius(before)).toBeGreaterThanOrEqual(roundabout.map.islandRadius)
  expect(frontLeftRadius(at)).toBeLessThan(roundabout.map.islandRadius)
})

it('detects reversing against circulation after stopping in the inner lane',()=>{
  const {at}=pair('twoLane','direction',s=>({...neutral,brake:s.gear!=='R',gas:s.gear==='R',selectGear:'R'}))
  expect(at.gear).toBe('R')
  expect(at.speed).toBeLessThan(0)
})

it.each(['mirror','shoulder'] as const)('requires the right %s check before changing lanes',omit=>{
  const {at,before}=pair('twoLane','outerCheck',dual(400,omit))
  expect(at.dual!.changeAt).toBe(at.tick)
  expect(before.dual!.mirrorAt===null).toBe(omit==='mirror')
  expect(before.dual!.shoulderAt===null).toBe(omit==='shoulder')
})

it.each(['mirror','shoulder'] as const)('expires the %s check one tick beyond five seconds',check=>{
  const changeAt=drive('twoLane',dual(400)).state.dual!.changeAt!
  function checked(age:number) {
    const driver=dual(400,check)
    return drive('twoLane',s=>{
      const input=driver(s)
      if(s.tick===changeAt-age-1) input.check=check==='mirror' ? 'mirror-right' : 'shoulder-right'
      return input
    })
  }
  const clean=checked(5*HZ),late=checked(5*HZ+1)
  const {feedback}=checkRulePair(clean,late,'outerCheck',roundabout.rules.outerCheck,grades.outerCheck)
  expect(feedback.tick).toBe(changeAt)
  expect(clean.state.dual!.changeAt).toBe(changeAt)
  expect(late.state.outcome).toBe('finished')
})

it('requires a lane-change indicator even if the exit is signalled later',()=>{
  const {at,before,timeline}=pair('twoLane','outerSignal',dual(400,'change'))
  expect(before.signal).toBe('off')
  expect(at.dual!.changeAt).toBe(at.tick)
  expect(timeline.find(m=>m.key==='indicate')!.tick).toBeGreaterThan(at.tick)
})

it('requires a fresh exit indicator after a signalled lane change',()=>{
  const {at,before,timeline}=pair('twoLane','signal',dual(400,'exit'))
  expect(timeline.find(m=>m.key==='laneSignal')!.tick).toBeLessThan(at.dual!.changeAt!)
  expect(before.signal).toBe('off')
  expect(at.dual!.exiting).toBe(true)
})

it('detects forcing the car in the outer lane to brake',()=>{
  const {at}=pair('twoLane','outerGap',dual(0))
  expect(at.braking).toBe(true)
  expect(at.dual!.changing).toBe(true)
})

it('rejects leaving for Puistotie before settling in the outer lane',()=>{
  const {at,before}=pair('twoLane','outerExit',dual(620,undefined,665))
  expect(before.dual!.outerAt).toBeNull()
  expect(at.dual!.exiting).toBe(true)
})
