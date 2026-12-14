import {beforeAll,expect,it} from 'vitest'
import driver from '../scripts/exam-driver'
import {assessmentText} from '../src/content/assessment-translations'
import {examFile,examVariants} from '../src/content/exam-scenarios'
import {eventsFor} from '../src/learning/assessment'
import {examVerdict,finishExamStage} from '../src/learning/exam'
import {prepareCollisions} from '../src/sim/collisions'
import {crossings} from '../src/sim/crossing'
import {route,streetIndex} from '../src/sim/exam-road'
import {stepRoad,type RouteRule,type RouteState} from '../src/sim/exam-route'
import {junctionRules} from '../src/sim/intersection'
import {newRecording,startRecording} from '../src/sim/replay'
import {nearChildren,schoolText,schoolZone} from '../src/sim/school-zone'
import {neutral,type Input} from '../src/sim/vehicle'
import {residentialExamGuide} from '../src/view/residential-exam-guide'
import {checkRulePair} from './rule-pair'

beforeAll(prepareCollisions)

type Change=(state:RouteState,cutoff:number)=>Partial<Input>|undefined
const grades:Record<RouteRule,number>={limit:3,children:3,stop:2,yield:2,nearMiss:1,contact:1}
function spec(rule:RouteRule) {
  if(rule==='stop') return junctionRules.stop
  if(rule==='limit' || rule==='children') {
    const source=schoolZone.rules[rule]
    return {...source,tip:schoolText(source.tip,examFile.triggers.cautionSpeed)}
  }
  return crossings.rules[rule]
}

function drive(change:Change,cutoff:number) {
  // A slow walker makes it possible to obstruct the crossing without also
  // causing a near miss. Keep the same seed across both sides of every pair.
  const record=newRecording(1972,examFile.activeScenarioId)
  let state=startRecording(record) as RouteState
  while(state.outcome==='driving') {
    const controls=state.parking ? driver(state) : change(state,cutoff) ?? driver(state)
    const input={...neutral,...controls}
    record.inputs.push(input)
    state=stepRoad(state,input,record.version)
  }
  return {state,record}
}

function pair(rule:RouteRule,at:number,change:Change,safe:number,fault:number) {
  const clean=drive(change,safe),bad=drive(change,fault)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,bad,rule,spec(rule),grades[rule])
  expect(clean.state.parking?.outcome).toBe('finished')
  expect(bad.state.outcome).toBe(rule==='contact' ? 'collision' : rule==='nearMiss' ? 'danger' : 'finished')
  const stage=finishExamStage(bad.state,bad.record)
  for(const kind of ['short','full'] as const) {
    const verdict=examVerdict([stage],kind)
    if(rule==='contact' || rule==='nearMiss') {
      expect(verdict.complete).toBe(true)
      expect(verdict.reason).toBe(rule==='contact' ? assessmentText.fi.interruption : assessmentText.fi.danger)
    } else expect(verdict.complete).toBe(false)
  }
  const event=bad.state.events[0]
  for(const language of ['fi','sv','en'] as const) {
    const guide=residentialExamGuide(faultFrames,language,bad.record.inputs)!
    const [rated]=eventsFor(bad.state,language)
    expect(guide.timeline).toContainEqual({key:rule+'-'+event.tick,tick:event.tick,label:rated.title})
    expect(guide.describe(faultFrames[event.tick]).message).toBe(rated.tip)
    expect(guide.observations.every(m=>m.tick<=bad.state.tick)).toBe(true)
  }
  expect(event.at).toBe(at)
  expect(feedback.title).toContain((at/1000).toLocaleString('fi')+' km')
  const cut=Math.min(safe,fault)
  expect(cleanFrames[cut]).toEqual(faultFrames[cut])
  expect(feedback.tick).toBeGreaterThan(cut)
  return {event,before:faultFrames[event.tick-1],frame:faultFrames[event.tick],clean:clean.state}
}
const cruise=(s:RouteState,target:number)=>({gas:s.speed*3.6<target,brake:s.speed*3.6>target+.5})

// A single extra tick of acceleration in each posted section.
for(const [i,tick] of [1229,10946,19888,29947,39867,48500].entries()) {
  const {at,name,limit}=route.streets[i]
  it('grades the first excess speed on '+name,()=>{
    const {before,frame}=pair('limit',at,(s,t)=>s.distance>=at+110 && s.tick<t ? {gas:true} : undefined,tick-1,tick)
    expect(streetIndex(frame.distance+2.2)).toBe(i)
    expect(before.speed*3.6).toBeLessThanOrEqual(limit)
    expect(frame.speed*3.6).toBeGreaterThan(limit)
  },30000)
}

