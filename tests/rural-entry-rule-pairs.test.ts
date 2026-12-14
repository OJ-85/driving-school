import {beforeAll,expect,it} from 'vitest'
import {ruralEntryGuide} from '../src/view/rural-entry-guide'
import {assess,eventsFor} from '../src/learning/assessment'
import {prepareCollisions,rapierContact} from '../src/sim/collisions'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {ruralEntry,ruralEntryClearanceX,ruralEntrySteering,type RuralEntryState} from '../src/sim/rural-entry'
import {bodyPoint,HZ,neutral,type Input} from '../src/sim/vehicle'
import {checkRulePair} from './rule-pair'

beforeAll(prepareCollisions)
const {map,triggers,rules}=ruralEntry
type Turn=RuralEntryState['turn']
type Driver=(s:RuralEntryState,i:Input)=>void

function drive(turn:Turn,wait:number,change?:Driver) {
  const record=newRecording(ruralEntry.seed,ruralEntry.scenarios[turn].id)
  let state=startRecording(record) as RuralEntryState
  while(state.outcome==='driving') {
    const {tick,establishedTick,speed}=state
    const input:Input={...neutral,gas:tick>=wait && speed<(establishedTick===null ? 4.4 : 21.8),
      steer:ruralEntrySteering(state),signal:tick===0 ? turn : undefined,
      look:tick===wait+8 ? -1 : tick===wait+18 ? 1 : 0}
    change?.(state,input)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as RuralEntryState
  }
  return {state,record}
}

function pair(turn:Turn,rule:keyof typeof rules,grade:number,clean?:Driver,fault?:Driver,wait=510,faultWait=wait) {
  const good=drive(turn,wait,clean),bad=drive(turn,faultWait,fault)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(good,bad,rule,rules[rule],grade)
  const {tick}=feedback
  expect(faultFrames[tick].events).toEqual(bad.state.events)
  for(const lang of ['fi','sv','en'] as const) {
    const guide=ruralEntryGuide(faultFrames,lang)!
    const event=eventsFor(bad.state,lang)[0]
    expect(guide.timeline.find(m=>m.key===rule)).toMatchObject({tick,label:event.title})
    expect(guide.describe(faultFrames[tick]).message).toBe(event.tip)
    expect(guide.timeline.map(m=>m.tick)).toEqual(guide.timeline.map(m=>m.tick).sort((a,b)=>a-b))
  }
  expect(assess(bad.state).suggestion).toBe(bad.state.scenarioId)
  return {cleanFrames,faultFrames,at:faultFrames[tick],before:faultFrames[tick-1],end:bad.state}
}

const glance=(side:Turn,tick:number):Driver=>(s,i)=>{
  const look=side==='left' ? -1 : 1
  if(i.look===look) i.look=0
  if(s.tick+1===tick) i.look=look
}
const signalAt=(tick:number):Driver=>(s,i)=>{i.signal=s.tick+1===tick ? s.turn : undefined}
const cancelAt=(tick:number):Driver=>(s,i)=>{if(s.tick+1===tick) i.signal='off'}
const accelerateAt=(tick:number):Driver=>(s,i)=>{if(s.tick>=tick)i.gas=true}

