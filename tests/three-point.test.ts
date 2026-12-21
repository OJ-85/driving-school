import {beforeAll,expect,it} from 'vitest'
import {keyboardSteer} from '../src/controls/steering'
import type {Action} from '../src/controls/bindings'
import {courseFile,drills,readCourseScenarios,threePointTrack} from '../src/content/course-scenarios'
import {lessonExtras} from '../src/content/lesson-extras'
import {threePointText} from '../src/content/three-point-text'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {driveReport} from '../src/learning/history'
import {nearestCone,prepareCourseCollisions} from '../src/sim/course-collisions'
import {startPractice,stepPractice,type PracticeState} from '../src/sim/practice'
import {newRecording} from '../src/sim/replay'
import {threePointGuide,type TurnLeg} from '../src/sim/three-point'
import {neutral,type Input} from '../src/sim/vehicle'
import {debugNetwork} from '../src/view/debug-network'
import {handlingReplay} from '../src/view/handling-review'
import {threePointGuidance} from '../src/view/handling-cues'
import {manoeuvreGuide} from '../src/view/manoeuvre-guide'
import {savedTranslatedTask} from '../src/view/saved-lesson'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)
const task=drills.threePoint
const languages=['fi','sv','en'] as const
const anticipation='Liikennetilanteiden ennakointi ja hallinta'
const section='Harjoitusradan tavoite'

// Use only the controls shown in the caption, including the observations and
// accelerator. Let previous commands run until the new command reaches the driver.
it.each(languages)('guides all three moves in %s with delayed keys and direct controls',language=>{
  const checks=['mirror-left','mirror-right','shoulder-left','shoulder-right'] as const
  for(const pedal of [true,1,.5])for(const interval of [1,6,12])for(const delay of [0,6,12,18,24,30]){
    const analog=typeof pedal==='number'
    let s=startPractice('threePoint')
    const pending:string[]=[],stops:string[]=[]
    let cue='',last='',steer=0
    while(s.outcome==='driving' && s.tick<2400){
      if(s.tick%interval===0)cue=threePointGuidance(s,language,(name,locale)=>{
        if(locale!==language)throw Error('Incorrect key language')
        return name
      }).action
      pending.push(cue)
      const current=pending.length>delay ? pending.shift()! : ''
      const on=(name:Action)=>current.includes('('+name+')')
      const press=(name:Action)=>on(name) && !last.includes('('+name+')')
      const direction=on('steerLeft') ? -1 : on('steerRight') ? 1 : 0
      steer=analog ? direction : keyboardSteer(steer,direction,s.speed)
      const previous=s.turn!.leg
      s=stepPractice(s,{...neutral,check:checks.find(on),signal:press('signalLeft')?'left':undefined,
        selectGear:press('drive')?'D':press('reverse')?'R':undefined,
        brake:on('brake'),gas:on('gas') && pedal,steer,analog:analog||undefined})
      if(s.turn!.leg!==previous || s.outcome==='finished'){
        expect(Math.abs(s.speed)).toBe(0)
        stops.push(s.gear)
      }
      last=current
    }
    expect(s.outcome,JSON.stringify({pedal,interval,delay,last})).toBe('finished')
    expect(stops).toEqual(['D','R','D'])
    expect(s.turn!.events).toEqual([])
    expect(s.eventTick).toBeNull()
  }
},15000)

// Respond to the same steering and brake prompts as the player. A changed
// input must travel through the gearbox and the vehicle model before grading.
type Change=(state:PracticeState,input:Input)=>Input
function drive(change:Change=(_,input)=>input,interval=8,limit=2.2,analog=false) {
  const record=newRecording(85,task.id)
  let state=startPractice('threePoint')
  function step(action:Partial<Input>) {
    const input=change(state,{...neutral,...action})
    record.inputs.push(input)
    state=stepPractice(state,input)
  }
  let prepared:TurnLeg|undefined
  while (state.outcome==='driving' && state.tick<2000) {
    const leg=state.turn!.leg
    if (leg!==prepared) {
      prepared=leg
      step({check:leg==='back'?'mirror-right':'mirror-left'})
      step({check:leg==='back'?'shoulder-right':'shoulder-left'})
      if (leg==='first') step({signal:'left'})
      step({brake:true,selectGear:leg==='back'?'R':'D'})
    }
    const {steer,brake}=threePointGuide(state,leg)
    for (let n=0;n<interval && state.turn!.leg===leg && state.outcome==='driving';n++) {
      step({steer,brake,gas:!brake && Math.abs(state.speed)<limit,analog:analog||undefined})
    }
  }
  expect(state.outcome).not.toBe('driving')
  return {record,state}
}

