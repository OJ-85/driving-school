import {beforeAll,expect,it} from 'vitest'
import {assessmentText} from '../src/content/assessment-translations'
import {defaultLabel} from '../src/controls/bindings'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {drills,startPractice,stepPractice} from '../src/sim/practice'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {stopMargins} from '../src/sim/stop-bay'
import {neutral,type Input} from '../src/sim/vehicle'
import {handlingCue} from '../src/view/handling-cues'
import {stoppingGuide} from '../src/view/stopping-guide'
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
  const guide=stoppingGuide(frames,'fi',bad.record.inputs)!
  expect(guide.checks).toHaveLength(Number(mirror)+Number(shoulder))
  expect(guide.timeline.find(m=>m.tick===tick)?.label).toContain(title)
  expect(guide.describe(frames[tick]).message).toBe(assessmentText.fi.reverseTip)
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
    const frames=reconstruct({...record,version})
    const old=frames.at(-1)!
    const guide=stoppingGuide(frames,'en',record.inputs)!
    expect(guide.checks).toEqual([])
    expect(guide.timeline.find(m=>m.label.includes('Reversing started'))?.label).toBe('Reversing started')
    expect(old).toMatchObject({outcome:'finished',eventTick:null,sawMirror:false,sawShoulder:false})
    expect(assess(old).events).toEqual([])
    expect(assess(old).scores.find(score=>score.area===area)?.grade).toBeNull()
  }
})

it('keeps the yellow braking line until the shift and measures the blue stop from its own pedal press',()=>{
  const run=drive(),frames=replayDrive(run)
  const guide=stoppingGuide(frames,'en',run.record.inputs)!
  const brakes=guide.timeline.filter(m=>m.key.startsWith('brake-'))
  expect(brakes.map(m=>m.label)).toEqual(['Yellow bay · Braking started','Blue bay · Braking started'])
  const yellow=frames.find(frame=>frame.phase==='reverse')!
  const shift=frames.find(frame=>frame.gear==='R')!
  expect(guide.checks.map(m=>m.label)).toEqual(['Interior mirror','Over the right shoulder'])
  expect(guide.checks.every(m=>m.tick>yellow.tick && m.tick<shift.tick && m.view==='driver')).toBe(true)
  expect(guide.describe(frames[shift.tick-1]).reading).toBe(guide.describe(yellow).reading)
  expect(guide.describe(shift).reading).toMatch(/^Blue bay · Until the whole car fits · [\d.]+ m$/)
  expect(guide.timeline.at(-1)).toMatchObject({label:'P selected',tick:run.state.tick,view:'above'})
  for(const [index,stop] of [yellow,run.state].entries()) {
    const distance=Math.abs(frames[brakes[index].tick-1].z-stop.z)
    expect(guide.describe(stop).reading).toContain('Whole car inside the bay\nSince braking began · '+distance.toFixed(2)+' m')
  }
})

for(const variant of ['combined','reverse'] as const) it.each([1,8,16,24])('follows the '+variant+' prompts with %s ticks between decisions',interval=>{
  for(const overshoot of [false,true]) {
    let state=startPractice(variant)
    let action:Partial<Input>={},corrected=false
    for(let i=0;i<2400 && state.outcome==='driving';i++) {
      if(i%interval===0) {
        const cue=handlingCue(state,'en',defaultLabel)
        if(cue.includes('select D')) {
          if(state.phase==='reverse') corrected=true
          action={brake:true,selectGear:'D'}
        } else if(cue.includes('select R')) action={brake:true,selectGear:'R'}
        else if(cue.includes('selecting P')) action={brake:true,selectGear:'P'}
        else if(cue.includes('mirror')) action={brake:true,check:'mirror-left'}
        else if(cue.includes('shoulder')) action={brake:true,check:'shoulder-left'}
        else {
          const late=overshoot && !corrected && state.gear==='R' && stopMargins(state,'blue').far>=0
          const brake=cue.includes('Brake now') && !late
          action={brake,gas:!brake}
        }
      }
      state=stepPractice(state,{...neutral,...action})
    }
    expect(state).toMatchObject({outcome:'finished',gear:'P',uncheckedReverseTick:null,reverseEntry:true})
    expect(corrected).toBe(overshoot)
    expect(assess(state).events).toEqual([])
  }
})

it('keeps the combined recording version specific to this exercise',()=>{
  const record=newRecording(85,drills.combined.id)
  for(const extra of [{scenarioId:drills.reverse.id},{trafficDensity:'low'},{entryKmh:30},
    {assists:{}},{authored:{}},{kallioRoute:{}},{freeDestination:'library'}]) {
    expect(()=>startRecording({...record,...extra})).toThrow()
  }
})
