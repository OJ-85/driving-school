import { expect, it } from 'vitest'
import { backupReviewCards, importRows } from '../src/learning/progress'
import { mergeTheoryCard } from '../src/learning/theory-review'
import { readBackupAnswers } from '../src/learning/save-format'
import { areas } from '../src/learning/areas'

it('distinguishes explicit unsure answers from incomplete backup reflections', () => {
  const grades = [5,null,2,4]
  const answers = Object.fromEntries(areas.map((area,i)=>[area,grades[i]]))
  expect(Array.from(readBackupAnswers(answers)!.values())).toEqual(grades)
  expect(readBackupAnswers(new Map(Object.entries(answers)))).toEqual(readBackupAnswers(answers))
  expect(readBackupAnswers(Object.fromEntries(areas.map(area=>[area,null])))?.size).toBe(4)
  for (const grade of [undefined,0,6,'3',3.5,false]) {
    expect(readBackupAnswers({...answers,[areas[1]]:grade})).toBeUndefined()
  }
  for (const value of [undefined,null,{},[],grades,{[areas[0]]:3}]) expect(readBackupAnswers(value)).toBeUndefined()
})

it('keeps only well-formed rows for known stores from a data export', () => {
  const rows = importRows({
    'passed-tasks': [{ key: 'ohitettu/1', value: true }, { key: {}, value: true }],
    'drive-reports': [{ key: 'a', value: { id: 'a' } }],
    'exam-replays': [{ key: ['local-exam', 0], value: { scenarioId: 'x' } }],
    'unknown-store': [{ key: 'x', value: 1 }],
  })
  expect(rows['passed-tasks']).toEqual([{ key: 'ohitettu/1', value: true }])
  expect(rows['drive-reports']).toEqual([{ key: 'a', value: { id: 'a' } }])
  expect(rows['exam-replays']).toHaveLength(1)
  expect('unknown-store' in rows).toBe(false)
  expect(() => importRows(null)).toThrow()
  expect(() => importRows({ 'passed-tasks': 'nope' })).toThrow()
  expect(() => importRows({ 'drive-reports': [{ key: 'b', value: { id: 'other' } }] })).toThrow()
  expect(() => importRows({ 'drive-replays': [{ key: 'b' }] })).toThrow()
})

const review = (step:number,dueDay:number) => ({key:'sumu',value:{id:'sumu',step,dueDay}})
const change = (value:number) => ({key:'sumu',value})
const restore = (queue:unknown[], timestamps?:unknown[]) => backupReviewCards(importRows({
  'theory-reviews':queue, 'theory-review-changes':timestamps,
}))

it('honours completed reviews and keeps permanent credit independent of the queue',()=>{
  const [active]=restore([review(2,118)],[change(100)])
  const [completed]=restore([],[change(200)])
  expect(completed).toEqual({id:'sumu',step:null,dueDay:0,updated:200,passed:false})
  const passed={...active,passed:true}
  expect(mergeTheoryCard(passed,completed)).toEqual({...completed,passed:true})
  expect(mergeTheoryCard(completed,passed)).toEqual({...completed,passed:true})
  const [again]=restore([review(0,122)],[change(300)])
  expect(mergeTheoryCard(completed,again)).toEqual(again)
})

it('compares answer days for undated backups and resolves equal timestamps consistently',()=>{
  const [earlier]=restore([review(2,117)]) // answered on day 110
  const [later]=restore([review(0,112)]) // answered on day 111
  expect(mergeTheoryCard(earlier,later)).toEqual(later)
  expect(mergeTheoryCard(later,earlier)).toEqual(later)
  const [scheduled]=restore([review(1,111)],[change(5)])
  const [sameTime]=restore([],[change(5)])
  expect(mergeTheoryCard(scheduled,later)).toEqual(scheduled)
  expect(mergeTheoryCard(sameTime,scheduled)).toEqual(scheduled)
  expect(mergeTheoryCard(scheduled,sameTime)).toEqual(scheduled)
})

it('rejects broken review pairs before a missing queue row can be mistaken for completion',()=>{
  const valid=review(0,110)
  for (const bad of [review(-1,110),review(3,110),review(.5,110),review(0,NaN),
    {...valid,key:'other'},{key:'sumu',value:{id:'sumu',step:null,dueDay:0}}])
    expect(()=>restore([bad],[change(5)])).toThrow()
  for (const stamp of [-1,0.5,NaN,Infinity,8.64e15+1]) expect(()=>restore([],[change(stamp)])).toThrow()
  expect(()=>restore([valid,valid])).toThrow()
  expect(()=>restore([],[change(5),change(6)])).toThrow()
  expect(()=>backupReviewCards(importRows({'theory-review-changes':[change(5)]}))).toThrow()
  expect(backupReviewCards(importRows({}))).toEqual([])
})