it('measures from the rotated car body to the edge of the closest cone',()=>{
  const pose={x:5,z:1,heading:Math.PI/2}
  const side=nearestCone(pose,[[11,1],[6,3]])!
  expect(side.gap).toBeCloseTo(0.86)
  expect(side.body.x).toBeCloseTo(6)
  expect(side.body.z).toBeCloseTo(1.9)
  expect(side.edge.z).toBeCloseTo(2.76)
  const corner=nearestCone(pose,[[7.5,2.3]])!
  expect(corner.gap).toBeCloseTo(0.26)
  expect(corner.body.x).toBeCloseTo(7.2)
  expect(corner.body.z).toBeCloseTo(1.9)
  expect(nearestCone(pose,[[5,2]])!.gap).toBe(0)
  expect(nearestCone(pose,[])).toBeUndefined()
})

it('finds the first closest frame in a saved turn and respects a shortened recording',()=>{
  const frames=replayDrive(drive())
  const gaps=frames.map(frame=>nearestCone(frame,threePointTrack.cones)!.gap)
  const min=Math.min(...gaps),index=gaps.indexOf(min)
  expect(index).toBeGreaterThan(0)
  expect(min).toBeGreaterThan(0)
  const guide=manoeuvreGuide(frames,'en')!
  expect(guide.timeline).toEqual([{tick:index,key:'closest',label:'Smallest gap · '+min.toFixed(2)+' m',view:'above'}])
  expect(guide.describe(frames[index]).reading).toBe('Nearest cone · '+min.toFixed(2)+' m')
  const truncated=manoeuvreGuide(frames.slice(0,index),'fi')!
  expect(truncated.timeline[0].tick).toBe(gaps.indexOf(Math.min(...gaps.slice(0,index))))
  expect(truncated.describe(frames[0]).reading).toMatch(/^Lähin kartio · \d+,\d\d m$/)
  expect(manoeuvreGuide([startPractice('reverse')],'en')).toBeUndefined()
})

it.each([[1,2.2,false],[8,2.2,false],[8,3,true],[16,1.4,true],[24,3,false]] as const)(
  'finishes a three-point turn with %i-tick prompts, %s m/s and analog=%s',(interval,limit,analog)=>{
    const run=drive(undefined,interval,limit,analog)
    expect(run.state).toMatchObject({outcome:'finished',speed:0,gear:'D',eventTick:null,turn:{leg:'last',events:[]}})
    expect(Math.abs(run.state.heading+Math.PI)).toBeLessThan(0.20)
    const frames=replayDrive(run)
    const first=frames.findIndex(f=>f.turn?.leg==='back')
    const back=frames.findIndex(f=>f.turn?.leg==='last')
    expect(frames[first]).toMatchObject({speed:0,gear:'D',turn:{started:false,mirror:false,shoulder:false}})
    expect(frames[first].x).toBeLessThan(0)
    expect(Math.abs(frames[back].speed)).toBe(0)
    expect(frames[back]).toMatchObject({gear:'R',turn:{started:false,mirror:false,shoulder:false}})
    expect(frames[back].x).toBeGreaterThan(0)
    const report=driveReport(run.state,task.id,task.title)
    expect(savedTranslatedTask(report)?.id).toBe(task.id)
    for (const language of languages) {
      const localized=translateSavedAssessment(report.assessment,run.state,language)
      const strengths=localized.scores.filter(row=>row.grade===5)
      expect(strengths).toHaveLength(3)
      if (language!=='fi') for (const row of strengths) expect(Object.values(task.goals)).not.toContain(row.strength)
      const review=handlingReplay(run.state,frames,run.record.inputs,[],language)
      expect(review.labels.get(first)).toBe(threePointText[language].firstStop)
      expect(review.labels.get(back)).toBe(threePointText[language].backStop)
      for (const tick of [first,back,run.state.tick]) expect(review.overhead.has(tick)).toBe(true)
    }
  })

