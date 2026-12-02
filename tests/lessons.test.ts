import { describe, expect, it } from 'vitest'
import { lessons, passedDrive, resumeIndex, taskKey } from '../src/learning/lessons'
import { startSession } from '../src/sim/replay'
import { exerciseChoices } from '../src/view/exercises'

describe('MVP teaching path', () => {
  it('covers the eight specified lessons with playable, selectable tasks', () => {
    expect(lessons.map(item => item.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    for (const lesson of lessons) {
      expect(lesson.tasks.length).toBeGreaterThan(0)
      for (const id of lesson.tasks) {
        expect(exerciseChoices.filter(item => item.id === id)).toHaveLength(1)
        expect(startSession(id, 85).outcome).toBe('driving')
      }
    }
  })
  it('resumes at the first missing task and ignores unrelated or obsolete keys', () => {
    const lesson = lessons.find(item => item.number === 6)!
    const passed = new Set([taskKey(lessons[0], 0), '6/old-id', taskKey(lesson, 2)])
    expect(resumeIndex(lesson, passed)).toBe(0)
    passed.add(taskKey(lesson, 0))
    expect(resumeIndex(lesson, passed)).toBe(1)
    passed.add(taskKey(lesson, 1))
    expect(resumeIndex(lesson, passed)).toBe(-1)
  })
  it('requires a finished drive free of recorded faults', () => {
    const frame = startSession(lessons[0].tasks[0], 85)
    for (const outcome of ['driving', 'collision', 'off-route', 'timeout'] as const) {
      expect(passedDrive({ ...frame, outcome })).toBe(false)
    }
    expect(passedDrive({ ...frame, outcome: 'finished', eventTick: 1 })).toBe(false)
    expect(passedDrive({ ...frame, outcome: 'finished' })).toBe(true)
  })
})
