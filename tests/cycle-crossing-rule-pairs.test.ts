import {beforeAll,expect,it} from 'vitest'
import {cycleCrossingId as signed,unsignedCycleId as unsigned,unsignedCycleText} from '../src/content/cycle-crossing-practice'
import {freeCycleCrossing as path,freeCyclePassText,freeCycleStrength} from '../src/content/free-driving'
import {assess,eventsFor} from '../src/learning/assessment'
import {prepareCollisions,riderFootprints} from '../src/sim/collisions'
import {cycleTurn} from '../src/sim/cycle-turn'
import {stepFreeDrive,type FreeDriveState} from '../src/sim/free-driving'
import {junctionRules} from '../src/sim/intersection'
import {newRecording,startRecording} from '../src/sim/replay'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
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
    {...(hit ? cycleTurn.rules.contact : cycleTurn.rules.yield),section:'liite 3.2, B7',
      ...(id===unsigned && {section:'4 §',tip:unsignedCycleText.fi.tip})}
  const result=checkRulePair(clean,bad,rule,spec,rule==='cycleYield' ? 2 : 1)
  expect(bad.state.outcome).toBe(hit ? 'collision' : 'finished')
  for(const lang of ['fi','sv','en'] as const) {
    const [row]=eventsFor(bad.state,lang)
    expect(row).toMatchObject({practiceId:id,tick:result.feedback.tick,section:spec.section})
    const strength=id===signed ? freeCycleStrength[lang] : unsignedCycleText[lang].strength
    expect(assess(clean.state,lang).scores.map(s=>s.strength)).toContain(strength)
  }
  return result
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
  const {cleanFrames,faultFrames}=pair(unsigned,'cycleContact',release(208),release(209))
  const stationary=(frames:FreeDriveState[])=>Math.max(...frames.map(f=>f.cyclist!.entry!.stationaryTicks))
  expect(stationary(cleanFrames)).toBe(HZ-1)
  expect(stationary(faultFrames)).toBe(HZ)
  const first=(frames:FreeDriveState[])=>frames.find(f=>f.cyclist!.entry!.committed)!
  expect(first(cleanFrames).z).toBeLessThan(path.z-5)
  expect(first(faultFrames).z).toBeGreaterThanOrEqual(path.z+6)
  expect(first(faultFrames).cyclist!.entry!.stationaryTicks).toBe(HZ)
})

it('unsigned · counts a look only before the front of the car reaches the path',()=>{
  for(const look of [224,225]) {
    const run=drive(unsigned,s=>({gas:s.speed<5,look:s.tick===look ? -1 : 0}))
    const frame=replayDrive(run)[look+1]
    expect(frame.gaze).toBe('left')
    expect(frame.z-path.z>2.2).toBe(look===224)
    expect(frame.cyclist!.entry!.observed).toBe(look===224)
    expect(run.state.events).toEqual([])
    expect(assess(run.state).scores.some(s=>s.strength===unsignedCycleText.fi.strength)).toBe(look===224)
  }
})
