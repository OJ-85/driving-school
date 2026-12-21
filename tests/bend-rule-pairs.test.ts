import {beforeAll,expect,it} from 'vitest'
import {corner, type BendSection} from '../src/content/corner-track'
import {riskReview} from '../src/content/risk-feedback'
import {keyboardSteer} from '../src/controls/steering'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {drills} from '../src/sim/practice'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {bendMotion} from '../src/sim/risk-track-guidance'
import {neutral,type Input} from '../src/sim/vehicle'
import {bendGuide} from '../src/view/bend-guide'
import {handlingReplay} from '../src/view/handling-review'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)
type Variant='cornerDry'|'cornerSnow'|'cornerIce'|'cornerRuts'
type Fault=BendSection|'start'|'end'

// Follow the course prompts except for the chosen deviation. For the end
// wall, coasting through the finish in N does not complete the task.
function drive(variant:Variant,fault?:Fault,direction:-1|0|1=0) {
  const record=newRecording(85,drills[variant].id)
  let state=startRecording(record),wheel=0
  while(state.outcome==='driving' && state.tick<1500) {
    if(state.world!=='course') throw Error('Expected the practice course')
    const cue=bendMotion(state,false)
    const phase=state.z>0?'approach':state.x<0?'bend':'exit'
    const steer=phase===fault?direction:cue.steer
    if(steer!==-1 && steer!==0 && steer!==1) throw Error('Expected a keyboard steering direction')
    wheel=keyboardSteer(wheel,steer,state.speed)
    const input:Input=fault==='start' ? {...neutral,brake:state.gear==='D',selectGear:'R',gas:state.gear==='R'} :
      fault==='end' && state.x>11 ? {...neutral,selectGear:'N'} :
      {...neutral,steer:wheel,gas:(fault==='end' && state.x>1) || cue.pedal==='gas',brake:cue.pedal==='slow'}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  if(state.world!=='course' || !state.cornerRun) throw Error('Expected a bend')
  return {record,state}
}

const cases=[
  ['approach',-1,'outside','Approach straight · Left edge line'],
  ['approach',1,'inside','Approach straight · Right edge line'],
  ['bend',-1,'outside','Contact with the outside edge of the bend'],
  ['bend',1,'inside','Contact with the inside edge of the bend'],
  ['exit',-1,'outside','Exit straight · Left edge line'],
  ['exit',1,'inside','Exit straight · Right edge line'],
  ['start',0,'start','You crossed the start of the approach straight'],
  ['end',0,'end','You reached the end of the exit straight before completing the exercise'],
] as const

it.each(['cornerDry','cornerSnow','cornerIce','cornerRuts'] as const)('compares a clean %s lap with each of the eight boundary contacts',variant=>{
  const clean=drive(variant)
  expect(clean.state.outcome).toBe('finished')
  expect(assess(clean.state)).toMatchObject({events:[],weakest:undefined})
  const cleanFrames=replayDrive(clean)
  const success=bendGuide(cleanFrames,'en',clean.record.inputs)!
  expect(success.timeline.at(-1)?.key).toBe('finish')
  expect(success.timeline.some(row=>row.key==='contact')).toBe(false)
  for(const [fault,direction,edge,title] of cases) {
    const bad=drive(variant,fault,direction)
    const {state,record}=bad, {tick}=state
    expect({...record,inputs:[]}).toEqual({...clean.record,inputs:[]})
    const frames=replayDrive(bad)
    expect(frames[0]).toEqual(cleanFrames[0])
    expect(frames[tick-1]).toMatchObject({outcome:'driving',eventTick:null,cornerRun:{edge:null}})
    expect(state).toMatchObject({outcome:'off-route',eventTick:tick,cornerRun:{edge}})
    const {section,point}=state.cornerRun!.contact!
    expect(section).toBe(fault==='start'?'approach':fault==='end'?'exit':fault)
    const {x,z}=point!
    expect(Math.hypot(x-state.x,z-state.z)).toBeLessThan(2.6)
    if(edge==='start') expect(z).toBeCloseTo(corner.approach+5-.06,3)
    else if(edge==='end') expect(x).toBeCloseTo(corner.finishX+8-.06,3)
    else {
      const radius=section==='approach'?-x:section==='exit'?-z:Math.hypot(x,z)
      expect(Math.abs(radius-corner.radius)).toBeCloseTo(corner.laneWidth/2-.06,1)
    }
    const report=assess(state)
    checkFinding(state,tick,{title:report.events[0].title,tip:report.events[0].tip,
      area:'Ajoneuvon käsittely',section:'Harjoitusradan tavoite',severity:'virhe'},3)
    for(const language of ['fi','sv','en'] as const) {
      const translated=translateSavedAssessment(report,state,language)
      const event=translated.events[0]
      if(language==='en') expect(event.title).toBe(title)
      if(language!=='fi') expect(event.tip).not.toBe(report.events[0].tip)
      const guide=bendGuide(frames,language,record.inputs)!
      expect(guide.timeline.at(-1)).toMatchObject({tick,key:'contact',label:event.title,view:'above'})
      expect(guide.timeline.some(row=>row.key==='finish')).toBe(false)
      expect(guide.describe(state)).toMatchObject({label:event.title,message:event.tip})
      const options=handlingReplay(state,frames,record.inputs,[],language)
      expect(options.labels.get(tick)).toContain(event.title)
      expect(options.overhead.has(tick)).toBe(true)
    }
  }
})

it('identifies a bumper touching the bend before the car centre crosses the entry',()=>{
  const record=newRecording(85,drills.cornerDry.id)
  let state=startRecording(record),wheel=0
  for(let i=0;i<320 && state.outcome==='driving';i++) {
    wheel=keyboardSteer(wheel,i<200?0:1,state.speed)
    const input={...neutral,steer:wheel}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  if(state.world!=='course' || !state.cornerRun) throw Error('Expected the bend course')
  expect(state.z).toBeGreaterThan(1.5)
  expect(state.cornerRun.entry).toBeNull()
  expect(state.cornerRun.contact?.point?.z).toBeLessThan(0)
  expect(state.cornerRun.contact?.section).toBe('bend')
  expect(assess(state).events[0].title).toBe('Kosketus kaarteen sisäreunaan')
  const guide=bendGuide(replayDrive({state,record}),'fi',record.inputs)!
  expect(guide.timeline.map(m=>m.key)).toEqual(['steer','contact'])
})

it('recognizes the earlier generic bend report but leaves unfamiliar feedback alone',()=>{
  const {state}=drive('cornerIce','approach',1)
  const report=assess(state)
  const original={...report.events[0],title:riskReview.fi.cornerEdge.inside,tip:riskReview.fi.cornerAdvice}
  const saved={...report,events:[original]}
  expect(translateSavedAssessment(saved,state,'sv').events).toEqual(assess(state,'sv').events)
  expect(translateSavedAssessment(saved,state,'en').events).toEqual(assess(state,'en').events)
  const custom={...original,tip:'Custom feedback'}
  expect(translateSavedAssessment({...saved,events:[custom]},state,'en').events).toEqual([custom])
  expect(saved.events[0]).toEqual(original)
})
