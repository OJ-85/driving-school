import { expect, it } from 'vitest'
import { importRows } from '../src/learning/progress'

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
