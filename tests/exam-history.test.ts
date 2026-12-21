import {expect,it} from 'vitest'
import {areas} from '../src/learning/areas'
import {examReadiness,examReadinessDetails,type ExamAttempt} from '../src/learning/exam'
import {packExam,readableExamHistory,validSharedExam} from '../src/learning/exam-sync'

const pass=(endedAt:number):ExamAttempt=>({
  id:'attempt-'+endedAt,endedAt,ticks:60,reason:null,
  scores:areas.map(area=>({area,grade:4})),answers:new Map(areas.map(area=>[area,4])),
})

function streak(...rows:unknown[]) {
  const {attempts,latestDamage}=readableExamHistory(rows)
  return examReadiness(attempts,latestDamage)
}

it('explains the streak with only the decisive results, newest first',()=>{
  const failed={...pass(2),reason:'Keskeytys'}
  const mixed=[pass(1),{...pass(4),kind:'full' as const},failed,pass(3)]
  expect(examReadinessDetails([])).toEqual({streak:0,ids:[]})
  expect(examReadinessDetails([failed,pass(1)])).toEqual({streak:0,ids:[failed.id]})
  expect(examReadinessDetails(mixed)).toEqual({streak:2,ids:['attempt-4','attempt-3',failed.id]})
  expect(examReadinessDetails([...mixed,pass(5)],2)).toEqual({streak:3,ids:['attempt-5','attempt-4','attempt-3']})
  expect(examReadinessDetails(mixed,3)).toEqual({streak:'damaged',ids:['attempt-4']})
  expect(examReadinessDetails(mixed,Infinity)).toEqual({streak:'damaged',ids:[]})
  const pending={...failed,id:'z',endedAt:3,answers:new Map([[areas[0],4 as const]])}
  expect(examReadinessDetails([...mixed,pending])).toEqual({streak:null,ids:['attempt-4','z']})
  expect(mixed.map(row=>row.endedAt)).toEqual([1,4,2,3])
})

it('does not silently join passes on opposite sides of a damaged result',()=>{
  const broken={...pass(3),scores:[]}
  expect(streak(pass(4),pass(1),broken,pass(2))).toBe('damaged')
  expect(streak(broken)).toBe('damaged')
  expect(streak(pass(5),broken,pass(4))).toBe('damaged')
  expect(streak(pass(6),pass(4),broken,pass(5))).toBe(3)
  expect(streak(pass(5),broken,{...pass(4),reason:'Keskeytys'})).toBe(1)
  expect(streak(broken,pass(4),{...pass(5),answers:undefined})).toBeNull()
  expect(streak({...broken,id:'other'},pass(3),pass(4),pass(5))).toBe('damaged')
})

it.each([null,undefined,NaN,Infinity,-1,'bad',9e15])('keeps an unknown finish time out of the list and meter (%s)',endedAt=>{
  const rows=[pass(4),{...pass(3),endedAt},pass(2),pass(1)]
  expect(readableExamHistory(rows).attempts.map(row=>row.endedAt)).toEqual([4,2,1])
  expect(streak(...rows)).toBe('damaged')
})

it('rejects contradictory pass grades and malformed rows without losing submitted answers',()=>{
  const record=pass(1)
  const failed=pass(2)
  failed.scores[0].grade=1
  const twos=pass(3)
  twos.scores[1].grade=2
  expect(validSharedExam(packExam(twos))).toBe(true)
  twos.scores[3].grade=2
  for(const item of [failed,twos]) {
    expect(validSharedExam(packExam(item))).toBe(false)
    expect(validSharedExam(packExam({...item,reason:'Hylätty'}))).toBe(true)
  }
  const bad=[null,failed,twos,{...pass(4),reason:' '},{...pass(5),scores:[null]},
    {...pass(6),ticks:NaN},{...pass(7),id:42},{...pass(8),evidence:[{}]}]
  const rows=readableExamHistory([record,...bad])
  expect(rows.attempts).toEqual([record])
  expect(rows.latestDamage).toBe(Infinity)
  expect(failed.scores[0].grade).toBe(1)
})

it('keeps legacy reflections pending until all four areas have explicit answers',()=>{
  const one=pass(1)
  const complete=Object.fromEntries(areas.map(area=>[area,null]))
  const partial={...one,answers:{[areas[0]]:4}}
  expect(streak(partial)).toBeNull()
  expect(streak({...one,answers:complete})).toBe(1)
  expect(streak({...one,answers:[4,4,4,4]})).toBeNull()
})
