import {beforeAll,expect,it} from 'vitest'
import {checkRulePair} from './rule-pair'
import {prepareCollisions} from '../src/sim/collisions'
import {junctionRules,junctions,lineZ,neutral,type Input,type Junction,type State} from '../src/sim/intersection'
import {advanceSession,newRecording,startRecording,reconstruct} from '../src/sim/replay'
import {scanned} from './scan'

beforeAll(prepareCollisions)

type Driver=(s:State)=>Input
const go={...neutral,gas:true}
const brake={...neutral,brake:true}
const wait=(ticks:number):Driver=>s=>s.tick<ticks ? brake : go

function drive(junction:Junction,driver:Driver,seed=85,archive=false) {
  const record=newRecording(seed,junctions[junction].id)
  if(archive) record.version=44
  let state=startRecording(record)
  if(state.world!=='street') throw Error('Expected junction')
  while(state.outcome==='driving') {
    const request=driver(state)
    const input=!archive && junction!=='priority' && request.gas && state.speed*3.6>=28 ? {...request,gas:false} : request
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as State
  }
  return {state,record}
}

const scan=(driver:Driver):Driver=>s=>{
  const input=scanned(s.tick,driver(s))
  return s.fenceScan && !s.sawLeft && s.z-2.2<=lineZ+2 ? {...input,look:-1} : input
}
const cross=(delay:number)=>scan(wait(delay))

function stopAtLine(until:number) {
  return scan(s=>{
    if(s.stoppedAtLine) return s.tick<until ? brake : go
    return s.z-2.2-lineZ<=1.4+s.speed**2/14.4 ? brake : neutral
  })
}

function priority(yieldAfterB2:boolean) {
  return scan(s=>{
    const hold=yieldAfterB2 && s.z < -32 && s.traffic[1].x > -4
    const look=s.z < -24 && s.z > -28 ? -1 : s.z <= -28 && s.z > -31 ? 1 : 0
    return {...neutral,look,brake:hold,gas:!hold && Math.round(s.speed*3.6)<29}
  })
}

const winter=(again:boolean):Driver=>({tick})=>({
  ...neutral,brake:tick>=350 && tick<840,gas:tick>=840,
  look:tick<20 || (again && tick>=540 && tick<560) ? -1 : tick>=500 && tick<520 ? 1 : 0,
})

type Rule=keyof typeof junctionRules
type Pair={
  junction:Junction
  seed?:number
  clean:Driver
  fault:Driver
  grade:1|2|3|4
  side?:'left'|'right'
  impact?:true
}

// Each pair starts in the same authored scene with the same traffic. The two
// alternate seeds separate forced braking from a simultaneous close pass.
const pairs:Record<Rule,Pair>={
  scan:{junction:'empty',clean:cross(0),fault:()=>({...go,look:1}),grade:4},
  stop:{junction:'stop',clean:stopAtLine(720),fault:cross(720),grade:2},
  snowbank:{junction:'winterYield',clean:winter(true),fault:winter(false),grade:3},
  yield:{junction:'right',seed:1900,clean:cross(30),fault:cross(0),grade:2,side:'right'},
  collision:{junction:'right',clean:cross(30),fault:cross(9),grade:1,side:'right',impact:true},
  nearMiss:{junction:'yield',clean:cross(25),fault:cross(17),grade:1,side:'right'},
  priorityEnd:{junction:'priority',clean:priority(true),fault:priority(false),grade:2,side:'right'},
  redLight:{junction:'signalsRed',clean:cross(840),fault:cross(16),grade:2},
  amberLight:{junction:'signalsAmber',clean:cross(0),fault:cross(9),grade:3},
  emergencyYield:{junction:'emergency',seed:1100,clean:cross(320),fault:cross(0),grade:2,side:'left'},
  emergencyContact:{junction:'emergency',clean:cross(320),fault:cross(13),grade:1,side:'left',impact:true},
  tramYield:{junction:'tramCrossing',clean:cross(600),fault:cross(0),grade:2,side:'left'},
  tramContact:{junction:'tramCrossing',clean:cross(600),fault:cross(16),grade:1,side:'left',impact:true},
  turnContact:{junction:'unsignaledTurn',clean:cross(30),fault:cross(0),grade:1,impact:true},
}

