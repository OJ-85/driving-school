import {beforeAll,expect,it} from 'vitest'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {sectionLabel} from '../src/content/law-reviews'
import {examRoadText} from '../src/content/exam-road-text'
import {reviews} from '../src/content/finlex-reviews.json'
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
  expect(feedback).toMatchObject({practiceId:drills.exit.id,lawCheckedOn:'2026-12-19'})
  const saved=assess(bad.state)
  for(const lang of ['sv','en'] as const) {
    const report=assess(bad.state,lang)
    expect(translateSavedAssessment(saved,bad.state,lang)).toEqual(report)
    const [event]=report.events
    expect(event.tip).toContain(examRoadText[lang].exitRules[rule].tip)
    const part=rule==='secure'?1:2
    const reference=sectionLabel(event.section,lang)
    expect(reference).toContain(lang==='sv'?'41 § '+part+' mom.':'section 41, subsection '+part)
    expect(reference).not.toMatch(/harjoitu| ja /)
  }
  return {cleanFrames,faultFrames,english:assess(bad.state,'en').events[0].tip}
}

it('tracks all three exit decisions against the reviewed provision',()=>{
  const rows=reviews.flatMap(review=>Object.entries(review.rules??{})).filter(([key])=>key.startsWith('vehicle-exit.'))
  expect(rows).toEqual(Object.keys(exitConfig.rules).map(key=>['vehicle-exit.'+key,['41']]))
})

it.each(['mirror','shoulder'] as const)('requires the left %s independently at door opening',key=>{
  const {english}=pair({},{[key]:null},'look',normal,3)
  expect(english).toContain(key==='mirror'?'You missed the left mirror check.':'You missed the left blind spot check.')
  expect(english).not.toContain(key==='mirror'?'You missed the left blind spot check.':'You missed the left mirror check.')
  expect(english).toContain('last '+exitConfig.lookSeconds+' seconds')
})

it.each(['mirror','shoulder'] as const)('accepts the last valid %s check but rejects one tick older',key=>{
  const limit=normal-exitConfig.lookSeconds*HZ
  const {cleanFrames,faultFrames,english}=pair({[key]:limit},{[key]:limit-1},'look',normal,3)
  expect(english).toContain(key==='mirror'?'left mirror too early':'left blind spot too early')
  expect(english).not.toContain('You missed')
  const index=key==='mirror'?0:1
  const fresh=exitGuide(cleanFrames,'en')!.checks[index]
  const stale=exitGuide(faultFrames,'en')!.checks[index]
  expect(fresh).toMatchObject({tick:limit})
  expect(fresh.label).not.toContain('Too early')
  expect(stale).toEqual({key:fresh.key,label:fresh.label+' · Too early',tick:limit-1})
})

it.each(['no brake','brake released','engine running'] as const)('checks the car when leaving with %s',secure=>{
  const {faultFrames,english}=pair({},{secure},'secure',normal+1,2)
  expect(faultFrames[normal].exit!.openedAt).toBe(normal)
  const guide=exitGuide(faultFrames,'en')!
  expect(guide.describe(faultFrames[normal+1]).message).toBe(english)
  expect(english.includes('The engine was still running.')).toBe(secure==='engine running')
  expect(english.includes('The parking brake was off.')).toBe(secure!=='engine running')
})

it('distinguishes the last blocked frame from the first clear frame despite both checks',()=>{
  const checks={mirror:clear-3,shoulder:clear-2}
  const {cleanFrames,faultFrames,english}=pair({...checks,open:clear},{...checks,open:clear-1},'traffic',clear-1,1)
  expect(english).toContain('beside the door')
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
  expect(assess(end,'en').events[0].tip).toContain('You missed the left mirror check.')
  for(const [language,missing] of [['fi','Ei katsetta'],['sv','Ingen blick'],['en','No check']] as const){
    const guide=exitGuide(frames,language)!
    expect(guide.checks[0]).toMatchObject({key:'mirror-left',missing})
    expect(guide.checks[0]).not.toHaveProperty('tick')
    expect(guide.checks[1]).toMatchObject({key:'shoulder-left',tick:normal-1})
  }
})

it('translates only known old reports without adding reconstructed details, dates or citations',()=>{
  for(const [changes,key,section,title] of [
    [{mirror:null},'look','Autosta poistumisen havainnointi','Ovi avattiin tarkistamatta liikennettä'],
    [{secure:'no brake'},'secure','Harjoitusauton pysäköinti','Auto jäi varmistamatta'],
    [{open:180,mirror:170,shoulder:175},'traffic','Tieliikennelaki 41 §','Ovi esti pyöräilijän ohituksen'],
  ] as const) {
    const {state}=drive(changes)
    const saved=assess(state)
    const [event]=saved.events
    if(key==='traffic') expect(assess(state,'en').events[0].tip).toContain('approaching from behind')
    delete event.lawCheckedOn
    Object.assign(event,{title,section,tip:exitConfig.rules[key].tip})
    for(const lang of ['en','sv'] as const) {
      const report=translateSavedAssessment(saved,state,lang)
      expect(report.events[0]).toEqual({...event,...examRoadText[lang].exitRules[key]})
      expect(report.weakest?.worst).toEqual(report.events[0])
    }
    event.tip='Oma huomio'
    expect(translateSavedAssessment(saved,state,'sv').events[0]).toEqual(event)
  }
})
