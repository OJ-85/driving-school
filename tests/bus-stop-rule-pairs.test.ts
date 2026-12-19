import {beforeAll,expect,it} from 'vitest'
import {assess} from '../src/learning/assessment'
import {busStopCue,cityCueText} from '../src/content/city-cue-text'
import {busStopGuide} from '../src/view/bus-stop-guide'
import {busStop,type BusStopState} from '../src/sim/bus-stop'
import {collisionEngine,prepareCollisions} from '../src/sim/collisions'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)

type Route=keyof typeof busStop.scenarios
type Driver=(s:BusStopState)=>Input

function drive(route:Route,driver:Driver,seed=busStop.seed) {
  const record=newRecording(seed,busStop.scenarios[route].id)
  let state=startRecording(record)
  if(state.world!=='bus-stop') throw Error('Expected Torikatu bus stop')
  while(state.outcome==='driving') {
    const input=driver(state)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as BusStopState
  }
  return {state,record}
}

const accelerateAt=(tick:number):Driver=>s=>({...neutral,gas:s.tick>=tick})

// The front of the car is 2.2 m ahead of its centre. The rear of
// the straight bus extends 6 m behind its centre.
const gap=(s:BusStopState)=>s.z-2.2-(s.busZ+6)
function clearance(s:BusStopState) {
  const {car,bus}=collisionEngine()
  return car.contactShape({x:s.x,y:s.z},s.heading,bus,{x:s.busX,y:s.busZ},s.busHeading,1)?.distance ?? Infinity
}

const releaseAt=(tick:number):Driver=>s=>({
  ...neutral,brake:s.phase!=='boarding' && s.tick<tick,gas:s.tick>=tick,
})
const waitForBus:Driver=s=>({
  ...neutral,brake:s.phase==='indicating' || s.phase==='leaving',gas:s.phase==='route' && s.speed<9,
})
type Rule=keyof typeof busStop.rules
const grades:Record<Rule,number>={yield:2,distance:3,nearMiss:1,contact:1}

function pair(route:Route,key:Rule,good:Driver,bad:Driver,seed=busStop.seed) {
  const clean=drive(route,good,seed),fault=drive(route,bad,seed)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,fault,key,busStop.rules[key],grades[key])
  expect(feedback.lawCheckedOn).toBe(key==='nearMiss' ? undefined : '2026-12-19')
  const tick=feedback.tick
  expect(fault.state.outcome).toBe(key==='contact' ? 'collision' : 'finished')
  expect(assess(fault.state).suggestion).toBe(busStop.scenarios[route].id)
  if(key!=='nearMiss') expect(faultFrames[tick].events).toEqual([{tick,rule:key}])
  const guide=busStopGuide(faultFrames,'fi',fault.record.inputs)!
  expect(guide.describe(faultFrames[tick]).message).toContain(feedback.tip)
  expect(guide.timeline.some(m=>m.tick===tick && m.view==='above')).toBe(true)
  return {at:faultFrames[tick],before:faultFrames[tick-1],end:fault.state,cleanFrames,faultFrames,feedback,guide}
}

it.each([85,4242])('separates the signal, the wait and the failure to yield at seed %i',seed=>{
  const {at,before,faultFrames,cleanFrames,guide}=pair('departure','yield',waitForBus,accelerateAt(0),seed)
  const signal=faultFrames.find(s=>s.phase==='indicating')!
  const waiting=faultFrames.find(s=>s.waiting)!
  expect(signal.tick).toBe(signal.dwellTicks)
  expect(waiting.tick).toBeGreaterThan(signal.tick)
  expect(waiting.tick).toBeLessThan(at.tick)
  expect(guide.checks).toEqual([expect.objectContaining({key:'signal',tick:signal.tick,view:'driver'})])
  expect(guide.timeline.find(m=>m.key.startsWith('waiting-'))?.tick).toBe(waiting.tick)
  expect(guide.timeline.some(m=>m.key.startsWith('brake-'))).toBe(false)
  expect(at).toMatchObject({phase:'indicating',waiting:true,approachingAtSignal:true})
  expect(gap(before)).toBeGreaterThan(0)
  expect(gap(at)).toBeLessThanOrEqual(0)
  expect(cleanFrames[signal.tick+HZ-1].phase).toBe('indicating')
  expect(cleanFrames[signal.tick+HZ].phase).toBe('leaving')
  expect(cleanFrames.at(-1)!.phase).toBe('route')
})

it('allows a car already alongside when signalling starts, one tick before the late pass',()=>{
  const start=(tick:number):Driver=>s=>({...neutral,brake:s.tick<tick,gas:s.tick>=tick})
  const {at,cleanFrames,faultFrames}=pair('arrival','yield',start(1239),start(1240))
  const signal=faultFrames.find(s=>s.phase==='indicating')!
  const alongside=cleanFrames[signal.tick]
  expect(alongside.phase).toBe('indicating')
  expect(gap(alongside)).toBeLessThanOrEqual(0)
  expect(alongside.approachingAtSignal).toBe(false)
  expect(gap(signal)).toBeGreaterThan(0)
  expect(signal.approachingAtSignal).toBe(true)
  for(const language of ['fi','sv','en'] as const) {
    expect(busStopCue(alongside,language)).toBe(cityCueText[language].pastRear)
    expect(busStopCue(signal,language)).toBe(cityCueText[language].bus.indicating)
    const guide=busStopGuide(cleanFrames,language,[])!
    expect(guide.describe(alongside).message).toBe(cityCueText[language].pastRear)
  }
  expect(at.tick).toBe(signal.tick+1)
  expect(at.waiting).toBe(true)
  expect(cleanFrames[at.tick].waiting).toBe(true)
})

