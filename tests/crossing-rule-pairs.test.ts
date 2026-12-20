import {beforeAll,expect,it} from 'vitest'
import {checkRulePair} from './rule-pair'
import {crossingPhase,crossingReplay} from '../src/view/crossing-replay'
import {prepareCollisions} from '../src/sim/collisions'
import {viewObscured} from '../src/sim/condensation'
import {crossings,vanFront,type Crossing,type CrossingState} from '../src/sim/crossing'
import {crossingDraft} from '../src/content/authored-scenario'
import {advanceSession,authoredRecording,newRecording,startRecording} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'

beforeAll(prepareCollisions)

type Approach={release:number,brakeFrom?:number,demist?:boolean}
function drive(crossing:Crossing,{release,brakeFrom=0,demist}:Approach,speed?:number) {
  const record=speed!==undefined && (crossing==='screened'||crossing==='walking')
    ? authoredRecording({...crossingDraft(crossing),walkerSpeed:speed})
    : newRecording(85,crossings.scenarios[crossing].id)
  let state=startRecording(record)
  if(state.world!=='crossing') throw Error('Expected pedestrian crossing')
  while(state.outcome==='driving') {
    const t=state.tick
    const brake=t>=brakeFrom && t<release
    const input={...neutral,brake,gas:!brake && state.speed*3.6<28.5,...(demist && {demister:true})}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as CrossingState
  }
  return {state,record}
}

type Rule=keyof typeof crossings.rules
const grades:Record<Rule,number>={mist:3,pass:2,yield:2,nearMiss:1,contact:1}
function pair(crossing:Crossing,rule:Rule,clean:Approach,fault:Approach,walkerSpeed?:number) {
  const good=drive(crossing,clean,walkerSpeed)
  const bad=drive(crossing,fault,walkerSpeed)
  const result=checkRulePair(good,bad,rule,crossings.rules[rule],grades[rule])
  expect(bad.state.outcome).toBe(rule==='contact' ? 'collision' : 'finished')
  const [event]=bad.state.events
  const at=result.faultFrames[event.tick],before=result.faultFrames[event.tick-1]
  expect(at.events).toEqual([event])
  const guide=crossingReplay(result.faultFrames)!
  expect(guide.timeline.filter(m=>m.key===rule)).toEqual([{tick:event.tick,key:rule}])
  expect(crossingPhase(guide,at)).toBe(rule)
  expect(crossingReplay(result.cleanFrames)!.timeline.some(m=>m.key===rule)).toBe(false)
  return {...result,at,before,event}
}

// Use the same start and walking speed on both sides of each clearance boundary.
// The brake is released on different ticks as road grip and pedestrian pace vary.
const nearMissAt:Record<Exclude<Crossing,'screened'|'coldStart'>,number>={
  walking:25,dusk:25,night:25,lowSun:25,fog:31,slush:31,leaves:31,snowfall:50,runningChild:42,
}
for(const crossing of Object.keys(nearMissAt) as (keyof typeof nearMissAt)[]) {
  it(crossing+' · distinguishes a close pass from giving the pedestrian room',()=>{
    const {at,event,feedback}=pair(crossing,'nearMiss',{release:120},{release:nearMissAt[crossing]})
    const {gap,speedKmh}=event.closePass!
    expect(gap).toBeGreaterThan(0)
    expect(gap).toBeLessThanOrEqual(crossings.triggers.nearMissClearance)
    expect(speedKmh).toBeGreaterThanOrEqual(crossings.triggers.nearMissSpeedKmh)
    expect(feedback.tip).toContain(Math.round(speedKmh)+' km/h')
    expect(at.waitingForCar).toBe(false)
  })
  it(crossing+' · stops the drive on impact without also recording a close pass',()=>{
    const {at,event}=pair(crossing,'contact',{release:120},{release:0})
    expect(at.outcome).toBe('collision')
    expect(event.closePass).toBeUndefined()
    if(crossing==='runningChild') {
      expect(at.runStartedAt).toBeGreaterThan(0)
      expect(at.runStartedAt).toBeLessThan(at.tick)
    }
  })
}

it('cold start · isolates moving with an obscured view at the same departure time',()=>{
  const {at,cleanFrames}=pair('coldStart','mist',{release:360,demist:true},{release:360})
  expect(viewObscured(at.glass!)).toBe(true)
  expect(viewObscured(cleanFrames[at.tick].glass!)).toBe(false)
  expect(at.speed).toBeGreaterThan(0)
  expect(at.speed).toBe(cleanFrames[at.tick].speed)
})

it('screened crossing · isolates passing the van without stopping',()=>{
  const {at,before,cleanFrames}=pair('screened','pass',{brakeFrom:144,release:450},{release:0})
  expect(cleanFrames.at(-1)!.stoppedBeside).toBe(true)
  expect(at.stoppedBeside).toBe(false)
  expect(before.z-2.2).toBeGreaterThanOrEqual(vanFront)
  expect(at.z-2.2).toBeLessThan(vanFront)
})

// Use the lesson editor to place a slower walker in the conflict window.
// After stopping beside the van, pulling away early can still obstruct them.
it.each(['walking','screened'] as const)('%s · records a forced wait separately from contact',crossing=>{
  const screened=crossing==='screened'
  const brakeFrom=screened ? 144 : 0
  const {before,at,cleanFrames,faultFrames}=pair(crossing,'yield',
    {brakeFrom,release:720},{brakeFrom,release:screened ? 220 : 0},screened ? 0.8 : 0.65)
  expect(at.waitingForCar).toBe(true)
  expect(at.walkerX).toBe(before.walkerX)
  expect(faultFrames.at(-1)!.walkerX).toBeLessThan(at.walkerX)
  expect(cleanFrames.some(f=>f.waitingForCar)).toBe(false)
  if(screened) {
    expect(at.stoppedBeside).toBe(true)
    expect(cleanFrames.at(-1)!.stoppedBeside).toBe(true)
  }
})
