import {beforeAll,expect,it} from 'vitest'
import {keyboardSteer} from '../src/controls/steering'
import {guidedTaskText} from '../src/content/guided-task-translations'
import {isRiskCourse,riskCourseText} from '../src/content/risk-course-text'
import {riskCourseSummaries} from '../src/content/risk-feedback'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {driveReport,packReplay,unpackReplay} from '../src/learning/history'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {drills,type CourseVariant} from '../src/sim/practice'
import {advanceSession,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {compareAssists} from '../src/view/assist-comparison'
import {handlingMoment,handlingReplay} from '../src/view/handling-review'
import {savedTranslatedTask} from '../src/view/saved-lesson'

beforeAll(prepareCourseCollisions)

function drive(variant:CourseVariant,control:(tick:number,speed:number)=>Partial<Input>,abs=true) {
  const task=drills[variant]
  const record=newRecording(85,task.id,undefined,undefined,variant==='assistComparison'?{abs,esc:true}:undefined)
  let state=startRecording(record)
  while (state.outcome==='driving' && state.tick<1200) {
    const input={...neutral,...control(state.tick,state.speed)}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  if(state.world!=='course' || state.outcome==='driving') throw Error('Incomplete drive '+variant)
  expect(isRiskCourse(state.drill)).toBe(true)
  const saved=unpackReplay(packReplay(record))
  const frames=reconstruct(saved)
  expect(frames.at(-1)).toEqual(state)
  const report=driveReport(state,task.id,task.title)
  const translated=savedTranslatedTask(report)!
  expect(translated.id).toBe(task.id)
  const fi=handlingReplay(state,frames,saved.inputs,[],'fi').labels
  for(const language of ['sv','en'] as const) {
    expect(guidedTaskText(translated,language).brief).not.toBe(task.brief)
    expect(riskCourseSummaries[language][variant]).toBeTruthy()
    const assessment=translateSavedAssessment(report.assessment,state,language)
    expect(assessment).toMatchObject(assess(state,language))
    expect(assessment.scores.map(row=>row.grade)).toEqual(report.assessment.scores.map(row=>row.grade))
    if (state.outcome==='finished') {
      const row=assessment.scores.find(row=>row.strength)
      expect(row?.strength).toBeTruthy()
      expect(Object.values(task.goals)).not.toContain(row?.strength)
    }
    for (const [i,event] of assessment.events.entries()) {
      const original=report.assessment.events[i]
      expect(event.tick).toBe(original.tick)
      expect(event.title).not.toBe(original.title)
      expect(event.tip).not.toBe(original.tip)
    }
    const labels=handlingReplay(state,frames,saved.inputs,[],language).labels
    expect([...labels.keys()]).toEqual([...fi.keys()].sort((a,b)=>a-b))
    for (const [tick,label] of labels) {
      expect(label).not.toBe(fi.get(tick))
      const frame=frames[tick]
      if (frame.world!=='course') throw Error('Wrong replay world')
      expect(handlingMoment(frame,language,label)).toContain(label)
    }
  }
  const labels=handlingReplay(state,frames,saved.inputs,[],'en').labels
  return {state,frames,labels,saved}
}

it.each(['brakingDry','brakingWet','brakingSnow','brakingIce'] as const)('uses the recorded brake press and stop on %s',variant=>{
  const {state,labels}=drive(variant,t=>({brake:t>=18}))
  expect(state.outcome).toBe('finished')
  expect(state.braking?.startTick).toBe(19)
  expect(labels.get(19)).toBe('Braking started')
  expect(labels.get(state.tick)).toBe('Car stopped')
})

it.each(['avoidanceDry','avoidanceSnow','avoidanceIce'] as const)('keeps steering and gate crossings distinct on %s',variant=>{
  const ice=variant==='avoidanceIce',start=ice?260:210
  const {state,labels,frames}=drive(variant,t=>({steer:t<6?1:t>=start && t<start+(ice?18:14)?-1:0}))
  expect(state.outcome).toBe('finished')
  expect(labels.get(1)).toBe(riskCourseText.en.steer)
  for(const gate of [1,2]) {
    const tick=frames.findIndex(f=>f.world==='course' && f.gatesPassed===gate)
    expect(labels.get(tick)).toBe('Passed gate '+gate)
  }
})

it.each(['cornerDry','cornerSnow','cornerIce','cornerRuts'] as const)('links the approach, bend and exit straight on %s',variant=>{
  let wheel=0
  const {state,labels,frames}=drive(variant,(t,speed)=>{
    if (variant==='cornerSnow') {
      // The keyboard limits steering according to speed. Use the same input ramp as the UI.
      wheel=keyboardSteer(wheel,t>=275 && t<505 && t%10<8?1:0,speed)
      return {brake:t<25,gas:t>=25 && t%30<5,steer:wheel}
    }
    if (variant==='cornerDry') return {gas:t%30<5,steer:t>=238 && t<431 && t%10<3?1:0}
    return {brake:t<120,gas:t>=120 && t%30<5,steer:t>=326 && t<630 && t%10<6?1:0}
  })
  expect(state.outcome).toBe('finished')
  expect(labels.get(state.cornerRun!.entry!.tick)).toContain('Bend entry')
  expect(labels.get(frames.findIndex(f=>f.x>=0))).toContain('Exit straight')
  if (variant==='cornerRuts') expect(labels.get(state.cornerRun!.ruts!.firstChange!)).toContain('Tyre contact')
  expect(labels.get(state.tick)).toBe('Finish line crossed')
})

it('preserves the first intervention and comparison results for all four settings',()=>{
  const {state,labels,saved,frames}=drive('assistComparison',t=>({brake:t<12,steer:t<9?1:t>=235 && t<249?-1:0}))
  expect(state.outcome).toBe('finished')
  expect(labels.get(1)).toContain('Braking started')
  expect(labels.get(1)).toContain('Avoidance manoeuvre')
  const tick=frames.findIndex(f=>f.world==='course' && f.assists?.absActive)
  expect(labels.get(tick)).toContain(riskCourseText.en.activity.absActive)
  const fi=compareAssists(saved)
  for (const locale of ['sv','en'] as const) {
    const rows=compareAssists(saved,locale)
    expect(rows.filter(row=>row.selected)).toMatchObject([{tick:state.tick,result:riskCourseText[locale].finished}])
    for(const [i,row] of rows.entries()) {
      expect(row.result).not.toBe(fi[i].result)
      expect({...row,result:fi[i].result}).toEqual(fi[i])
    }
  }
  const sudden=(t:number)=>({steer:t<40?1:t<80?-1:0,brake:t>=6 && t<25,gas:t>80})
  const locked=drive('assistComparison',sudden,false)
  const first=locked.frames.findIndex(f=>f.world==='course' && f.assists?.locked)
  expect(locked.labels.get(first)).toContain('Wheels locked')
  const skid=locked.frames.findIndex(f=>f.world==='course' && f.assists?.escActive)
  expect(locked.labels.get(skid)).toContain('ESC correcting a skid')
  const replay=drive('assistComparison',sudden)
  expect(compareAssists(replay.saved,'en').some(row=>row.result===riskCourseText.en.incomplete)).toBe(true)
})

it('omits missed gates and the finish from failed runs',()=>{
  const missed=drive('avoidanceIce',()=>({}))
  expect(missed.state.contact).toBe('cone')
  expect(missed.labels.size).toBe(0)
  const outside=drive('cornerIce',t=>({gas:t%30<5,steer:t>=238 && t<431 && t%10<3?1:0}))
  expect(outside.state.cornerRun?.edge).toBe('outside')
  expect([...outside.labels.values()]).not.toContain('Finish line crossed')
})
