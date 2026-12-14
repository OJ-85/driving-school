import {beforeAll,expect,it} from 'vitest'
import {assessmentText} from '../src/content/assessment-translations'
import {course,drills} from '../src/content/course-scenarios'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {gateCones,nearestCone,prepareCourseCollisions} from '../src/sim/course-collisions'
import {startPractice,steeringGuide,stepPractice,type PracticeState} from '../src/sim/practice'
import {newRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {handlingReplay} from '../src/view/handling-review'
import {manoeuvreGuide} from '../src/view/manoeuvre-guide'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)

type Controls=(state:PracticeState)=>Partial<Input>
function drive(change:Controls=()=>({})) {
  const record=newRecording(85,drills.steering.id)
  let state=startPractice('steering')
  while(state.outcome==='driving') {
    const stop=state.z<=-15
    const input:Input={...neutral,brake:state.gear==='P'||stop,gas:!stop && state.speed<3.2,
      selectGear:state.tick===0?'D':undefined,steer:steeringGuide(state),...change(state)}
    record.inputs.push(input)
    state=stepPractice(state,input)
  }
  return {state,record,frames:replayDrive({state,record})}
}

it('marks only actual gate crossings, the minimum clearance and the final stop',()=>{
  const {state,record,frames}=drive()
  expect(state).toMatchObject({outcome:'finished',speed:0,gatesPassed:2})
  expect(assess(state).events).toEqual([])
  const guide=manoeuvreGuide(frames,'en')!
  const checks=handlingReplay(state,frames,record.inputs,[],'en')
  const gaps=frames.map(frame=>nearestCone(frame,gateCones)!.gap)
  const closest=gaps.indexOf(Math.min(...gaps))
  expect(guide.timeline.find(m=>m.label.includes('Smallest gap'))!.tick).toBe(closest)
  for(const [i,gate] of course.steeringGates.entries()) {
    const tick=frames.findIndex(f=>f.z<=gate.z)
    expect(guide.timeline.find(m=>m.key==='gate-'+(i+1))).toMatchObject({tick,view:'above'})
    expect(checks.overhead.has(tick)).toBe(true)
  }
  expect(guide.timeline.at(-1)).toMatchObject({key:'target',tick:state.tick})
})

const faults:[string,Controls,number,string,string][]=[
  ['bypass right',s=>({steer:s.tick<33?1:0}),0,'Gate 1 · Cone gate missed','to the left'],
  ['bypass left',s=>({steer:s.gatesPassed?0:steeringGuide(s)}),1,'Gate 2 · Cone gate missed','to the right'],
  ['neutral',s=>s.tick===250?{brake:true,selectGear:'N'}:{},0,'Gate 1 · Cone gate missed','Select D'],
  ['first right cone',()=>({steer:0}),0,'Gate 1 · right cone · Cone contact','rear corner'],
  ['first left cone',s=>({steer:s.tick<104?-1:0}),0,'Gate 1 · left cone · Cone contact','rear corner'],
  ['second left cone',s=>({steer:s.gatesPassed && s.z>2?0:steeringGuide(s)}),1,'Gate 2 · left cone · Cone contact','rear corner'],
  ['boundary',s=>({steer:s.tick<150?-1:0}),0,assessmentText.en.edgeRule,'rear corner'],
]

it.each(faults)('pairs a clean drive with %s and preserves its first finding',(_,change,passed,title,tip)=>{
  const good=drive(),bad=drive(change)
  const {state,frames,record}=bad
  expect(good.frames[0]).toEqual(frames[0])
  expect(assess(good.state).events).toEqual([])
  expect(state.gatesPassed).toBe(passed)
  expect(state.eventTick).toBe(state.tick)
  expect(frames.at(-2)?.eventTick).toBeNull()
  const contact=state.contact!==null
  const fi=assessmentText.fi
  const old=contact ? {title:state.contact==='cone'?fi.coneRule:fi.edgeRule,tip:fi.contactTip} : {title:fi.gateRule,tip:fi.gateTip}
  checkFinding(state,state.tick,{title:old.title,tip:contact?old.tip:passed?'oikealle':state.gear==='N'?'Valitse D':'vasemmalle',
    severity:contact?'vakava virhe':'virhe',area:'Ajoneuvon käsittely',section:'Harjoitusradan tavoite'},contact?2:3)
  const saved=assess(state)
  expect(saved.suggestion).toBe(drills.steering.id)
  const legacy={...saved,events:[{...saved.events[0],...old}]}
  for(const language of ['fi','sv','en'] as const) {
    const [event]=translateSavedAssessment(saved,state,language).events
    if(language!=='fi') expect(translateSavedAssessment(legacy,state,language).events).toEqual([event])
    if(language==='en') {
      expect(event.title).toBe(title)
      expect(event.tip).toContain(tip)
    }
    const guide=manoeuvreGuide(frames,language)!
    expect(guide.timeline.filter(m=>m.key.startsWith('gate-'))).toHaveLength(passed)
    expect(guide.timeline.filter(m=>m.tick===state.tick)).toHaveLength(1)
    expect(guide.timeline.at(-1)!.label).toContain(event.title)
    expect(guide.describe(state).message).toBe(event.tip)
    const checks=handlingReplay(state,frames,record.inputs,[],language)
    expect(checks.labels.get(state.tick)).toContain(event.title)
    expect(checks.overhead.has(state.tick)).toBe(true)
  }
})
