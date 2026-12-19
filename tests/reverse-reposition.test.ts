import {beforeAll,expect,it} from 'vitest'
import {assessmentText,reverseFinding} from '../src/content/assessment-translations'
import {handlingText} from '../src/content/handling-text'
import {defaultLabel} from '../src/controls/bindings'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {drills,startPractice,stepPractice} from '../src/sim/practice'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {handlingCue} from '../src/view/handling-cues'
import {handlingReplay} from '../src/view/handling-review'
import {stoppingGuide} from '../src/view/stopping-guide'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)
const area='Liikennetilanteiden ennakointi ja hallinta'

function reposition(variant:'reverse'|'reverseCorner',mirror:boolean,shoulder:boolean) {
  const record=newRecording(85,drills[variant].id)
  let state=startPractice(variant)
  function step(action:Partial<Input>) {
    const input={...neutral,...action}
    record.inputs.push(input)
    state=stepPractice(state,input)
  }
  step({check:'mirror-left'})
  step({check:'shoulder-left'})
  step({brake:true,selectGear:'D'})
  expect(state).toMatchObject({sawMirror:true,sawShoulder:true,speed:0})
  for(let i=0;i<12;i++) step({gas:true})
  expect(state.speed).toBeGreaterThan(0)
  expect(handlingCue(state,'en',defaultLabel)).toContain('Brake now')
  while(state.speed && state.tick<100) step({brake:true,check:'mirror-center'})
  expect(state).toMatchObject({sawMirror:false,sawShoulder:false,speed:0})
  expect(handlingCue(state,'en',defaultLabel)).toContain('mirror')
  step(mirror?{check:'mirror-center'}:{})
  if(mirror) expect(handlingCue(state,'en',defaultLabel)).toContain('shoulder')
  step(shoulder?{check:'shoulder-right'}:{})
  step({brake:true,selectGear:'R'})
  const start=state.tick
  while(state.outcome==='driving' && state.tick<1500) {
    const elapsed=state.tick-start
    const brake=variant==='reverse' ? state.z>=5 : state.x>=7.3
    if(brake && !state.speed) {
      step({check:'mirror-right'})
      step({check:'shoulder-right'})
      step({brake:true,selectGear:'P'})
    } else {
      step({brake,gas:!brake,steer:variant==='reverseCorner' && elapsed>=291 && elapsed<442?1:0})
    }
  }
  expect(state).toMatchObject({outcome:'finished',gear:'P',sawMirror:mirror,sawShoulder:shoulder})
  return {state,record}
}

for(const variant of ['reverse','reverseCorner'] as const) {
  it.each([[true,false],[false,true],[false,false]])(
    variant+' requires fresh checks after forward motion (mirror %s, shoulder %s)',(mirror,shoulder)=>{
      const good=reposition(variant,true,true),bad=reposition(variant,mirror,shoulder)
      const clean=replayDrive(good),frames=replayDrive(bad)
      expect(assess(good.state).events).toEqual([])
      expect(assess(good.state).scores.find(s=>s.area===area)?.grade).toBe(5)
      const moved=frames.findIndex(f=>f.speed>0),tick=frames.findIndex(f=>f.speed<0)
      expect(clean.findIndex(f=>f.speed<0)).toBe(tick)
      expect(frames[moved-1]).toMatchObject({sawMirror:true,sawShoulder:true})
      expect(frames[moved]).toMatchObject({sawMirror:false,sawShoulder:false})
      expect(frames[tick-1].uncheckedReverseTick).toBeNull()
      expect(bad.state).toMatchObject({eventTick:tick,uncheckedReverseTick:tick})
      checkFinding(bad.state,tick,{area,severity:'virhe',section:'Harjoitusradan tavoite',
        title:reverseFinding(bad.state,'fi'),tip:assessmentText.fi.reverseTip},3)
      for(const lang of ['fi','sv','en'] as const) {
        const labels=handlingReplay(bad.state,frames,bad.record.inputs,[],lang).labels
        expect(labels.get(moved)).toContain(handlingText[lang].repeatChecks)
        expect(translateSavedAssessment(assess(bad.state),bad.state,lang).events).toEqual(assess(frames[tick],lang).events)
        if(variant==='reverse') {
          const guide=stoppingGuide(frames,lang,bad.record.inputs)!
          expect(guide.checks).toHaveLength(Number(mirror)+Number(shoulder))
          expect(guide.checks.every(c=>c.tick>moved && c.tick<tick)).toBe(true)
          expect(guide.timeline.find(m=>m.tick===moved)?.label).toContain(handlingText[lang].repeatChecks)
        }
      }
    })

  it(variant+' keeps pre-move checks in version 2 recordings only',()=>{
    const {record}=reposition(variant,false,false)
    expect(record.version).toBe(67)
    const old=reconstruct({...record,version:2})
    expect(old.at(-1)).toMatchObject({outcome:'finished',sawMirror:true,sawShoulder:true,uncheckedReverseTick:null})
    expect(assess(old.at(-1)!).events).toEqual([])
    for(const extra of [{scenarioId:drills.combined.id},{scenarioId:drills.stop.id},{trafficDensity:'low'},
      {entryKmh:30},{assists:{}},{authored:{}},{kallioRoute:{}},{freeDestination:'library'}])
      expect(()=>startRecording({...record,...extra})).toThrow()
  })
}
