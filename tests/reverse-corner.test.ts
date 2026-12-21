import {beforeAll,expect,it} from 'vitest'
import type {Action} from '../src/controls/bindings'
import {keyboardSteer} from '../src/controls/steering'
import {courseFile,drills,readCourseScenarios,reverseTrack} from '../src/content/course-scenarios'
import {assessmentText} from '../src/content/assessment-translations'
import {reverseCornerText} from '../src/content/handling-text'
import {lessonExtras} from '../src/content/lesson-extras'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {driveReport} from '../src/learning/history'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {startPractice,stepPractice,type PracticeState} from '../src/sim/practice'
import {reverseCornerGuide} from '../src/sim/reverse-corner'
import {stopMargins} from '../src/sim/stop-bay'
import {newRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {debugNetwork} from '../src/view/debug-network'
import {handlingReplay} from '../src/view/handling-review'
import {handlingCue,reverseCornerGuidance} from '../src/view/handling-cues'
import {manoeuvreGuide} from '../src/view/manoeuvre-guide'
import {savedTranslatedTask} from '../src/view/saved-lesson'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)
const task=drills.reverseCorner
const languages=['fi','sv','en'] as const

// Follow the displayed keys with the same steering ramp and one-shot gear
// selection as the cockpit. No speed or heading targets are supplied to the driver.
function follow(language:typeof languages[number],pedal:true|number,interval:number,delay:number,exercise?:'pause'|'overshoot') {
  const pending:string[]=[],gears:string[]=[]
  const analog=typeof pedal==='number'
  let s=startPractice('reverseCorner'),last='',cue='',steer=0,paused=false,passed=false
  while (s.outcome==='driving' && s.tick<3600) {
    if (s.tick%interval===0) {
      cue=reverseCornerGuidance(s,language,(action,locale)=>{
        if (locale!==language) throw Error('Wrong binding language')
        return action
      }).action
      if (cue.includes('(park)')) {
        expect(s).toMatchObject({reverseEntry:true,gatesPassed:2})
        expect(Math.abs(s.speed)).toBe(0)
        expect(cue).toContain('(brake)')
        expect(handlingCue(s,language,a=>a)).toContain('(park)')
      }
      if (s.reverseEntry && s.speed && handlingCue(s,language,a=>a).includes('(park)'))
        throw Error('Reduced guidance offered Park while moving')
      if (exercise==='pause' && !paused && s.heading<-.65) {
        cue='(brake)'
        paused=s.speed===0
      }
      if (exercise==='overshoot' && !passed && s.x>8 && cue.includes('(brake)')) {
        passed=stopMargins(s,'corner').far<0
        if (!passed) cue=-s.speed<.56 ? '(gas)' : ''
      }
    }
    pending.push(cue)
    const now=pending.length>delay ? pending.shift()! : ''
    const on=(key:Action)=>now.includes('('+key+')')
    const press=(key:Action)=>on(key) && !last.includes('('+key+')')
    const direction=on('steerRight') ? 1 : on('steerLeft') ? -1 : 0
    steer=analog ? direction : keyboardSteer(steer,direction,s.speed)
    const before=s.gear
    s=stepPractice(s,{...neutral,gas:on('gas') && pedal,brake:on('brake'),steer,analog:analog||undefined,
      selectGear:press('reverse')?'R':press('drive')?'D':press('park')?'P':undefined,
      check:on('mirror-center')?'mirror-center':on('shoulder-right')?'shoulder-right':undefined})
    if (before!==s.gear) gears.push(s.gear)
    last=now
  }
  expect(s,JSON.stringify({pedal,interval,delay,last})).toMatchObject({
    outcome:'finished',gear:'P',gatesPassed:2,sawMirror:true,sawShoulder:true,eventTick:null,reverseEntry:true,
  })
  expect(stopMargins(s,'corner').inside).toBe(true)
  expect(gears).toEqual(exercise==='overshoot'?['R','D','R','P']:['R','P'])
  if(exercise==='overshoot') expect(passed).toBe(true)
  if(exercise==='pause') expect(paused).toBe(true)
}

it.each(languages)('guides both gates and a stationary shift to P in %s',language=>{
  for (const pedal of [true,1,.5] as const) for (const interval of [1,6,12])
    for (const delay of [0,6,12,18,21,24,27,30]) follow(language,pedal,interval,delay)
},15000)

it.each(['pause','overshoot'] as const)('resumes the corner exercise after a deliberate %s',exercise=>{
  follow('en',true,6,24,exercise)
})

function drive(control:(s:PracticeState)=>Partial<Input>,check=true) {
  const record=newRecording(85,task.id)
  let state=startPractice('reverseCorner')
  const start:Partial<Input>[]=[{check:'mirror-center'},check?{check:'shoulder-right'}:{},{brake:true,selectGear:'R'}]
  while (state.outcome==='driving' && state.tick<2000) {
    const input={...neutral,...(start[state.tick] ?? control(state))}
    record.inputs.push(input)
    state=stepPractice(state,input)
  }
  expect(state.outcome).not.toBe('driving')
  return {state,record}
}

// Hold full right lock between two input frames. No position or heading overrides.
function manoeuvre(start=294,release=445,stop=7.3) {
  return (s:PracticeState):Partial<Input>=> s.x>=stop
    ? {brake:true,selectGear:s.speed===0?'P':undefined}
    : {gas:true,steer:s.tick>=start && s.tick<release?1:0}
}