for(const [i,tick] of [[2,18920],[5,47532]] as const) {
  const {at,name,limit}=route.streets[i]
  it('checks the front bumper at the lower limit on '+name,()=>{
    const {before,frame}=pair('limit',at,(s,t)=>s.distance>=at-45 && s.tick<t ? cruise(s,38.5) : undefined,tick-1,tick)
    expect(before.distance+2.2).toBeLessThan(at)
    expect(frame.distance+2.2).toBeGreaterThanOrEqual(at)
    expect(frame.speed*3.6).toBeGreaterThan(limit)
    expect(frame.speed*3.6).toBeLessThan(route.streets[i-1].limit)
  },30000)
}

for(const [i,tick] of [16911,45690].entries()) {
  const line=route.stopLines[i]
  it('requires a complete stop at '+line+' m',()=>{
    const {before,frame,clean}=pair('stop',line,(s,t)=>s.tick>=t && s.distance<line+1 ? {gas:true} : undefined,tick,tick-1)
    expect(clean.stopsMade).toEqual(route.stopLines)
    expect(frame.stopsMade).not.toContain(line)
    expect(before.distance+2.2).toBeLessThanOrEqual(line)
    expect(frame.distance+2.2).toBeGreaterThan(line)
    expect(frame.speed).toBeGreaterThan(0)
  },30000)
}

it('separates the school exercise target from the street limit',()=>{
  const at=route.schoolGate
  const {before,frame}=pair('children',at,(s,t)=>s.distance>=at-45 && s.tick<t ? cruise(s,28.5) : undefined,21952,21953)
  const children=examVariants[frame.variant].traffic.children
  expect(nearChildren(at-before.distance,children,examFile.triggers)).toBe(false)
  expect(nearChildren(at-frame.distance,children,examFile.triggers)).toBe(true)
  expect(frame.speed*3.6).toBeGreaterThan(examFile.triggers.cautionSpeed)
  expect(frame.speed*3.6).toBeLessThan(route.streets[streetIndex(frame.distance+2.2)].limit)
},30000)

for(const [crossing,near,contact] of [['koivu',269,314],['puisto',35534,35583]] as const) {
  const at=route.crosswalkAt.get(crossing)!
  const slow:Change=(s,t)=>s.distance>=at-50 && s.distance<at+10 ? cruise(s,s.tick<t ? 26 : 16) : undefined
  it('distinguishes a close pass from contact at '+at+' m',()=>{
    const {event,frame}=pair('nearMiss',at,slow,near-1,near)
    expect(event.closePass!.gap).toBeGreaterThan(0)
    expect(event.closePass!.gap).toBeLessThanOrEqual(crossings.triggers.nearMissClearance)
    expect(event.closePass!.speedKmh).toBeGreaterThanOrEqual(crossings.triggers.nearMissSpeedKmh)
    expect(frame.walkers.find(w=>w.at===at)?.waitingForCar).toBe(false)
    const hit=pair('contact',at,slow,near-1,contact)
    expect(hit.event.closePass).toBeUndefined()
    expect(hit.frame.walkers.find(w=>w.at===at)?.waitingForCar).toBe(false)
  },30000)
}

const second=route.crosswalkAt.get('lehmus')!
const approach:Change=(s,t)=>{
  if(s.distance<second-50 || s.distance>=second+10) return
  if(s.tick<t) return cruise(s,39.1)
  return s.speed>1.3 ? {brake:true} : cruise(s,4.2)
}
for(const [rule,tick] of [['contact',13271],['yield',13272]] as const) {
  it('isolates '+rule+' at the second crossing',()=>{
    const {before,frame,event}=pair(rule,second,approach,13257,tick)
    expect(event.closePass).toBeUndefined()
    expect(before.walkers[1].waitingForCar).toBe(false)
    expect(frame.walkers[1].waitingForCar).toBe(rule==='yield')
    if(rule==='yield') expect(frame.walkers[1].x).toBe(before.walkers[1].x)
    else expect(frame.walkers[1].x).toBeLessThan(before.walkers[1].x)
  },30000)
}
