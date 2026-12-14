import {beforeAll,expect,it} from 'vitest'
import driver from '../scripts/exam-driver'
import {examFile} from '../src/content/exam-scenarios'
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
  expect(guide.observations.find(m=>m.key.startsWith('reverse-'))!.tick).toBeGreaterThan(arrival)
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
