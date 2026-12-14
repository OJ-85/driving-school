import {beforeAll,expect,it} from 'vitest'
import {assess} from '../src/learning/assessment'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {drills} from '../src/sim/practice'
import {advanceSession,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {exitConfig,exitCyclistZ} from '../src/sim/vehicle-exit'
import {exitGuide} from '../src/view/exit-guide'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)

// Both drives use the same cyclist and door position. Tick 280 is the first
// clear frame for this seed. Wait longer for the observation expiry tests.
const clear=280, normal=360
type Changes={
  mirror?:number|null
  shoulder?:number|null
  secure?:'no brake'|'brake released'|'engine running'
  open?:number
}
function drive({open=normal,mirror=normal-2,shoulder=normal-1,secure}:Changes) {
  const record=newRecording(84,drills.exit.id)
  const initial=startRecording(record)
  if(initial.world!=='course' || !initial.exit) throw Error('Expected exit exercise')
  let state=initial
  for(let tick=1;tick<=open+1 && state.outcome==='driving';tick++) {
    const input:Input={...neutral}
    if(tick===1 && secure!=='no brake') input.cabin='parking-brake'
    if(tick===2 && secure!=='engine running') input.cabin='stop-engine'
    if(tick===3 && secure==='brake released') input.parkingBrake=false
    if(tick===mirror) input.check='mirror-left'
    if(tick===shoulder) input.check='shoulder-left'
    if(tick===open) input.cabin='open-driver-door'
    if(tick===open+1) input.cabin='leave-vehicle'
    record.inputs.push(input)
    const next=advanceSession(state,input,record.version)
    if(next.world!=='course') throw Error('Unexpected change of exercise')
    state=next
  }
  return {state,record}
}

function pair(clean:Changes,fault:Changes,rule:keyof typeof exitConfig.rules,tick:number,grade:number) {
  const good=drive(clean),bad=drive(fault)
  expect(good.state).toMatchObject({outcome:'finished',eventTick:null,exit:{events:[]}})
  expect(assess(good.state)).toMatchObject({events:[],weakest:undefined})
  expect(bad.state).toMatchObject({outcome:rule==='traffic'?'danger':'finished',eventTick:tick,exit:{events:[{tick,rule}]}})
  const cleanFrames=replayDrive(good),faultFrames=replayDrive(bad)
  expect(cleanFrames[0]).toEqual(faultFrames[0])
  expect(faultFrames[tick-1].exit!.events).toEqual([])
  expect(faultFrames[tick].exit!.events).toEqual([{tick,rule}])
  const feedback=checkFinding(faultFrames.at(-1)!,tick,exitConfig.rules[rule],grade)
  expect(feedback.practiceId).toBe(drills.exit.id)
  return {cleanFrames,faultFrames}
}

it.each(['mirror','shoulder'] as const)('requires the left %s independently at door opening',key=>{
  pair({},{[key]:null},'look',normal,3)
})

it.each(['mirror','shoulder'] as const)('accepts the last valid %s check but rejects one tick older',key=>{
  const limit=normal-exitConfig.lookSeconds*HZ
  const {cleanFrames,faultFrames}=pair({[key]:limit},{[key]:limit-1},'look',normal,3)
  const index=key==='mirror'?0:1
  const fresh=exitGuide(cleanFrames,'en')!.checks[index]
  const stale=exitGuide(faultFrames,'en')!.checks[index]
  expect(fresh).toMatchObject({tick:limit})
  expect(fresh.label).not.toContain('Too early')
  expect(stale).toEqual({key:fresh.key,label:fresh.label+' · Too early',tick:limit-1})
})

it.each(['no brake','brake released','engine running'] as const)('checks the car when leaving with %s',secure=>{
  const {faultFrames}=pair({},{secure},'secure',normal+1,2)
  expect(faultFrames[normal].exit!.openedAt).toBe(normal)
  const guide=exitGuide(faultFrames,'en')!
  expect(guide.describe(faultFrames[normal+1]).message).toBe(secure==='engine running'
    ? 'The engine was still running.' : 'The parking brake was off.')
})

it('distinguishes the last blocked frame from the first clear frame despite both checks',()=>{
  const checks={mirror:clear-3,shoulder:clear-2}
  const {cleanFrames,faultFrames}=pair({...checks,open:clear},{...checks,open:clear-1},'traffic',clear-1,1)
  expect(exitCyclistZ(faultFrames[clear-1].exit!,clear-1)).toBeGreaterThanOrEqual(exitConfig.cyclist.clearAt)
  expect(exitCyclistZ(cleanFrames[clear].exit!,clear)).toBeLessThan(exitConfig.cyclist.clearAt)
  expect(faultFrames[clear-1].exit!.leftAt).toBeNull()
  expect(cleanFrames[clear+1].exit!.leftAt).toBe(clear+1)
  const safe=exitGuide(cleanFrames,'en')!,blocked=exitGuide(faultFrames,'en')!
  expect(safe.timeline.map(m=>[m.key,m.tick])).toEqual([['bike',clear],['door',clear],['left',clear+1]])
  expect(blocked.timeline.map(m=>m.key)).toEqual(['door','blocked'])
  expect(safe.describe(cleanFrames[clear-1]).label).toBe('The cyclist is beside the door.')
  expect(safe.describe(cleanFrames[clear]).label).toBe('Cyclist passed the door')
})

it('keeps the checks from door opening when the driver looks again afterwards',()=>{
  const {record}=drive({mirror:null})
  const leave=record.inputs.pop()!
  record.inputs.push({...neutral,check:'mirror-left'},leave)
  const frames=reconstruct(record)
  const end=frames.at(-1)!
  expect(end).toMatchObject({exit:{mirrorTick:normal+1,openedAt:normal}})
  for(const [language,missing] of [['fi','Ei katsetta'],['sv','Ingen blick'],['en','No check']] as const){
    const guide=exitGuide(frames,language)!
    expect(guide.checks[0]).toMatchObject({key:'mirror-left',missing})
    expect(guide.checks[0]).not.toHaveProperty('tick')
    expect(guide.checks[1]).toMatchObject({key:'shoulder-left',tick:normal-1})
  }
})
