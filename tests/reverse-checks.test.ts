import {beforeAll,expect,it} from 'vitest'
import {assessmentText} from '../src/content/assessment-translations'
import {handlingText} from '../src/content/handling-text'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {correctionCue} from '../src/learning/instructor'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {drills,startPractice,stepPractice} from '../src/sim/practice'
import {newRecording} from '../src/sim/replay'
import {parkingClearance} from '../src/sim/stop-bay'
import {neutral,type Input} from '../src/sim/vehicle'
import {handlingReplay} from '../src/view/handling-review'
import {stoppingGuide} from '../src/view/stopping-guide'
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
    const guide=stoppingGuide(frames,language,bad.record.inputs)!
    expect(guide.checks).toHaveLength(Number(mirror)+Number(shoulder))
    expect(guide.timeline.find(m=>m.tick===tick)?.label).toContain(title)
    expect(guide.describe(frames[tick]).message).toBe(assessmentText[language].reverseTip)
  }
})

it('shows only the blue target and keeps the checks, brake press, stop and park separate in lesson four',()=>{
  const run=reverse(true,true),frames=replayDrive(run)
  const guide=stoppingGuide(frames,'en',run.record.inputs)!
  expect(guide.describe(frames[0]).reading).toMatch(/^Blue bay · Until the whole car fits/)
  expect(guide.checks.map(m=>[m.tick,m.view])).toEqual([[1,'driver'],[2,'driver']])
  expect(guide.timeline.filter(m=>m.label.includes('yellow'))).toEqual([])
  const braking=frames.findIndex(f=>f.speed<0 && run.record.inputs[f.tick-1]?.brake)
  expect(guide.timeline.filter(m=>m.key.startsWith('brake-'))).toEqual([
    expect.objectContaining({label:'Blue bay · Braking started',tick:braking,view:'above'}),
  ])
  expect(guide.describe(frames[braking]).reading).not.toContain('Nearest line')
  const stopped=frames.find(f=>f.speed===0 && f.reverseEntry)!
  const distance=stopped.z-frames[braking-1].z
  expect(guide.describe(stopped).reading).toContain('Since braking began · '+distance.toFixed(2)+' m\nNearest line · ')
  expect(guide.describe(run.state)).toEqual(guide.describe(stopped))
  expect(guide.timeline.at(-1)).toMatchObject({label:'P selected',tick:run.state.tick})
  const corner=startPractice('reverseCorner')
  expect(stoppingGuide([corner],'en',[])).toBeUndefined()
})

it('measures from the body to each of the four lines and excludes cars outside the bay',()=>{
  for(const direction of [-1,1]) {
    const end=parkingClearance({x:0,z:6+direction*2,heading:0})!
    expect(end.gap).toBeCloseTo(.3)
    expect(end.from.z).toBeCloseTo(6+direction*4.2)
    expect(end.to.z).toBeCloseTo(6+direction*4.5)
    const side=parkingClearance({x:direction,z:6,heading:0})!
    expect(side.gap).toBeCloseTo(.6)
    expect(side.from.x).toBeCloseTo(direction*1.9)
    expect(side.to.x).toBeCloseTo(direction*2.5)
    const angled=parkingClearance({x:0,z:6,heading:direction*Math.PI/4})!
    expect(angled.gap).toBeCloseTo(2.5-3.1/Math.sqrt(2))
    expect(angled.from.x).toBeCloseTo(3.1/Math.sqrt(2))
    expect(angled.from.z).toBeCloseTo(6-direction*1.3/Math.sqrt(2))
    expect(angled.to.z).toBe(angled.from.z)
    expect(parkingClearance({x:1,z:6,heading:direction*Math.PI/4})).toBeUndefined()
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
