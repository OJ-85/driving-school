import {beforeAll,expect,it} from 'vitest'
import {cycleCrossingId as signed,cycleCrossingText,unsignedCycleId as unsigned,unsignedCycleText} from '../src/content/cycle-crossing-practice'
import {freeCycleCrossing as path,freeCyclePassText,freeCycleStrength} from '../src/content/free-driving'
import {assess,eventsFor} from '../src/learning/assessment'
import {prepareCollisions,riderFootprints} from '../src/sim/collisions'
import {cycleTurn} from '../src/sim/cycle-turn'
import {stepFreeDrive,type FreeDriveState} from '../src/sim/free-driving'
import {junctionRules} from '../src/sim/intersection'
import {newRecording,startRecording} from '../src/sim/replay'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {cycleCrossingGuide} from '../src/view/cycle-crossing-guide'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)

type Control=(s:FreeDriveState)=>Partial<Input>
function drive(id:string,control:Control,seed=85) {
  const record=newRecording(seed,id)
  let state=startRecording(record) as FreeDriveState
  while(state.outcome==='driving') {
    const input={...neutral,...control(state)}
    record.inputs.push(input)
    state=stepFreeDrive(state,input)
  }
  return {record,state}
}

type Fault='cycleYield'|'cycleContact'|'cycleNearMiss'
function pair(id:string,rule:Fault,safe:Control,unsafe:Control,seed=85) {
  const clean=drive(id,safe,seed),bad=drive(id,unsafe,seed)
  const hit=rule==='cycleContact'
  const spec=rule==='cycleNearMiss' ?
    {...junctionRules.nearMiss,...freeCyclePassText.fi,section:'Harjoituksen turvaväli pyöräilijään'} :
    {...(hit ? cycleTurn.rules.contact : cycleTurn.rules.yield),section:'8 § ja liite 3.2, B7',
      ...(id===unsigned && {section:'4 § ja 24 § 4 mom.',tip:unsignedCycleText.fi.tip})}
  const result=checkRulePair(clean,bad,rule,spec,rule==='cycleYield' ? 2 : 1)
  expect(bad.state.outcome).toBe(hit ? 'collision' : 'finished')
  for(const lang of ['fi','sv','en'] as const) {
    const [row]=eventsFor(bad.state,lang)
    expect(row).toMatchObject({practiceId:id,tick:result.feedback.tick,section:spec.section})
    if(rule==='cycleNearMiss') expect(row.lawCheckedOn).toBeUndefined()
    else {
      expect(row.lawCheckedOn).toBe('2026-12-19')
      expect(row.tip).toContain((id===signed ? cycleCrossingText : unsignedCycleText)[lang].priority)
    }
    const guide=cycleCrossingGuide(result.faultFrames,lang,bad.record.inputs)!
    expect(guide.timeline).toContainEqual({tick:row.tick,key:rule+'-'+row.tick,label:row.title})
    expect(guide.describe(result.faultFrames[row.tick]).message).toBe(row.tip)
    expect(guide.timeline.every(m=>m.tick<=bad.state.tick)).toBe(true)
    const good=cycleCrossingGuide(result.cleanFrames,lang,clean.record.inputs)!
    expect(good.timeline.some(m=>m.key.startsWith('cycle'))).toBe(false)
    const strength=id===signed ? freeCycleStrength[lang] : unsignedCycleText[lang].strength
    expect(assess(clean.state,lang).scores.map(s=>s.strength)).toContain(strength)
  }
  return {...result,cleanInputs:clean.record.inputs,badInputs:bad.record.inputs}
}

// The car approaches at 5 m/s. Only the release time changes between drives.
const release=(until:number):Control=>({speed,tick})=>({
  gas:tick<120 && speed<5 || tick>=until,brake:tick>=120 && tick<until,look:tick===45 ? -1 : 0,
})

for(const [id,seed,lastContact,firstSafe] of [[signed,85,130,134],[signed,1960,128,132],[unsigned,85,259,268]] as const) {
  it(id+' seed '+seed+' · distinguishes contact and a close pass one tick apart',()=>{
    const hit=pair(id,'cycleContact',release(firstSafe),release(lastContact),seed)
    const {faultFrames,feedback}=pair(id,'cycleNearMiss',release(firstSafe),release(lastContact+1),seed)
    expect(faultFrames[lastContact]).toEqual(hit.faultFrames[lastContact])
    expect(hit.faultFrames.at(-1)!.tick).toBe(hit.feedback.tick)
    expect(hit.faultFrames.at(-1)!.cyclePass).toBeNull()
    // The minimum is published only once the gap opens. The event must
    // still identify the closest frame when a saved drive is reopened.
    const closest=faultFrames[feedback.tick]
    expect(closest.events).toEqual([])
    expect(closest.cyclePass?.tick).toBe(feedback.tick)
    expect(faultFrames.find(f=>f.events.length)!.tick).toBeGreaterThan(feedback.tick)
    const gap=closest.cyclePass!.closePass.gap
    expect(gap).toBeGreaterThan(0)
    expect(feedback.tip).toContain(Math.round(gap*100)+' cm')
    expect(feedback.tip).toContain(Math.round(closest.speed*3.6)+' km/h')
  })

  it(id+' seed '+seed+' · locates the last unsafe release before the cyclist clears the car',()=>{
    const {faultFrames,cleanFrames}=pair(id,'cycleNearMiss',release(firstSafe),release(firstSafe-1),seed)
    const bike=riderFootprints.bicycle
    const clearance=(frames:FreeDriveState[])=>frames.reduce((min,f)=>Math.min(min,Math.hypot(
      Math.max(0,Math.abs(f.x-f.cyclist!.x)-.9-bike.y),Math.max(0,Math.abs(f.z-path.z)-2.2-bike.x))),Infinity)
    expect(clearance(cleanFrames)).toBeGreaterThan(.5)
    expect(clearance(faultFrames)).toBeLessThanOrEqual(.5)
    expect(cleanFrames[firstSafe-1]).toEqual(faultFrames[firstSafe-1])
  })
}

