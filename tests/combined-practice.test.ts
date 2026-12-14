import {beforeAll,expect,it} from 'vitest'
import {assessmentText} from '../src/content/assessment-translations'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {drills,startPractice,stepPractice} from '../src/sim/practice'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)
const area='Liikennetilanteiden ennakointi ja hallinta'
function drive(mirror=true,shoulder=true) {
  const record=newRecording(85,drills.combined.id)
  let state=startPractice('combined')
  function step(action:Partial<Input>) {
    const input={...neutral,...action}
    record.inputs.push(input)
    state=stepPractice(state,input)
  }
  function checks(mirror:boolean,shoulder:boolean) {
    step({brake:true,check:mirror?'mirror-center':undefined})
    step({brake:true,check:shoulder?'shoulder-right':undefined})
  }
  checks(true,true)
  step({brake:true,selectGear:'D'})
  while(state.phase==='forward' && state.tick<800) step({gas:state.z>=-4,brake:state.z< -4})
  expect(state).toMatchObject({phase:'reverse',speed:0,sawMirror:false,sawShoulder:false})
  checks(mirror,shoulder)
  step({brake:true,selectGear:'R'})
  while(!(state.reverseEntry && !state.speed) && state.tick<1500) step({gas:state.z<5,brake:state.z>=5})
  checks(true,true)
  step({brake:true,selectGear:'P'})
  expect(state).toMatchObject({outcome:'finished',sawMirror:mirror,sawShoulder:shoulder})
  return {state,record}
}

it.each([
  [false,true,'Peili jäi tarkistamatta'],
  [true,false,'Olkatarkistus jäi tekemättä'],
  [false,false,assessmentText.fi.reverseRule],
] as const)('grades only checks at the yellow stop (mirror %s, shoulder %s)',(mirror,shoulder,title)=>{
  const clean=drive(),bad=drive(mirror,shoulder)
  const frames=replayDrive(bad)
  const tick=frames.findIndex(frame=>frame.speed<0)
  expect(replayDrive(clean).findIndex(frame=>frame.speed<0)).toBe(tick)
  expect(assess(clean.state).events).toEqual([])
  expect(assess(clean.state).scores.find(score=>score.area===area)?.grade).toBe(5)
  expect(frames[tick-1].uncheckedReverseTick).toBeNull()
  expect(bad.state).toMatchObject({uncheckedReverseTick:tick,eventTick:tick})
  checkFinding(bad.state,tick,{area,title,severity:'virhe',section:'Harjoitusradan tavoite',tip:assessmentText.fi.reverseTip},3)
  expect(assess(bad.state).suggestion).toBe(drills.reverse.id)
  for(const language of ['sv','en'] as const) {
    const saved=translateSavedAssessment(assess(bad.state),bad.state,language)
    expect(saved.events).toEqual(assess(frames[tick],language).events)
  }
})

it('requires new checks after pulling forward again before reversing',()=>{
  const afterChecks=replayDrive(drive()).find(frame=>frame.sawShoulder)!
  let state=afterChecks
  for(let i=0;i<20;i++) state=stepPractice(state,{...neutral,gas:true})
  expect(state.speed).toBeGreaterThan(0)
  expect(state).toMatchObject({sawMirror:false,sawShoulder:false,uncheckedReverseTick:null})
})

it.each([1,2] as const)('preserves the original combined grades for version %s',version=>{
  for(const {record} of [drive(),drive(false,false)]) {
    const old=reconstruct({...record,version}).at(-1)!
    expect(old).toMatchObject({outcome:'finished',eventTick:null,sawMirror:false,sawShoulder:false})
    expect(assess(old).events).toEqual([])
    expect(assess(old).scores.find(score=>score.area===area)?.grade).toBeNull()
  }
})

it('keeps the combined recording version specific to this exercise',()=>{
  const record=newRecording(85,drills.combined.id)
  for(const extra of [{scenarioId:drills.reverse.id},{trafficDensity:'low'},{entryKmh:30},
    {assists:{}},{authored:{}},{kallioRoute:{}},{freeDestination:'library'}]) {
    expect(()=>startRecording({...record,...extra})).toThrow()
  }
})
