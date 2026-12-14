import {beforeAll,expect,it} from 'vitest'
import driver from '../scripts/exam-driver'
import {examFile} from '../src/content/exam-scenarios'
import {assessmentText} from '../src/content/assessment-translations'
import {drills} from '../src/content/course-scenarios'
import {examRoadText} from '../src/content/exam-road-text'
import {junctionReplayText} from '../src/content/junction-replay-text'
import {residentialExamText} from '../src/content/residential-exam-text'
import {translateSavedAssessment} from '../src/learning/assessment'
import {finishExamStage,packExamStages} from '../src/learning/exam'
import {prepareCollisions} from '../src/sim/collisions'
import {route} from '../src/sim/exam-road'
import {startRoad,stepRoad,type RouteState} from '../src/sim/exam-route'
import {newRecording,startRecording} from '../src/sim/replay'
import {HZ,neutral} from '../src/sim/vehicle'
import {exitConfig,exitFrame} from '../src/sim/vehicle-exit'
import {examSpeed,residentialExamGuide} from '../src/view/residential-exam-guide'
import {replayDrive} from './rule-pair'

beforeAll(prepareCollisions)

for(const [limit,distance,rule] of [[30,0,'limit'],[40,1400,'limit'],[20,route.schoolGate,'children']] as const) {
  it('accepts exactly '+limit+' km/h and flags the next representable speed',()=>{
    const speed=limit/3.6
    const next=speed+2**(Math.floor(Math.log2(speed))-52)
    // Neutral input subtracts rolling resistance once before evaluation.
    const advance=(v:number)=>stepRoad({...startRoad(),distance,speed:v+.45/HZ},neutral)
    const exact=advance(speed),over=advance(next)
    expect(exact.speed).toBe(speed)
    expect(over.speed).toBe(next)
    expect(exact.events).toEqual([])
    expect(over.events.map(e=>e.rule)).toEqual([rule])
    expect(examSpeed(exact,'en')).toBe(limit+'.0 km/h')
    expect(examSpeed(over,'sv')).toBe('> '+limit+',0 km/h')
  })
}

it('keeps every street, crossing, stop and depot event on the original exam clock',()=>{
  const record=newRecording(85,examFile.activeScenarioId)
  let state=startRecording(record) as RouteState
  while(state.outcome==='driving') {
    const input={...neutral,...driver(state)}
    record.inputs.push(input)
    state=stepRoad(state,input,record.version)
  }
  expect(state.outcome).toBe('finished')
  const frames=replayDrive({state,record})
  const guide=residentialExamGuide(frames,'en',record.inputs)!
  const tick=(key:string)=>guide.observations.find(m=>m.key===key)!.tick
  for(const [i,s] of route.streets.entries()) {
    if(!i) continue
    const t=tick('sign-'+i)
    expect(frames[t-1].distance+2.2).toBeLessThan(s.at)
    expect(frames[t].distance+2.2).toBeGreaterThanOrEqual(s.at)
    expect(guide.describe(frames[t]).reading).toContain(s.name+' · Current limit '+s.limit+' km/h')
  }
  for(const [i,walker] of state.walkers.entries()) {
    const t=tick('walker-'+i)
    expect(frames[t-1].walkers[i].x).toBe(walker.startX)
    expect(frames[t].walkers[i].x).toBeLessThan(walker.startX)
    expect(tick('clear-'+i)).toBeGreaterThan(t)
    expect(guide.describe(frames[tick('clear-'+i)]).reading).toContain('Pedestrian cleared your path')
  }
  for(const [i,line] of route.stopLines.entries()) {
    const stop=frames[tick('stop-'+i)],pass=tick('passed-'+i)
    expect(stop.speed).toBe(0)
    expect(stop.stopsMade).toContain(line)
    expect(guide.describe(stop).reading).toContain('Full stop before the line')
    expect(frames[pass-1].distance+2.2).toBeLessThanOrEqual(line)
    expect(frames[pass].distance+2.2).toBeGreaterThan(line)
  }
  const school=guide.describe(frames[tick('children')])
  expect(school.reading).toContain('30 km/h')
  expect(school.reading).toContain('20 km/h')
  expect(tick('school-clear')).toBeGreaterThan(tick('children'))
  const arrival=tick('arrival'),parked=tick('parked'),bike=tick('bike')
  expect(frames[arrival-1].parking).toBeNull()
  expect(frames[arrival].parking?.tick).toBe(0)
  const reverse=guide.observations.find(m=>m.key.startsWith('reverse-'))!.tick
  expect(reverse).toBeGreaterThan(arrival)
  expect(guide.timeline).toContainEqual({key:'before-reverse-mirror',tick:arrival+1,label:'Before reversing · Interior mirror',view:'driver'})
  expect(guide.timeline).toContainEqual({key:'before-reverse-shoulder',tick:arrival+2,label:'Before reversing · Over the right shoulder',view:'driver'})
  expect(guide.timeline).toContainEqual({key:'reverse-'+reverse,tick:reverse,label:'Reversing began',view:'above'})
  expect(Math.abs(frames[reverse-1].speed)).toBe(0)
  expect(frames[reverse].speed).toBeLessThan(0)
  expect(frames[parked].parking!.gear).toBe('P')
  expect(bike).toBeGreaterThan(parked)
  expect(exitFrame(frames[bike-1])!.z).toBeGreaterThanOrEqual(exitConfig.cyclist.clearAt)
  expect(exitFrame(frames[bike])!.z).toBeLessThan(exitConfig.cyclist.clearAt)
  expect(tick('door')).toBeGreaterThan(bike)
  expect(tick('door')).toBe(arrival+state.parking!.exit!.openedAt!)
  const check=(key:string)=>guide.timeline.find(m=>m.key===key)!.tick!
  expect(check('mirror-left')).toBe(arrival+state.parking!.exit!.mirrorTick!)
  expect(check('shoulder-left')).toBe(arrival+state.parking!.exit!.shoulderTick!)
  expect(frames[check('mirror-left')].gaze).toBe('mirror-left')
  expect(frames[check('shoulder-left')].gaze).toBe('shoulder-left')
  expect(guide.describe(frames[parked]).reading).toContain('Cyclist approaching from behind')
  expect(guide.describe(frames[bike-1]).reading).toContain('The cyclist is beside the door.')
  expect(guide.describe(frames[bike]).reading).toContain('Cyclist passed the door')
  expect(tick('left')).toBe(state.tick)
  expect(guide.describe(state).message).toBe('You left the car')

  // Follow the same route, but look over the shoulder only after opening.
  const late=stepRoad(frames[check('mirror-left')],{...neutral,cabin:'open-driver-door'},record.version)
  const after=stepRoad(late,{...neutral,check:'shoulder-left'},record.version)
  const altered=residentialExamGuide([...frames.slice(0,late.tick),late,after],'en',record.inputs)!
  const missing=altered.timeline.find(m=>m.key==='shoulder-left')
  expect(missing).toMatchObject({missing:'No check'})
  expect(missing).not.toHaveProperty('tick')
  expect(altered.timeline.find(m=>m.key==='door')!.tick).toBe(late.tick)
  expect(altered.describe(late).message).toContain('blind spot')
},30000)

