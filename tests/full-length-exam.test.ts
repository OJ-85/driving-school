import {beforeAll,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {examAttempt,examPlans,examVerdict,finishExamStage,packExamStages,type ExamStageResult} from '../src/learning/exam'
import {advanceSession,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {ruralPose,ruralSection,ruralTour,ruralTourCue,ruralVoiceCue,ruralTraffic,startRuralTour,stepRuralTour} from '../src/sim/rural-tour'
import {validateRuralTour} from '../src/content/rural-tour-road'
import {signposted,startSignposted,stepSignposted} from '../src/sim/signposted'
import {neutral} from '../src/sim/vehicle'
import {examStageTicks} from '../src/learning/exam-replay-sync'
import driver from '../scripts/full-exam-driver'
import {keyboardExam} from '../scripts/keyboard-exam'
beforeAll(prepareCollisions)

it('keeps keyboard commands separate from the wheel positions in the six saved stages',async()=>{
  const {controls,results}=await keyboardExam()
  const attempt=examAttempt(results,'full',controls.seed)
  expect(attempt.reason).toBeNull()
  expect(attempt.scores.map(score=>score.grade)).toEqual([5,5,5,5])
  expect(controls.stages).toHaveLength(6)
  const stages=packExamStages(results)
  for(const [index,stage] of controls.stages.entries()){
    expect(stage.runs.every(({input})=>[-1,0,1].includes(input.steer??0))).toBe(true)
    expect(stage.runs.reduce((ticks,run)=>ticks+run.ticks,0)).toBe(stage.ticks)
    expect(examStageTicks(JSON.parse(JSON.stringify(stages[index])))).toBe(stage.ticks)
  }
  expect(stages[2].replay.runs.some(({input})=>input.steer && Math.abs(input.steer)<1)).toBe(true)
  expect(results[3].end).toMatchObject({world:'signposted',destination:'Koskela',decisions:[{to:'kylat'},{to:'koskela'}]})
  expect(results[4].end).toMatchObject({world:'parking',gear:'P',reversedIntoSpace:false})
  expect(results[5].end).toMatchObject({world:'exam-road',parking:{gear:'P',reverseEntry:true}})
},30000)

it('drives the full exam through six graded stages in about 45 simulation minutes',()=>{
  const results:ExamStageResult[]=[]
  let roadTicks=0,highwayTicks=0,used80=false
  for(const plan of examPlans.full){
    expect(examVerdict(results,'full').complete).toBe(false)
    const record=newRecording(undefined,plan.id)
    let s=startRecording(record)
    while(s.outcome==='driving'){
      if(s.world==='rural-tour' || s.world==='rural-entry' || s.world==='signposted' || (s.world==='exam-road' && !s.parking)) roadTicks++
      if(s.world==='rural-tour'){
        const limit=ruralTour.map.sections[ruralSection(s.distance)].limit
        if(limit>=60) highwayTicks++
        if(limit===80) used80=true
      }
      const input={...neutral,...driver(s)}
      record.inputs.push(input)
      s=advanceSession(s,input,record.version)
    }
    const result=finishExamStage(s,record)
    const [stage] = packExamStages([result])
    expect(examStageTicks(JSON.parse(JSON.stringify(stage)))).toBe(s.tick)
    expect(result).toMatchObject({outcome:'finished',assessment:{events:[]}})
    if(s.world==='rural-tour'){
      expect(s.distance).toBeGreaterThanOrEqual(ruralTour.triggers.finishDistance)
      expect(reconstruct(record).at(-1)).toEqual(s)
    }
    if(s.world==='signposted') expect(s.decisions.map(d=>d.to)).toEqual(['kylat','rantala'])
    if(s.world==='parking') expect(s).toMatchObject({gear:'P',reversedIntoSpace:false})
    if(s.world==='exam-road') expect(s.parking).toMatchObject({gear:'P',reverseEntry:true})
    results.push(result)
  }
  expect(()=>examAttempt(results.slice(0,2),'short')).toThrow('kesken')
  const attempt=examAttempt(results,'full')
  expect(attempt.kind).toBe('full')
  expect(attempt.reason).toBeNull()
  expect(attempt.scores.map(s=>s.grade)).toEqual([5,5,5,5])
  expect(roadTicks/3600).toBeGreaterThanOrEqual(45)
  expect(highwayTicks/roadTicks).toBeGreaterThanOrEqual(1/3)
  expect(used80).toBe(true)
  expect(attempt.ticks/3600).toBeLessThan(46)
},30000)
it('continues past a safe navigation mistake and interrupts an abandoned or dangerous drive',()=>{
  const s=startSignposted(signposted.scenarios.rantala)
  const wrong=stepSignposted({...s,x:10.1,z:2.25,heading:Math.PI/2},neutral)
  const stage=finishExamStage(wrong,newRecording(85,s.scenarioId))
  expect(stage).toMatchObject({missedDirection:true,outcome:'off-route'})
  expect(examVerdict([stage],'full')).toMatchObject({complete:false,reason:null})
  const off=finishExamStage(stepSignposted({...s,x:7},neutral),stage.record)
  expect(examVerdict([off],'full')).toMatchObject({complete:true,reason:'Annettu tehtävä jäi kesken.'})
  const tour=startRuralTour(85),car=ruralTraffic(tour,800).find(a=>a.at>10)!
  for(const [gap,outcome] of [[22,'danger'],[2,'collision']] as const){
    const distance=car.at-gap
    const conflict=stepRuralTour({...tour,...ruralPose(distance,-2.05),distance},neutral)
    expect(conflict.outcome).toBe(outcome)
    expect(examVerdict([finishExamStage(conflict,newRecording(85,tour.scenarioId))],'full').complete).toBe(true)
  }
})
it('pairs each rural navigation clip with its caption at the corresponding stretch of road',()=>{
  const s=startRuralTour(85)
  for(const [distance,cue] of [[0,'harjuntie'],[5353,'kyla'],[ruralTour.triggers.finishDistance-80,'jarvitie']] as const){
    const state={...s,distance}
    expect(ruralVoiceCue(state)).toBe(cue)
    expect(ruralTourCue(state)).toContain(ruralTour.voice[cue])
    expect(ruralTourCue(state,'sv')).toContain({harjuntie:'Följ landsvägen',kyla:'genom byn',jarvitie:'närmar dig Järvitie'}[cue])
    expect(ruralTourCue(state,'en')).toContain({harjuntie:'Follow the rural road',kyla:'through the village',jarvitie:'approaching Järvitie'}[cue])
  }
  expect(ruralVoiceCue({...s,distance:8400})).toBeUndefined()
  expect(Object.keys(import.meta.glob('/src/audio/fi/rural-tour/*.mp3',{query:'?url'})).sort())
    .toEqual(Object.keys(ruralTour.voice).map(c=>'/src/audio/fi/rural-tour/'+c+'.mp3').sort())
})
it('checks rural speed zones, lane and road boundaries using the curved alignment',()=>{
  const tour=startRuralTour(85),distance=7200
  expect(ruralTour.map.sections[ruralSection(distance)].limit).toBe(50)
  const fast=stepRuralTour({...tour,...ruralPose(distance,2.05),distance,speed:18,overLimitTicks:59},neutral)
  expect(fast.events[0]).toMatchObject({rule:'limit',section:ruralSection(distance)})
  const wrong=stepRuralTour({...tour,...ruralPose(distance,-.1),distance},neutral)
  expect(wrong.events.some(e=>e.rule==='lane')).toBe(true)
  const edge=stepRuralTour({...tour,...ruralPose(distance,4.2),distance},neutral)
  expect(edge).toMatchObject({outcome:'off-route',events:[{rule:'edge'}]})
  expect(ruralTraffic(tour,800)).not.toEqual(ruralTraffic(startRuralTour(84),800))
  const bad=structuredClone(ruralTour)
  bad.map.bends[1].at=bad.map.bends[0].at
  expect(()=>validateRuralTour(bad)).toThrow('.map')
})