// Timing in ticks from the authored spawn with the same traffic seed for both recordings.
for(const [turn,entry,established,accelerate,open,brake,direction] of [
  ['right',649,734,1471,101,2,1],
  ['left',650,840,1574,167,56,-1],
] as const) {
  const other=turn==='left' ? 'right' : 'left'
  const oldest=entry-HZ*triggers.observationSeconds
  for(const side of ['left','right'] as const) {
    it(turn+' turn accepts the last valid '+side+' glance and rejects it one tick earlier',()=>{
      const {at,before,cleanFrames,faultFrames}=pair(turn,'look',3,glance(side,oldest),glance(side,oldest-1))
      const check=(frames:RuralEntryState[])=>ruralEntryGuide(frames,'en')!.checks.find(c=>c.key==='check-'+side)
      expect(check(cleanFrames)).toMatchObject({tick:oldest,status:'valid'})
      expect(check(faultFrames)).toMatchObject({tick:oldest-1,status:'expired'})
      const key=side==='left' ? 'leftTick' : 'rightTick'
      expect(before.entered).toBe(false)
      expect(at).toMatchObject({tick:entry,entered:true})
      expect(cleanFrames[entry-1][key]).toBe(oldest)
      expect(before[key]).toBe(oldest-1)
    })
  }
  it(turn+' turn needs both looks before the front of the car enters the road',()=>{
    const {at,before,cleanFrames,faultFrames}=pair(turn,'look',3,glance(other,entry-1),glance(other,entry))
    const late=ruralEntryGuide(faultFrames,'sv')!.checks.find(c=>c.key==='check-'+other)
    expect(late).toMatchObject({tick:entry,status:'late'})
    expect(cleanFrames[entry-1].gaze).toBe(other)
    expect(before[other==='left' ? 'leftTick' : 'rightTick']).toBeNull()
    expect(at).toMatchObject({tick:entry,entered:true,gaze:other})
  })
  it(turn+' turn requires a signal before entry, even when it is on at entry',()=>{
    const {at,before,cleanFrames}=pair(turn,'signal',3,signalAt(entry-1),signalAt(entry))
    expect(cleanFrames[entry-1].signal).toBe(turn)
    expect(before.signal).toBe('off')
    expect(at).toMatchObject({tick:entry,signal:turn,entered:true})
  })
  it(turn+' signal must stay on through the last tick of the turn',()=>{
    const {at,before,end,cleanFrames}=pair(turn,'signal',3,cancelAt(established),cancelAt(established-1))
    expect(before.signal).toBe(turn)
    expect(at).toMatchObject({tick:established-1,signal:'off',establishedTick:null})
    expect(cleanFrames[at.tick].signal).toBe(turn)
    expect(end.establishedTick).toBe(established)
  })
  it(turn+' turn forces traffic to brake without a collision',()=>{
    const {at,before,end,cleanFrames,faultFrames}=pair(turn,'yield',2,undefined,undefined,open,brake)
    const guide=ruralEntryGuide(faultFrames,'en')!
    expect(guide.observations.filter(m=>m.key.startsWith('braked'))).toMatchObject([
      {tick:at.tick,key:'braked-'+(direction===1 ? 'left' : 'right'),above:true},
    ])
    const car=(s:RuralEntryState)=>s.traffic.find(c=>c.direction===direction)!
    expect(cleanFrames.every(s=>s.traffic.every(c=>!c.braking))).toBe(true)
    expect(car(before).braking).toBe(false)
    expect(car(at).braking).toBe(true)
    expect(car(at).speed).toBeLessThan(car(before).speed)
    expect(end.outcome).toBe('finished')
  })
  it(turn+' turn clips the passing car one tick before the gap opens',()=>{
    const {at,before,end,cleanFrames}=pair(turn,'contact',1,undefined,undefined,open,open-1)
    function hit(s:RuralEntryState) {
      const car=s.traffic.find(c=>c.direction===direction)!
      return rapierContact(s,car.x,car.z,'car',direction*Math.PI/2)
    }
    expect(hit(before)).toBe(false)
    expect(hit(at)).toBe(true)
    expect(hit(cleanFrames[at.tick])).toBe(false)
    expect(end).toMatchObject({outcome:'collision',tick:at.tick})
  })
  it(turn+' route rejects taking the opposite exit even in its correct lane',()=>{
    const {at,before,end}=pair(turn,'route',2,undefined,(s,i)=>{
      i.steer=ruralEntrySteering({...s,turn:other})
    })
    expect(direction*before.x).toBeGreaterThanOrEqual(-ruralEntryClearanceX)
    expect(direction*at.x).toBeLessThan(-ruralEntryClearanceX)
    expect(direction*at.z).toBeLessThan(0)
    expect(end.outcome).toBe('off-route')
  })
  it(turn+' route counts exactly one second of speeding up to the finish',()=>{
    const {at,before,end,cleanFrames,faultFrames}=pair(turn,'speed',3,accelerateAt(accelerate+1),accelerateAt(accelerate))
    expect(cleanFrames.at(-1)!.overLimitTicks).toBe(HZ-1)
    expect(before.overLimitTicks).toBe(HZ-1)
    expect(at.overLimitTicks).toBe(HZ)
    expect(faultFrames[at.tick-HZ].speed*3.6).toBeLessThanOrEqual(map.mainLimit)
    expect(faultFrames.slice(-HZ).every(s=>s.speed*3.6>map.mainLimit)).toBe(true)
    expect(end).toMatchObject({tick:at.tick,outcome:'finished'})
  })
}

it('rejects a late right turn that ends up across the centre line',()=>{
  const {before,at,end}=pair('right','route',2,undefined,(s,i)=>{if(s.z>4)i.steer=0})
  expect(before.x).toBeLessThanOrEqual(map.sideHalfWidth+4)
  expect(at.x).toBeGreaterThan(map.sideHalfWidth+4)
  expect(at.z).toBeLessThan(0)
  expect(end.outcome).toBe('off-route')
})

it('distinguishes a missing glance from one made too late',()=>{
  const {faultFrames}=pair('left','look',3,undefined,(_,i)=>{i.look=0})
  const guide=ruralEntryGuide(faultFrames,'en')!
  expect(guide.checks.map(c=>c.status)).toEqual(['missing','missing'])
  expect(guide.checks.every(c=>c.tick===undefined)).toBe(true)
  expect(ruralEntryGuide(faultFrames.slice(0,200),'fi')!.checks).toEqual([])
})

it('rejects driving straight across the far verge',()=>{
  const {before,at,end}=pair('left','route',2,undefined,(_,i)=>{i.steer=0})
  expect(bodyPoint(before,0,-2.2).z).toBeGreaterThanOrEqual(-map.mainHalfWidth)
  expect(bodyPoint(at,0,-2.2).z).toBeLessThan(-map.mainHalfWidth)
  expect(end.outcome).toBe('off-route')
})
