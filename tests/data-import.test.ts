import { expect, it } from 'vitest'
import { importRows } from '../src/learning/progress'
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
    'drive-reports': [{ key: 'a', value: { id: 'a' } }, { key: 'b', value: { id: 'other' } }],
    'exam-replays': [{ key: ['local-exam', 0], value: { scenarioId: 'x' } }],
    'unknown-store': [{ key: 'x', value: 1 }],
  })
  expect(rows['passed-tasks']).toEqual([{ key: 'ohitettu/1', value: true }])
  expect(rows['drive-reports']).toEqual([{ key: 'a', value: { id: 'a' } }])
  expect(rows['exam-replays']).toHaveLength(1)
  expect('unknown-store' in rows).toBe(false)
  expect(() => importRows(null)).toThrow()
  expect(() => importRows({ 'passed-tasks': 'nope' })).toThrow()
})
