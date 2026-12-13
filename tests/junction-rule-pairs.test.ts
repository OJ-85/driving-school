import {beforeAll,expect,it} from 'vitest'
import {assess} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {junctionRules,junctions,lineZ,neutral,type Input,type Junction,type State} from '../src/sim/intersection'
import {advanceSession,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {scanned} from './scan'

beforeAll(prepareCollisions)

type Driver=(s:State)=>Input
const go={...neutral,gas:true}
const brake={...neutral,brake:true}
const wait=(ticks:number):Driver=>s=>s.tick<ticks ? brake : go

function drive(junction:Junction,driver:Driver,seed=85) {
  const record=newRecording(seed,junctions[junction].id)
  let state=startRecording(record)
  if(state.world!=='street') throw Error('Expected junction')
  while(state.outcome==='driving') {
    const input=driver(state)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as State
  }
  return {state,record}
}

const scan=(driver:Driver):Driver=>s=>scanned(s.tick,driver(s))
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
    return {...neutral,brake:hold,gas:!hold && Math.round(s.speed*3.6)<29}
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
  nearMiss:{junction:'yield',clean:cross(25),fault:cross(23),grade:1,side:'right'},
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
  const good=drive(junction,clean,seed)
  const bad=drive(junction,fault,seed)
  expect(good.state).toMatchObject({outcome:'finished',events:[],eventTick:null})
  expect(assess(good.state)).toMatchObject({events:[],weakest:undefined})
  expect(bad.state.outcome).toBe(impact ? 'collision' : 'finished')
  expect(bad.state.events.map(e=>e.rule)).toEqual([key])
  const [event]=bad.state.events
  expect(event.side).toBe(side)
  expect(bad.state.eventTick).toBe(event.tick)

  // Exercise the same run-length encoding as saved history and seek to the
  // first frame with the finding. The preceding frame must still be clean.
  function replay({record,state}:ReturnType<typeof drive>) {
    const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
    expect(frames.at(-1)).toEqual(state)
    return frames
  }
  const cleanFrames=replay(good),faultFrames=replay(bad)
  expect(faultFrames[0]).toEqual(cleanFrames[0])
  expect(faultFrames[event.tick-1].events).toEqual([])
  expect(faultFrames[event.tick].events).toEqual([event])

  const {events,weakest,scores}=assess(bad.state)
  expect(weakest).toMatchObject({area:rule.area,grade})
  expect(scores.filter(row=>row.worst)).toHaveLength(1)
  expect(events).toHaveLength(1)
  const control=junctions[junction].control
  const section=key==='yield' && (control==='B5'||control==='B6') ? junctionRules.yield.sections[control] : rule.section
  expect(events[0]).toMatchObject({tick:event.tick,area:rule.area,severity:rule.severity,section})
  expect(events[0].title).toContain(rule.title)
  expect(events[0].tip).toContain(rule.tip)
  if(side) expect(events[0].title).toContain(side==='left' ? 'vasemmalta' : 'oikealta')
  return {clean:good.state,fault:bad.state,cleanFrames,faultFrames,event,feedback:events[0]}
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
  const {feedback}=checkPair('yield',{junction:'yield',clean:cross(25),fault:cross(123),grade:2,side:'left'})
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