function checkPair(key:Rule,{junction,seed,clean,fault,grade,side,impact}:Pair) {
  const rule=junctionRules[key]
  // These three original no-contact passes require speeding. Retain the single-fault
  // archive check and verify both findings with the same controls under today's rules.
  const archive=junction==='right' && key==='yield' || key==='emergencyYield' || key==='tramYield'
  const good=drive(junction,clean,seed,archive)
  const bad=drive(junction,fault,seed,archive)
  expect(bad.state.outcome).toBe(impact ? 'collision' : 'finished')
  const control=junctions[junction].control
  const section=key==='yield' && (control==='B5'||control==='B6') ? junctionRules.yield.sections[control] : rule.section
  const result=checkRulePair(good,bad,key,{...rule,section},grade)
  const [event]=bad.state.events
  if(archive) {
    const current=newRecording(bad.record.seed,bad.record.scenarioId)
    const end=reconstruct({...current,inputs:bad.record.inputs}).at(-1)! as State
    expect(end.events).toEqual([expect.objectContaining({rule:'speed',limit:30}),event])
    expect(drive(junction,clean,seed).state).toMatchObject({outcome:'finished',events:[]})
  }
  expect(event.side).toBe(side)
  expect(result.faultFrames[event.tick].events).toEqual([event])
  if(side) expect(result.feedback.title).toContain(side==='left' ? 'vasemmalta' : 'oikealta')
  return {clean:good.state,fault:bad.state,event,...result}
}

for(const key of Object.keys(junctionRules) as Rule[]) {
  it('junction · '+key+' distinguishes a clean drive from one isolated fault',()=>{
    const {clean,fault,cleanFrames,faultFrames,event,feedback}=checkPair(key,pairs[key])
    if(key==='yield') expect(feedback.tip).toContain('Väistä oikealta tulevaa')
    if(key==='stop') {
      expect(clean.stoppedAtLine).toBe(true)
      expect(fault.stoppedAtLine).toBe(false)
      expect(faultFrames.some(f=>f.speed===0)).toBe(true)
    }
    if(key==='snowbank') {
      expect(cleanFrames[20].sawLeft).toBe(false)
      expect(clean.sawLeft).toBe(true)
      expect(fault.sawLeft).toBe(false)
    }
    if(key==='amberLight') {
      expect(cleanFrames.some(f=>f.amberCommitted)).toBe(true)
      expect(faultFrames[event.tick].amberCommitted).toBe(false)
    }
  })
}

it('links a left-side conflict under the yield sign to B5',()=>{
  const {feedback}=checkPair('yield',{junction:'yield',clean:cross(25),fault:cross(101),grade:2,side:'left'})
  expect(feedback.section).toContain('B5')
  expect(feedback.tip).not.toContain('Väistä oikealta tulevaa')
})

it('distinguishes a close pass after stopping from a missed STOP',()=>{
  const {fault,event}=checkPair('nearMiss',{junction:'stop',clean:stopAtLine(420),fault:stopAtLine(384),grade:1,side:'right'})
  expect(fault.stoppedAtLine).toBe(true)
  expect(event.closePass!.gap).toBeGreaterThan(0)
})

it('preserves the side of impact in rain',()=>{
  checkPair('collision',{junction:'rainYield',clean:cross(320),fault:cross(13),grade:1,side:'left',impact:true})
})

it('still requires yielding under B6 after a complete stop',()=>{
  const pullAway=(until:number):Driver=>{
    const stop=stopAtLine(until)
    return s=>s.tick<120 ? scanned(s.tick,go) : stop(s)
  }
  const {clean,fault,feedback}=checkPair('yield',{
    junction:'stop',clean:pullAway(720),fault:pullAway(275),grade:2,side:'right',
  })
  expect(clean.stoppedAtLine && fault.stoppedAtLine).toBe(true)
  expect(feedback.section).toContain('B6')
  expect(feedback.tip).not.toContain('Väistä oikealta tulevaa')
})