it.each([[1.4,false],[2,true],[3,false],[3,true]] as const)('is drivable at %s m/s with analog=%s', (speed,analog)=>{
  let steer=0
  const run=drive(s=>{
    if (s.tick%8===0) steer=reverseCornerGuide(s)
    return s.reverseEntry ? {brake:true,selectGear:s.speed===0?'P':undefined}
      : {gas:-s.speed<speed,steer,analog:analog||undefined}
  })
  expect(run.state).toMatchObject({gear:'P',gatesPassed:2,outcome:'finished',eventTick:null,reverseEntry:true})
  const frames=replayDrive(run)
  const report=driveReport(run.state,task.id,task.title)
  expect(savedTranslatedTask(report)?.id).toBe(task.id)
  const entry=frames.findIndex(f=>f.gatesPassed===1),exit=frames.findIndex(f=>f.gatesPassed===2)
  const halfway=frames.findIndex(f=>f.heading<=-Math.PI/4),bay=frames.findIndex(f=>f.reverseEntry)
  expect(entry<halfway && halfway<exit && exit<bay).toBe(true)
  for (const language of languages) {
    const grade=translateSavedAssessment(report.assessment,run.state,language)
    expect(grade.scores.filter(row=>row.grade===5)).toHaveLength(2)
    expect(grade.events).toEqual([])
    if (language!=='fi') for (const row of grade.scores.filter(row=>row.strength)) {
      expect(Object.values(task.goals)).not.toContain(row.strength)
    }
    const review=handlingReplay(run.state,frames,run.record.inputs,[],language)
    expect(review.labels.get(halfway)).toBe(reverseCornerText[language].halfway)
    expect([...review.overhead]).toEqual([entry,halfway,exit,bay,run.state.tick])
  }
})

it.each([
  ['straight',manoeuvre(294,0),'collision',1,assessmentText.fi.coneRule,assessmentText.fi.contactTip],
  ['missed exit',manoeuvre(294,480),'off-route',1,reverseCornerText.fi.route,reverseCornerText.fi.routeTip],
  ['short of bay',manoeuvre(294,445,5),'off-route',2,reverseCornerText.fi.bay,reverseCornerText.fi.bayTip],
  ['angled',manoeuvre(319,492),'off-route',2,reverseCornerText.fi.alignment,reverseCornerText.fi.alignmentTip],
] as const)('grades the actual turn and replays the fault when %s',(_,control,outcome,gatesPassed,title,tip)=>{
  const good=drive(manoeuvre()),bad=drive(control)
  expect(good.state).toMatchObject({outcome:'finished',eventTick:null})
  expect(assess(good.state).events).toEqual([])
  expect(bad.state).toMatchObject({outcome,gatesPassed,eventTick:bad.state.tick})
  const frames=replayDrive(bad)
  expect(frames[0]).toEqual(replayDrive(good)[0])
  expect(frames.at(-2)?.eventTick).toBeNull()
  const collision=outcome==='collision'
  if(collision) {
    const guide=manoeuvreGuide(frames,'sv')!
    expect(guide.timeline).toEqual([{key:'closest',tick:bad.state.tick,label:'Minsta avstånd · 0,00 m',view:'above'}])
    expect(guide.describe(bad.state).reading).toBe('Kontakt med en kon')
    expect(guide.describe(frames.at(-2)!).reading).toMatch(/^Närmaste kon/)
  }
  checkFinding(bad.state,bad.state.tick,{title,tip,area:'Ajoneuvon käsittely',section:'Harjoitusradan tavoite',
    severity:collision?'vakava virhe':'virhe'},collision?2:3)
  const saved=assess(bad.state)
  expect(saved.suggestion).toBe(task.id)
  for (const language of ['sv','en'] as const) {
    const translated=translateSavedAssessment(saved,bad.state,language)
    expect(translated.events).toEqual(assess(bad.state,language).events)
    expect(translated.events[0].tip).not.toBe(tip)
  }
})

it('keeps the first reversing error even when the path and parking are correct',()=>{
  const clean=drive(manoeuvre()),bad=drive(manoeuvre(),false)
  expect(bad.state).toMatchObject({outcome:'finished',x:clean.state.x,z:clean.state.z,heading:clean.state.heading})
  const tick=replayDrive(bad).findIndex(frame=>frame.speed<0)
  expect(assess(bad.state).events).toMatchObject([{tick,title:assessmentText.fi.shoulderMissed}])
})

it('permits a pause between gates and rejects a forward shortcut on resuming',()=>{
  const run=drive(s=>{
    if (!s.gatesPassed) return {gas:true}
    if (s.gear==='D') return {gas:true}
    return {brake:true,selectGear:s.speed===0?'D':undefined}
  })
  const frames=replayDrive(run)
  expect(frames.some(s=>s.gatesPassed===1 && s.speed===0 && s.eventTick===null)).toBe(true)
  expect(run.state).toMatchObject({outcome:'off-route',eventTick:frames.findIndex(f=>f.speed>0)})
})

it('validates the turning lane, gates, spawn and bay against the same geometry used in the map',()=>{
  expect(lessonExtras[4]).toContain(task.id)
  const shapes=debugNetwork(startPractice('reverseCorner'))
  expect(shapes.filter(shape=>shape.kind==='obstacle')).toHaveLength(reverseTrack.cones.length)
  expect(shapes.filter(shape=>shape.kind==='mark')).toHaveLength(3)
  for (const change of [{laneWidth:2},{gateOffset:6},{radius:3}]) {
    const file=structuredClone(courseFile)
    Object.assign(file.map.reverseCorner,change)
    expect(()=>readCourseScenarios(file,new Set())).toThrow('map.reverseCorner')
  }
  const file=structuredClone(courseFile)
  file.scenarios.reverseCorner.startAt.z=-2
  expect(()=>readCourseScenarios(file,new Set())).toThrow('course-reverse-corner.startAt')
})