it.each([
  ['first','mirror','vasen sivupeili'],['first','shoulder','vasemman olan yli'],
  ['back','mirror','oikea sivupeili'],['back','shoulder','oikean olan yli'],
  ['last','mirror','vasen sivupeili'],['last','shoulder','vasemman olan yli'],
  ['first','signal','vasenta vilkkua'],
] as const)('grades a missing %s leg %s at the first movement of that leg',(leg,rule,tip)=>{
  const good=drive()
  const bad=drive((s,input)=>{
    if (s.turn!.leg!==leg) return input
    if (rule==='signal' && input.signal) return {...input,signal:'right'}
    if (input.check?.startsWith(rule)) return {...input,check:undefined}
    return input
  })
  expect(assess(good.state).events).toEqual([])
  expect(bad.state).toMatchObject({outcome:'finished',tick:good.state.tick,x:good.state.x,z:good.state.z})
  const frames=replayDrive(bad)
  const tick=frames.findIndex(f=>f.turn?.leg===leg && f.speed!==0)
  expect(frames[tick-1].eventTick).toBeNull()
  expect(bad.state.eventTick).toBe(tick)
  expect(bad.state.turn?.events).toEqual([{tick,leg,rule}])
  checkFinding(bad.state,tick,{area:rule==='signal'?'Muiden huomioiminen':anticipation,section,
    title:threePointText.fi.faults[rule],tip,severity:'virhe'},3)
  const saved=assess(bad.state)
  expect(saved.suggestion).toBe(task.id)
  for (const language of languages) {
    const report=translateSavedAssessment(saved,bad.state,language)
    expect(report.events).toEqual(assess(frames[tick],language).events)
    expect(report.events[0].title).toContain(threePointText[language].legs[leg])
    expect(report.events[0].title).toContain(threePointText[language].faults[rule])
  }
})

it('cannot pre-check a later leg or repair a missing check while moving',()=>{
  const bad=drive((s,input)=>{
    if (s.turn!.leg==='first' && s.speed>0) return {...input,check:'shoulder-right'}
    if (s.turn!.leg==='back') return {...input,check:s.speed<0?'shoulder-right':input.check==='shoulder-right'?'shoulder-left':input.check}
    return input
  })
  const frames=replayDrive(bad)
  expect(bad.state.turn!.events).toEqual([{leg:'back',rule:'shoulder',tick:frames.findIndex(f=>f.speed<0)}])
})

it.each(['sequence','finish','cone'] as const)('distinguishes a %s fault from a clean turn',rule=>{
  const good=drive()
  const bad=drive((state,input)=>{
    if (rule==='sequence' && input.selectGear==='R') return {...input,selectGear:'D'}
    if (rule==='finish' && state.turn!.leg==='last' && state.z>=7.9) return {...input,brake:true,gas:false}
    if (rule==='cone' && state.turn!.leg==='last') return {...input,steer:0}
    return input
  })
  expect(assess(good.state).events).toEqual([])
  const frames=replayDrive(bad)
  expect(frames[0]).toEqual(replayDrive(good)[0])
  expect(frames.at(-2)?.eventTick).toBeNull()
  expect(bad.state).toMatchObject({outcome:rule==='cone'?'collision':'off-route',eventTick:bad.state.tick})
  const fault=rule==='cone' ? {title:'Osuma kartioon',tip:'Hidasta',severity:'vakava virhe'} :
    {title:threePointText.fi.faults[rule],tip:threePointText.fi[rule==='finish'?'finishTip':'sequenceTip'],severity:'virhe'}
  checkFinding(bad.state,bad.state.tick,{...fault,section,area:'Ajoneuvon käsittely'},rule==='cone'?2:3)
})

it('keeps the exercise optional and checks that the return bay is inside its own lane',()=>{
  expect(lessonExtras[4]).toContain(task.id)
  const shapes=debugNetwork(startPractice('threePoint'))
  expect(shapes.filter(shape=>shape.kind==='obstacle')).toHaveLength(threePointTrack.cones.length)
  const file=structuredClone(courseFile)
  file.map.threePoint.bay.x=0
  expect(()=>readCourseScenarios(file,new Set())).toThrow('map.threePoint')
  const invalid=structuredClone(courseFile)
  invalid.scenarios.threePoint.startAt.x=-1
  expect(()=>readCourseScenarios(invalid,new Set())).toThrow('course-three-point-turn.startAt')
})
