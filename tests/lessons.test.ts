import { describe, expect, it } from 'vitest'
import { examPreparation, lessonPath, lessons, nextTaskIndex, passedDrive, resumeIndex, skipKey, taskKey } from '../src/learning/lessons'
import { newRecording, startRecording, startSession } from '../src/sim/replay'
import { riskLessons } from '../src/content/risk-lessons'
import { exerciseChoices } from '../src/view/exercises'
import { guidedTaskText } from '../src/content/guided-task-translations'
import { lessonArea, lessonOverview } from '../src/content/lesson-translations'

describe('MVP teaching path', () => {
  it('counts only completed lessons 1–8 and finds the first gap even after skips and later lessons', () => {
    const passed = new Set<string>()
    expect(examPreparation(passed)).toEqual({done: 0, next: lessons[0]})
    for (const lesson of [...lessons, ...riskLessons]) {
      lesson.tasks.forEach((_, i) => passed.add(taskKey(lesson, i)))
    }
    for (const lesson of [lessons[4], lessons[6]]) {
      passed.add(skipKey(lesson))
      passed.delete(taskKey(lesson, 1))
    }
    expect(examPreparation(passed)).toEqual({done: 6, next: lessons[4]})
    passed.add(taskKey(lessons[4], 1))
    expect(examPreparation(passed)).toEqual({done: 7, next: lessons[6]})
    passed.add(taskKey(lessons[6], 1))
    expect(examPreparation(passed)).toEqual({done: 8, next: undefined})
  })
  it('provides instructions, task titles, areas and completion summaries in every guided language', () => {
    for (const lesson of [...lessons, ...riskLessons]) {
      const languages = ['fi','sv','en'] as const
      expect(new Set(languages.map(lang => lessonOverview(lesson, lang).summary)).size).toBe(3)
      expect(new Set(languages.map(lang => lessonArea(lesson, lang))).size).toBe(3)
      for (const {id} of lesson.tasks) {
        const exercise = exerciseChoices.find(item => item.id === id)!
        const texts = languages.map(lang => guidedTaskText(exercise, lang))
        expect(new Set(texts.map(text => text.title)).size).toBe(3)
        expect(new Set(texts.map(text => text.brief)).size).toBe(3)
        expect(texts.every(text => text.title.trim() && text.brief.trim())).toBe(true)
      }
    }
  })
  it('covers the first sixteen lessons with playable, selectable tasks', () => {
    expect(lessons.map(item => item.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])
    for (const lesson of lessons) {
      expect(lesson.tasks.length).toBeGreaterThan(0)
      for (const {id} of lesson.tasks) {
        expect(exerciseChoices.filter(item => item.id === id)).toHaveLength(1)
        expect(startSession(id, 85).outcome).toBe('driving')
      }
    }
  })
  it('opens the four risk lessons independently and keeps both speeds of each braking drill distinct', () => {
    expect(riskLessons.map(item => item.number)).toEqual([17,18,19,20])
    const keys = new Set<string>()
    for (const lesson of riskLessons) {
      for (const [i,task] of lesson.tasks.entries()) {
        expect(exerciseChoices.some(item => item.id === task.id)).toBe(true)
        const record = newRecording(undefined,task.id,undefined,task.entryKmh)
        const start = startRecording(record)
        expect(start.outcome).toBe('driving')
        if (task.entryKmh) expect(start.speed*3.6).toBeCloseTo(task.entryKmh)
        const key = taskKey(lesson,i)
        expect(keys.has(key)).toBe(false)
        keys.add(key)
      }
    }
    const progress = new Set([skipKey(lessons[0]),taskKey(riskLessons[0],0)])
    expect(lessonPath(progress,riskLessons).map(item => item.status)).toEqual(['open','locked','locked','locked'])
    expect(resumeIndex(riskLessons[0],progress)).toBe(1)
    expect(taskKey(lessons[0],0)).toBe('1/course-inspection')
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
  it('continues a repeat at the first gap, then permits a complete lesson to be repeated in order', () => {
    const lesson = lessons[5]
    const passed = new Set([taskKey(lesson, 0), taskKey(lesson, 2)])
    expect(nextTaskIndex(lesson, 2, passed)).toBe(1)
    passed.add(taskKey(lesson, 1))
    expect(nextTaskIndex(lesson, 0, passed)).toBe(1)
    expect(nextTaskIndex(lesson, 2, passed)).toBeUndefined()
  })
  it('unlocks only the next lesson after a pass or an explicit skip and counts actual task passes', () => {
    const progress = new Set<string>()
    const states = () => lessonPath(progress).map(entry => entry.status)
    expect(states()).toEqual(['open', ...Array(lessons.length-1).fill('locked')])
    progress.add(skipKey(lessons[0]))
    expect(states().slice(0,3)).toEqual(['skipped','open','locked'])
    expect(resumeIndex(lessons[0],progress)).toBe(0)
    progress.add(taskKey(lessons[0],0))
    expect(states().slice(0,3)).toEqual(['complete','open','locked'])
    progress.add('riskiklippi/2')
    progress.add('3/obsolete')
    expect(states().slice(1,4)).toEqual(['open','locked','locked'])
  })
  it('retains access to older partial lessons and opens the following lesson only when cleared', () => {
    const partial = lessons[4], progress = new Set([taskKey(partial,0)])
    const status = () => lessonPath(progress).slice(3,7).map(entry => entry.status)
    expect(status()).toEqual(['locked','open','locked','locked'])
    progress.add(skipKey(partial))
    expect(status()).toEqual(['locked','skipped','open','locked'])
    expect(resumeIndex(partial,progress)).toBe(1)
    progress.add(taskKey(partial,1))
    expect(status()).toEqual(['locked','complete','open','locked'])
  })
  it('requires a finished drive free of recorded faults', () => {
    const frame = startSession(lessons[0].tasks[0].id, 85)
    for (const outcome of ['driving', 'collision', 'off-route', 'timeout'] as const) {
      expect(passedDrive({ ...frame, outcome })).toBe(false)
    }
    expect(passedDrive({ ...frame, outcome: 'finished', eventTick: 1 })).toBe(false)
    expect(passedDrive({ ...frame, outcome: 'finished' })).toBe(true)
  })
})
