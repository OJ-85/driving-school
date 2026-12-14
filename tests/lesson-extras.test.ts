import { expect, it } from 'vitest'
import { cleanFinish, type DriveReport } from '../src/learning/history'
import { lessonExtras } from '../src/content/lesson-extras'
import { lessons } from '../src/learning/lessons'
import { riskLessons } from '../src/content/risk-lessons'
import { exerciseChoices } from '../src/view/exercises'

it('offers existing extra exercises outside each lesson core', () => {
  const all = [...lessons, ...riskLessons]
  const ids = new Set(exerciseChoices.map(choice => choice.id))
  for (const lesson of all) {
    const extras = lessonExtras[lesson.number]
    expect(extras?.length, 'lesson ' + lesson.number).toBeGreaterThan(0)
    expect(extras.length).toBeLessThanOrEqual(4)
    for (const id of extras) {
      expect(ids.has(id), id).toBe(true)
      expect(lesson.tasks.some(task => task.id === id), id).toBe(false)
    }
  }
  expect(Object.keys(lessonExtras).map(Number).sort((a, b) => a - b)).toEqual(all.map(lesson => lesson.number).sort((a, b) => a - b))
  const used = Object.values(lessonExtras).flat()
  expect(new Set(used).size).toBe(used.length)
})

const assessment = (severity?: string) => ({events: severity ? [{severity}] : []}) as unknown as DriveReport['assessment']

it('counts an extra practice as done only after a finish without a dangerous situation', () => {
  expect(cleanFinish({outcome: 'finished', assessment: assessment()})).toBe(true)
  expect(cleanFinish({outcome: 'finished', assessment: assessment('virhe')})).toBe(true)
  expect(cleanFinish({outcome: 'finished', assessment: assessment('vaaratilanne')})).toBe(false)
  expect(cleanFinish({outcome: 'collision', assessment: assessment()})).toBe(false)
})

it('keeps event retries separate from completed extra practice, even at the start', () => {
  const drive = {outcome: 'finished' as const, assessment: assessment()}
  expect(cleanFinish({...drive, retryFromTick: 10})).toBe(false)
  expect(cleanFinish({...drive, retryFromTick: 0})).toBe(false)
  expect(cleanFinish(drive)).toBe(true)
})