it.each([[142,'leaving'],[159,'route']] as const)('marks the first short gap after releasing the brake at tick %i (%s)',(release,phase)=>{
  const {at,before}=pair('departure','distance',releaseAt(160),releaseAt(release))
  expect(at.phase).toBe(phase)
  expect(at.speed).toBeGreaterThan(at.busSpeed+0.5)
  expect(gap(before)).toBeGreaterThanOrEqual(0.8*before.speed)
  expect(gap(at)).toBeGreaterThan(0)
  expect(gap(at)).toBeLessThan(0.8*at.speed)
})

it('isolates contact with the angled bus during its departure',()=>{
  const {before,at,end,guide}=pair('departure','contact',waitForBus,releaseAt(108))
  expect(guide.describe(at).reading).toContain('Korien väli · 0 cm')
  expect(guide.timeline.some(m=>m.key==='closest')).toBe(false)
  expect(at).toEqual(end)
  expect(at.phase).toBe('leaving')
  expect(at.busHeading).toBeLessThan(0)
  expect(clearance(before)).toBeGreaterThan(0)
  expect(clearance(at)).toBeLessThanOrEqual(0)
  expect(at.events[0].closePass).toBeUndefined()
})

it('places the near miss on the closest approach to the turning bus, even before confirmation',()=>{
  const {at,before,end,feedback,cleanFrames,faultFrames,guide}=pair('arrival','nearMiss',accelerateAt(85),accelerateAt(84))
  const minimum=clearance(at)
  expect(guide.timeline.find(m=>m.key==='closest')?.tick).toBe(at.tick)
  expect(guide.describe(at).reading).toContain(Math.round(minimum*100)+' cm')
  expect(at.phase).toBe('arriving')
  expect(at.busHeading).toBeGreaterThan(0)
  expect(at.events).toEqual([])
  expect(minimum).toBeGreaterThan(0)
  expect(minimum).toBeLessThan(0.5)
  expect(Math.min(...faultFrames.map(clearance))).toBe(minimum)
  expect(clearance(before)).toBeGreaterThan(minimum)
  expect(clearance(faultFrames[at.tick+1])).toBeGreaterThan(minimum)
  expect(Math.min(...cleanFrames.map(clearance))).toBeGreaterThan(0.5)
  expect(end.events[0].closePass!.gap).toBeCloseTo(minimum,5)
  expect(feedback.tip).toContain(Math.round(minimum*100)+' cm')
  expect(feedback.practiceId).toBe(end.scenarioId)
})

// On arrival the car can also follow too closely before the bus turns away.
// Changing the accelerator by one tick distinguishes impact from a narrow pass.
it.each([[37,'contact'],[38,'nearMiss']] as const)('keeps the first short-gap warning after accelerating at tick %i (%s)',(start,key)=>{
  const run=drive('arrival',accelerateAt(start))
  const frames=replayDrive(run)
  const {state}=run
  expect(state.events.map(e=>e.rule)).toEqual(['distance',key])
  const [first,second]=state.events
  expect(state.eventTick).toBe(first.tick)
  expect(frames[first.tick-1].events).toEqual([])
  expect(frames[second.tick-1].events).toEqual([first])
  const {events,weakest}=assess(state)
  expect(events).toHaveLength(2)
  expect(events[0]).toMatchObject({tick:first.tick,title:busStop.rules.distance.title})
  expect(events[1]).toMatchObject({tick:second.tick,title:busStop.rules[key].title})
  expect(weakest).toMatchObject({grade:grades[key],worst:events[1]})
  if(key==='contact') {
    expect(state.outcome).toBe('collision')
    expect(second.tick).toBe(state.tick)
  } else {
    expect(state.outcome).toBe('finished')
    expect(second.closePass!.gap).toBeGreaterThan(0)
    expect(second.closePass!.gap).toBeLessThan(0.01)
    expect(busStopGuide(frames,'en',run.record.inputs)!.describe(frames[second.tick]).reading).toContain('Body clearance · < 1 cm')
  }
})

it('times pedal input against the left signal and hides the response when rewinding',()=>{
  const run=drive('departure',waitForBus)
  const frames=replayDrive(run)
  const signal=frames.find(f=>f.phase==='indicating')!
  const guide=busStopGuide(frames,'en',run.record.inputs)!
  expect(guide.describe(signal).message).toContain('You were behind the bus')
  expect(guide.describe(signal).reading).not.toContain('From signal to braking')
  const brake=guide.timeline.find(m=>m.key.startsWith('brake-'))!
  expect(brake.tick).toBe(signal.tick+1)
  expect(guide.describe(frames[brake.tick]).reading).toContain('From signal to braking · 0.02 s')
  expect(guide.timeline.find(m=>m.key.startsWith('stop-'))?.tick).toBe(frames.find(f=>!f.speed)!.tick)
  expect(guide.describe(frames[0]).reading).not.toContain('From signal to braking')
  expect(guide.timeline.some(m=>m.key.startsWith('waiting-'))).toBe(false)
})

it('distinguishes holding the brake from residual pressure after release',()=>{
  for(const held of [true,false]) {
    const run=drive('departure',s=>({...neutral,brake:s.tick<(held?s.dwellTicks:s.dwellTicks-1),gas:s.phase==='route'}))
    const frames=replayDrive(run)
    const signal=frames.find(f=>f.phase==='indicating')!
    expect(signal.brake).toBeGreaterThan(0)
    const guide=busStopGuide(frames,'en',run.record.inputs)!
    expect(guide.describe(signal).reading.includes('Brake held')).toBe(held)
  }
})
