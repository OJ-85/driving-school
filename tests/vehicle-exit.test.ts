import {beforeAll,expect,it} from 'vitest'
import {drills,startPractice,stepPractice} from '../src/sim/practice'
import {prepareCollisions} from '../src/sim/collisions'
import {assess} from '../src/learning/assessment'
import {examVerdict,finishExamStage} from '../src/learning/exam'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {exitConfig,exitCyclistZ} from '../src/sim/vehicle-exit'
import {neutral,type Input} from '../src/sim/vehicle'
import {packReplay} from '../src/learning/history'
import {playRecording} from '../src/sim/headless'
import {route} from '../src/sim/exam-road'
import {depotOrigin,startRoad,stepRoad} from '../src/sim/exam-route'

beforeAll(prepareCollisions)
function parked(seed=85) {
  const record=newRecording(seed,drills.exit.id)
  const initial=startRecording(record)
  if(initial.world!=='course' || !initial.exit) throw Error('Expected parked car')
  let s=initial
  function input(part:Partial<Input>={}){
    const value={...neutral,...part}
    s=stepPractice(s,value)
    record.inputs.push(value)
    return s
  }
  function waitUntil(z:number) {
    while(exitCyclistZ(s.exit!,s.tick)>z && s.outcome==='driving') input()
  }
  return {input,waitUntil,record}
}
it('secures the parked car, waits for the cyclist and replays opening and closing the door at the original ticks',async()=>{
  const {input,waitUntil,record}=parked()
  expect(input({cabin:'leave-vehicle'}).outcome).toBe('driving')
  input({cabin:'parking-brake'});input({cabin:'stop-engine'})
  waitUntil(-3);input({check:'mirror-left'});input({check:'shoulder-left'})
  const open=input({cabin:'open-driver-door'}), left=input({cabin:'leave-vehicle'})
  expect(open.outcome).toBe('driving')
  expect(left).toMatchObject({outcome:'finished',gear:'P',speed:0,exit:{openedAt:open.tick,leftAt:left.tick,events:[]}})
  const packed=packReplay(record)
  expect((await playRecording(packed,open.tick)).state).toEqual(open)
  expect(reconstruct(record).at(-1)).toEqual(left)
})
it.each([false,true])('interrupts a door conflict, even with both observations (door already open: %s)',alreadyOpen=>{
  const {input,waitUntil,record}=parked()
  if(!alreadyOpen) waitUntil(5)
  input({check:'mirror-left'});input({check:'shoulder-left'})
  let s=input({cabin:'open-driver-door'})
  while(s.outcome==='driving') s=input()
  expect(s.outcome).toBe('danger')
  expect(assess(s).events).toMatchObject([{tick:s.tick,severity:'vaaratilanne'}])
  expect(examVerdict([finishExamStage(s,record)]).complete).toBe(true)
})
it('grades missing preparations and stale observations separately from a conflict',()=>{
  const {input,waitUntil}=parked()
  input({check:'mirror-left'});input({check:'shoulder-left'})
  waitUntil(-20)
  const open=input({cabin:'open-driver-door'}), left=input({cabin:'leave-vehicle'})
  expect(assess(left).events).toMatchObject([{tick:open.tick,severity:'virhe'},{tick:left.tick,severity:'vakava virhe'}])
  const [look,secure]=assess(left,'en').events
  expect(look.tip).toContain('left mirror too early')
  expect(look.tip).toContain('left blind spot too early')
  expect(secure.tip).toContain('The parking brake was off. The engine was still running.')
  expect(exitConfig.rules.look.area).not.toBe(exitConfig.rules.secure.area)
})
it('starts the exit at the actual parked pose and preserves legacy finishes and full-route event timestamps',()=>{
  const parking={...startPractice('reverse'),z:6,tick:402,reverseEntry:true,phase:'reverse' as const,gear:'R' as const}
  const prior={...startRoad(),distance:depotOrigin-6,parking,gear:parking.gear,tick:55000}
  const input={...neutral,brake:true,selectGear:'P' as const}
  expect(stepRoad(prior,input,9)).toMatchObject({outcome:'finished',distance:depotOrigin-6})
  let s=stepRoad(prior,input,12)
  expect(s).toMatchObject({outcome:'driving',parking:{exit:{startTick:403},x:parking.x,z:parking.z},gear:'P'})
  while(s.parking!.exit && exitCyclistZ(s.parking!.exit,s.parking!.tick)>4) s=stepRoad(s,neutral,12)
  s=stepRoad(s,{...neutral,cabin:'open-driver-door'},12)
  expect(s.outcome).toBe('danger')
  expect(s.distance).toBeLessThan(route.finish)
  expect(assess(s).events.at(-1)).toMatchObject({tick:s.tick,severity:'vaaratilanne'})
  expect(assess(s).suggestion).toBe(drills.exit.id)
})