it('B7 · stops the bicycle without an impact or a close pass',()=>{
  const approach=(start:number):Control=>({tick,speed})=>({
    gas:tick<start || tick>240 && speed<5,brake:tick>=start && tick<=240,
  })
  const {faultFrames,feedback}=pair(signed,'cycleYield',approach(113),approach(117))
  expect(faultFrames[feedback.tick-1].cyclist!.heldUp).toBe(false)
  expect(faultFrames[feedback.tick].cyclist).toMatchObject({braking:true,heldUp:true})
  expect(faultFrames.some(f=>f.cyclist!.braking && f.cyclist!.speed===0)).toBe(true)
  expect(faultFrames.at(-1)!.cyclist!.yielded).toBe(false)
})

it('unsigned · distinguishes 59 stationary ticks from a full second before restarting',()=>{
  const {cleanFrames,faultFrames,cleanInputs,badInputs}=pair(unsigned,'cycleContact',release(208),release(209))
  const stationary=(frames:FreeDriveState[])=>Math.max(...frames.map(f=>f.cyclist!.entry!.stationaryTicks))
  expect(stationary(cleanFrames)).toBe(HZ-1)
  expect(stationary(faultFrames)).toBe(HZ)
  const first=(frames:FreeDriveState[])=>frames.find(f=>f.cyclist!.entry!.committed)!
  expect(first(cleanFrames).z).toBeLessThan(path.z-5)
  expect(first(faultFrames).z).toBeGreaterThanOrEqual(path.z+6)
  expect(first(faultFrames).cyclist!.entry!.stationaryTicks).toBe(HZ)
  for(const [frames,inputs,t] of [[cleanFrames,cleanInputs,208],[faultFrames,badInputs,209]] as const) {
    const guide=cycleCrossingGuide(frames,'en',inputs)!
    const commit=guide.timeline.find(m=>m.key==='commit')!
    const restart=guide.timeline.find(m=>m.key.startsWith('restart-'))!
    expect(commit.tick).toBe(first(frames).tick)
    expect(guide.describe(first(frames)).reading.includes('1 s')).toBe(t===209)
    expect(restart.tick<commit.tick).toBe(t===208)
    expect(frames[restart.tick-1].speed).toBeLessThan(.05)
    expect(frames[restart.tick].speed).toBeGreaterThanOrEqual(.05)
  }
})

it('unsigned · counts a look only before the front of the car reaches the path',()=>{
  for(const look of [224,225]) {
    const run=drive(unsigned,s=>({gas:s.speed<5,look:s.tick===look ? -1 : 0}))
    const frames=replayDrive(run),frame=frames[look+1]
    expect(frame.gaze).toBe('left')
    expect(frame.z-path.z>2.2).toBe(look===224)
    expect(frame.cyclist!.entry!.observed).toBe(look===224)
    const guide=cycleCrossingGuide(frames,'en',run.record.inputs)!
    expect(guide.checks[0]).toMatchObject({tick:look+1,key:look===224?'look':'late'})
    expect(run.state.events).toEqual([])
    expect(assess(run.state).scores.some(s=>s.strength===unsignedCycleText.fi.strength)).toBe(look===224)
  }
})

it('unsigned · lets a waiting driver review when the bicycle cleared the car',()=>{
  const run=drive(unsigned,release(500))
  const frames=replayDrive(run)
  expect(run.state.events).toEqual([])
  const guide=cycleCrossingGuide(frames,'en',run.record.inputs)!
  const moment=(key:string)=>guide.observations.find(m=>m.key.startsWith(key))!.tick
  const clear=moment('clear')
  const behind=(f:FreeDriveState)=>f.cyclist!.x-riderFootprints.bicycle.y<=f.x+.9
  expect(behind(frames[clear-1])).toBe(true)
  expect(behind(frames[clear])).toBe(false)
  expect(moment('entry')).toBeLessThan(clear)
  expect(moment('restart-')).toBeGreaterThan(clear)
  expect(moment('pass')).toBeGreaterThan(moment('restart-'))
})
