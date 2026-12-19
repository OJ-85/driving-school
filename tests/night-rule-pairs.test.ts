import {expect,it} from 'vitest'
import {nightDraft} from '../src/content/authored-night'
import {nightRoad,type NightState,type Species} from '../src/sim/night-road'
import {advanceSession,authoredRecording,newRecording,startRecording,type Recording} from '../src/sim/replay'
import {neutral,overlapsRoadUser,type Input} from '../src/sim/vehicle'
import {eventsFor} from '../src/learning/assessment'
import {nightGuide} from '../src/view/night-guide'
import {checkRulePair as checkDrives} from './rule-pair'

const {rules,triggers}=nightRoad
function drive(record:Recording,controls:(state:NightState)=>Partial<Input>) {
  let state=startRecording(record) as NightState
  while(state.outcome==='driving') {
    const input={...neutral,gas:true,...controls(state)}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as NightState
  }
  return {state,record}
}

function checkRulePair(...args:Parameters<typeof checkDrives<NightState>>) {
  const result=checkDrives(...args)
  const [clean,bad,rule]=args
  for(const language of ['fi','sv','en'] as const) {
    const guide=nightGuide(result.faultFrames,language,bad.record.inputs)!
    const [{title,tick,tip}]=eventsFor(bad.state,language)
    const checked=rule==='glare' || rule==='animalContact'
    expect(result.feedback.lawCheckedOn).toBe(checked ? '2026-12-19' : undefined)
    if(rule==='glare') expect(tip).toContain(String(triggers.glareDistance))
    expect(guide.timeline.find(m=>m.key===rule)).toEqual({key:rule,tick,label:title})
    expect(guide.describe(result.faultFrames[tick]).message).toBe(tip)
    const good=nightGuide(result.cleanFrames,language,clean.record.inputs)!
    expect(good.observations.find(m=>m.key==='spotted')?.tick).toBe(clean.state.spottedTick)
    if(rule==='animalMissed' || rule==='missed') {
      const report=bad.record.inputs.findIndex(i=>i.spotHazard)+1
      expect(guide.observations.find(m=>m.key==='rejected-'+report)?.tick).toBe(report)
      expect(guide.observations.some(m=>m.key==='spotted')).toBe(false)
    }
  }
  return result
}

function wildlife(species:Species,brakeAt:number,reportAt:number,lookAway=false) {
  return drive(newRecording(3720,nightRoad.scenarios[species].id),s=>{
    const brake=s.tick+1>=brakeAt && s.animal!.clearedAt===null
    const spotHazard=s.tick+1===reportAt
    return {brake,gas:!brake,highBeam:false,spotHazard,look:spotHazard && lookAway ? -1 : 0}
  })
}

// These are input frame numbers. The assertions below check each boundary
// against the moving car and pedestrian in the reconstructed drive.
const dip=347,restore=552,first=658,last=789
function meeting(dipAt=dip,restoreAt=restore,reportAt=first,lookAway=false) {
  return drive(newRecording(nightRoad.seed,nightRoad.scenarios.meeting.id),s=>{
    const tick=s.tick+1,spotHazard=tick===reportAt
    return {highBeam:tick<dipAt || tick>=restoreAt,spotHazard,look:spotHazard && lookAway ? 1 : 0}
  })
}
const gap=(s:NightState)=>s.z-s.oncomingZ
const ahead=(s:NightState)=>s.z-s.walkerZ

it('grades glare when the driver dips the lights one frame late',()=>{
  const {faultFrames,cleanFrames,feedback}=checkRulePair(meeting(),meeting(dip+1),'glare',rules.glare,2)
  expect(feedback.tick).toBe(dip)
  expect(gap(faultFrames[dip-1])).toBeGreaterThan(triggers.glareDistance)
  expect(gap(faultFrames[dip])).toBeLessThanOrEqual(triggers.glareDistance)
  expect(cleanFrames[dip].highBeam).toBe(false)
  expect(faultFrames[dip].highBeam).toBe(true)
})

it('allows high beams again only after the oncoming car has passed',()=>{
  const {faultFrames,cleanFrames,feedback}=checkRulePair(meeting(),meeting(dip,restore-1),'glare',rules.glare,2)
  expect(feedback.tick).toBe(restore-1)
  expect(gap(faultFrames[restore-1])).toBeGreaterThan(0)
  expect(gap(faultFrames[restore])).toBeLessThanOrEqual(0)
  expect(cleanFrames[restore].highBeam).toBe(true)
})

for(const [name,report,invalid,lookAway] of [
  ['too early',first,first-1,false],['too late',last,last+1,false],['looking away',first,first,true],
] as const) {
  it('rejects a pedestrian report made '+name,()=>{
    const clean=meeting(dip,Infinity,report),missed=meeting(dip,Infinity,invalid,lookAway)
    const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,missed,'missed',rules.missed,3)
    expect(ahead(cleanFrames[first-1])).toBeGreaterThan(triggers.dippedSight)
    expect(ahead(cleanFrames[first])).toBeLessThanOrEqual(triggers.dippedSight)
    expect(ahead(cleanFrames[last])).toBeGreaterThanOrEqual(3)
    expect(ahead(cleanFrames[last+1])).toBeLessThan(3)
    expect(clean.state.spottedTick).toBe(report)
    expect(missed.state.spottedTick).toBeNull()
    expect(ahead(faultFrames[feedback.tick-1])).toBeGreaterThan(0)
    expect(ahead(faultFrames[feedback.tick])).toBeLessThanOrEqual(0)
  })
}