it('preserves the first reverse decision across the depot clock, later looks and archived exam reports',()=>{
  const approach=newRecording(85,examFile.activeScenarioId)
  let arrived=startRecording(approach) as RouteState
  while(!arrived.parking && arrived.outcome==='driving') {
    const input={...neutral,...driver(arrived)}
    approach.inputs.push(input)
    arrived=stepRoad(arrived,input,approach.version)
  }
  expect(arrived.parking?.tick).toBe(0)
  for(const missed of ['mirror','shoulder','both'] as const) {
    const record={...approach,inputs:[...approach.inputs]}
    let state=arrived
    while(state.outcome==='driving') {
      const input={...neutral,...driver(state)}
      if(!state.parking!.exit && input.check && (missed==='both'||input.check.startsWith(missed))) delete input.check
      record.inputs.push(input)
      state=stepRoad(state,input,record.version)
    }
    expect(state.outcome).toBe('finished')
    const frames=replayDrive({state,record})
    const tick=frames.findIndex(f=>f.speed<0)
    expect(state.parking!.uncheckedReverseTick).toBe(tick-arrived.tick)
    expect(state.parking!.exit!.mirrorTick).not.toBeNull()
    expect(state.parking!.exit!.shoulderTick).not.toBeNull()
    const stage=finishExamStage(state,record),saved=stage.assessment
    expect(saved.events).toHaveLength(1)
    expect(saved.events[0]).toMatchObject({tick,severity:'virhe',practicePack:'parking'})
    expect(saved.weakest?.grade).toBe(3)
    expect(saved.suggestion).toBe(drills.reverse.id)
    const archive=packExamStages([stage])[0].summary
    const legacy={...saved,events:[{...saved.events[0],title:assessmentText.fi.reverseRule,tip:assessmentText.fi.reverseTip}]}
    for(const language of ['fi','sv','en'] as const) {
      const guide=residentialExamGuide(frames,language,record.inputs)!
      const copy=assessmentText[language]
      const title=missed==='both'?copy.reverseRule:missed==='mirror'?copy.mirrorMissed:copy.shoulderMissed
      const tip=missed==='both'?copy.reverseTip:missed==='mirror'?examRoadText[language].reverseMirror:examRoadText[language].reverseShoulder
      const expected={title,tip}
      expect(guide.describe(frames[tick]).message).toBe(expected.tip)
      expect(guide.timeline.filter(m=>m.tick===tick)).toEqual([
        {key:'reverse-'+tick,label:residentialExamText[language].reverse+' · '+title,tick,view:'above'},
      ])
      for(const check of ['mirror','shoulder']) {
        const key='before-reverse-'+check
        const item=guide.timeline.find(m=>m.key===key)!
        if(missed===check || missed==='both') {
          expect(item).toMatchObject({missing:junctionReplayText[language].missing})
          expect(item).not.toHaveProperty('tick')
          expect(guide.timeline.indexOf(item)).toBeLessThan(guide.timeline.findIndex(m=>m.key==='reverse-'+tick))
        } else expect(item.tick).toBe(arrived.tick+(check==='mirror'?1:2))
      }
      if(language==='fi') expect(saved.events[0]).toMatchObject(expected)
      else {
        expect(archive[language]).toEqual([expected])
        expect(translateSavedAssessment(legacy,state,language).events[0]).toMatchObject({...expected,tick})
      }
    }
  }
},30000)
