import {beforeAll,expect,it} from 'vitest'
import {generatedRoads,routeTiming} from '../src/content/generated-exam-roads'
import {examRoadDescription,examStagesFor,examVerdict,finishExamStage} from '../src/learning/exam'
import {prepareCollisions} from '../src/sim/collisions'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {ruralRoad,ruralTour} from '../src/sim/rural-tour'
import {neutral,HZ} from '../src/sim/vehicle'
import driver from '../scripts/full-exam-driver'

beforeAll(prepareCollisions)
it('admits eight connected rural paths and combines them with both entries, destinations and forward parking tasks',()=>{
  const combinations=new Set<string>()
  for(let seed=0;seed<64;seed++){
    const plan=examStagesFor('full',seed)
    combinations.add([examRoadDescription(seed),...plan.map(s=>s.id)].join('|'))
    expect(plan).toHaveLength(6)
    expect(plan).toEqual(examStagesFor('full',seed+64))
  }
  expect(combinations.size).toBe(64)
  expect(generatedRoads).toHaveLength(8)
  for(const road of generatedRoads){
    expect(road.itinerary).not.toContain('Oikotie')
    expect(road.sections[0]).toMatchObject({at:0,name:'Harjuntie'})
    expect(road.sections.at(-1)?.name).toBe('Järvitie')
    expect(road.timing.eligible).toBe(true)
  }
  const limits=(...limits:number[])=>limits.map((limit,i)=>({at:i*100,name:'Tie',limit}))
  expect(routeTiming(limits(80),1000).eligible).toBe(false)
  expect(routeTiming(limits(80,50),30000).eligible).toBe(false)
  expect(routeTiming(limits(60),36000).eligible).toBe(false)
})
it.each([0,1,2,3,4,5,6,7])('drives generated rural path %i and reproduces its finish from the recording',seed=>{
  const record=newRecording(seed,ruralTour.scenarios.generated.id)
  let s=startRecording(record)
  if(s.world!=='rural-tour') throw Error('Expected rural tour')
  const road=ruralRoad(s)
  let higher=0
  while(s.outcome==='driving'){
    if(road.sections[road.sectionAt(s.distance)].limit>=60) higher++
    const input={...neutral,...driver(s)}
    record.inputs.push(input)
    const next=advanceSession(s,input,record.version)
    if(next.world!=='rural-tour') throw Error('Expected rural tour')
    s=next
  }
  expect(s).toMatchObject({routeIndex:seed,outcome:'finished',events:[]})
  expect(s.distance).toBeGreaterThanOrEqual(road.finishDistance)
  expect(higher/(s.tick+16*60*HZ)).toBeGreaterThanOrEqual(1/3)
  expect(s.tick/HZ+16*60).toBeGreaterThanOrEqual(45*60)
  let replay=startRecording(record)
  for(const input of record.inputs) replay=advanceSession(replay,input,record.version)
  expect(replay).toEqual(s)
},30000)
it('requires the assigned rural scenario and seed to complete a generated plan',()=>{
  const seed=61
  const stages=examStagesFor('full',seed).map(({id})=>{
    const record=newRecording(seed,id)
    return finishExamStage({...startRecording(record),outcome:'finished'},record)
  })
  expect(examVerdict(stages,'full',seed).complete).toBe(true)
  expect(examVerdict(stages,'full',seed+1).complete).toBe(false)
  expect(examVerdict(stages,'full').complete).toBe(false)
})