it('uses the new beam range when the pedestrian is reported on the frame of the switch',()=>{
  const sighting=(restoreAt:number)=>meeting(dip,restoreAt,restore)
  const {cleanFrames,faultFrames}=checkRulePair(sighting(restore),sighting(restore+1),'missed',rules.missed,3)
  expect(ahead(cleanFrames[restore])).toBeGreaterThan(triggers.dippedSight)
  expect(ahead(cleanFrames[restore])).toBeLessThanOrEqual(triggers.highSight)
  expect(cleanFrames[restore].spottedTick).toBe(restore)
  expect(faultFrames[restore].spottedTick).toBeNull()
})

it('checks the first high-beam sighting in an editor recording with a nearer walker',()=>{
  const draft=nightDraft('meeting')
  if(draft.template!=='meeting') throw Error('Expected the night meeting')
  const sighting=(report:number)=>drive(authoredRecording({...draft,walkerDistanceM:95,walkerSpeed:2}),s=>
    ({highBeam:s.tick<60,spotHazard:s.tick+1===report}))
  const firstHigh=45
  const {cleanFrames,faultFrames}=checkRulePair(sighting(firstHigh),sighting(firstHigh-1),'missed',rules.missed,3)
  expect(ahead(cleanFrames[firstHigh-1])).toBeGreaterThan(triggers.highSight)
  expect(ahead(cleanFrames[firstHigh])).toBeLessThanOrEqual(triggers.highSight)
  expect(cleanFrames[firstHigh].spottedTick).toBe(firstHigh)
  expect(faultFrames[firstHigh].spottedTick).toBeNull()
})

// For seed 3720, fix the first frame in dipped-beam range, the last
// safe braking input and the first frame outside the view after an early stop.
for(const [species,report,brake,outside] of [
  ['moose',177,269,638],['deer',152,245,575],['reindeer',162,255,835],
] as const) {
  it('distinguishes the first visible frame for the '+species+' from a premature sighting',()=>{
    const clean=wildlife(species,brake,report),early=wildlife(species,brake,report-1)
    const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,early,'animalMissed',rules.animalMissed,3)
    const distance=(s:NightState)=>s.z-s.animal!.z
    expect(distance(cleanFrames[report-1])).toBeGreaterThan(triggers.dippedSight)
    expect(distance(cleanFrames[report])).toBeLessThanOrEqual(triggers.dippedSight)
    expect(clean.state.spottedTick).toBe(report)
    expect(early.state.spottedTick).toBeNull()
    expect(distance(faultFrames[feedback.tick-1])).toBeGreaterThan(0)
    expect(distance(faultFrames[feedback.tick])).toBeLessThanOrEqual(0)
    expect(early.state.outcome).toBe('finished')
  })

  it('requires a forward gaze to report the '+species+' in range',()=>{
    const clean=wildlife(species,brake,report),averted=wildlife(species,brake,report,true)
    const {cleanFrames,faultFrames}=checkRulePair(clean,averted,'animalMissed',rules.animalMissed,3)
    expect(cleanFrames[report].gaze).toBe('forward')
    expect(faultFrames[report].gaze).not.toBe('forward')
    expect(faultFrames[report].animal).toEqual(cleanFrames[report].animal)
    expect(averted.state.spottedTick).toBeNull()
  })

  it('stops accepting a report as the '+species+' leaves the forward view after crossing',()=>{
    const earlyStop=(tick:number)=>wildlife(species,report-5,tick)
    const {cleanFrames,faultFrames}=checkRulePair(earlyStop(outside-1),earlyStop(outside),'animalMissed',rules.animalMissed,3)
    const margin=(s:NightState)=>(s.z-s.animal!.z)*.65-Math.abs(s.animal!.x-s.x)
    const before=cleanFrames[outside-1],after=faultFrames[outside]
    expect(before.animal!.clearedAt).not.toBeNull()
    expect(before.z-before.animal!.z).toBeLessThan(triggers.dippedSight)
    expect(after.z-after.animal!.z).toBeGreaterThan(3)
    expect(margin(before)).toBeGreaterThanOrEqual(0)
    expect(margin(after)).toBeLessThan(0)
    expect(before.spottedTick).toBe(outside-1)
    expect(after.spottedTick).toBeNull()
  })

  it('isolates a one-frame delay in braking after reporting the '+species,()=>{
    const clean=wildlife(species,brake,report),late=wildlife(species,brake+1,report)
    const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,late,'animalContact',rules.animalContact,1)
    const {halfLength,halfWidth}=nightRoad.scenarios[species].animal
    const contact=(s:NightState)=>overlapsRoadUser(s,s.animal!.x,s.animal!.z,halfLength,halfWidth)
    expect(cleanFrames[brake-1]).toEqual(faultFrames[brake-1])
    expect(clean.state.spottedTick).toBe(report)
    expect(late.state.spottedTick).toBe(report)
    expect(clean.state.animal!.clearedAt).not.toBeNull()
    expect(cleanFrames.some(contact)).toBe(false)
    expect(contact(faultFrames[feedback.tick-1])).toBe(false)
    expect(contact(faultFrames[feedback.tick])).toBe(true)
    expect(late.state.outcome).toBe('collision')
    expect(late.state.tick).toBe(feedback.tick)
  })
}
