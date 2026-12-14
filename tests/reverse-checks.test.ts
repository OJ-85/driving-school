import {beforeAll,expect,it} from 'vitest'
import {assessmentText} from '../src/content/assessment-translations'
import {handlingText} from '../src/content/handling-text'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {correctionCue} from '../src/learning/instructor'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {drills,startPractice,stepPractice} from '../src/sim/practice'
import {newRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {handlingReplay} from '../src/view/handling-review'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)

function reverse(mirror:boolean,shoulder:boolean) {
  const record=newRecording(85,drills.reverse.id)
  let state=startPractice('reverse')
  const start:Partial<Input>[]=[
    mirror?{check:'mirror-left'}:{}, shoulder?{check:'shoulder-right'}:{}, {brake:true,selectGear:'R'},
  ]
  // Repeat both checks after stopping. These must not rewrite the departure.
  const parked:Partial<Input>[]=[{check:'mirror-center'},{check:'shoulder-left'},{brake:true,selectGear:'P'}]
  while(state.outcome==='driving' && state.tick<1000) {
    const action=start[state.tick] ?? (state.reverseEntry && !state.speed ? parked.shift() : {gas:state.z<5,brake:state.z>=5})
    const input={...neutral,...action}
    record.inputs.push(input)
    state=stepPractice(state,input)
  }
  expect(state).toMatchObject({outcome:'finished',gear:'P',reverseEntry:true})
  return {state,record}
}

it.each([
  [false,true,'Peili jäi tarkistamatta','Spegeln kontrollerades inte','Mirror check missed'],
  [true,false,'Olkatarkistus jäi tekemättä','Blick över axeln saknades','Shoulder check missed'],
  [false,false,assessmentText.fi.reverseRule,assessmentText.sv.reverseRule,assessmentText.en.reverseRule],
] as const)('keeps the first reversing error with mirror=%s shoulder=%s', (mirror,shoulder,fi,sv,en)=>{
  const good=reverse(true,true),bad=reverse(mirror,shoulder)
  const clean=replayDrive(good),frames=replayDrive(bad)
  expect(assess(good.state).events).toEqual([])
  const tick=frames.findIndex(f=>f.speed<0)
  expect(clean.findIndex(f=>f.speed<0)).toBe(tick)
  expect(frames[tick-1].uncheckedReverseTick).toBeNull()
  expect(bad.state).toMatchObject({eventTick:tick,uncheckedReverseTick:tick})
  const event=checkFinding(bad.state,tick,{
    area:'Liikennetilanteiden ennakointi ja hallinta',severity:'virhe',section:'Harjoitusradan tavoite',
    title:fi,tip:assessmentText.fi.reverseTip,
  },3)
  expect(correctionCue(event.tip)).toBe('course-reverse')
  for(const [language,title] of [['fi',fi],['sv',sv],['en',en]] as const) {
    const saved=translateSavedAssessment(assess(bad.state),bad.state,language)
    expect(saved.events).toEqual(assess(frames[tick],language).events)
    expect(saved.weakest?.worst?.title).toBe(title)
    const {labels}=handlingReplay(bad.state,frames,bad.record.inputs,[],language)
    const copy=handlingText[language]
    expect(labels.get(tick)).toBe(copy.reverse+' · '+(mirror || shoulder ? title : copy.bothMissed))
  }
})

it('recognizes the earlier generic reverse finding only with its original tip',()=>{
  const {state}=reverse(true,false)
  const saved=assess(state)
  saved.events[0].title=assessmentText.fi.reverseRule
  expect(translateSavedAssessment(saved,state,'en').events).toEqual(assess(state,'en').events)
  saved.events[0].tip='Opettajan oma huomio'
  expect(translateSavedAssessment(saved,state,'en').events).toEqual(saved.events)
})
