import residential from '../content/residential-lessons.json'
import rural from '../content/rural-lessons.json'
import city from '../content/city-lessons.json'
import { course, drills } from '../content/course-scenarios'
import type { DriveFrame } from '../sim/vehicle'
import type { EntrySpeed } from '../content/braking-surfaces'

export interface Lesson {
  number: number
  title: string
  area: string
  goal: string
  summary: string
  tasks: { id: string, entryKmh?: EntrySpeed }[]
}

export const lessons: Lesson[] = [
  ...Object.values(drills).flatMap(variant => 'lesson' in variant ? [{ ...variant.lesson,
    title: variant.title, summary: variant.summary, tasks: [{id:variant.id}], area: course.street }] : []),
  ...residential.map(item => ({ ...item, tasks:item.tasks.map(id => ({id})), area: 'Asuntoalue' })),
  ...rural.map(item => ({ ...item, tasks:item.tasks.map(id => ({id})), area:item.area ?? 'Maantie' })),
  ...city.map(item => ({ ...item, tasks:item.tasks.map(id => ({id})), area: 'Keskusta' })),
].sort((a, b) => a.number - b.number)

export function taskKey(lesson: Lesson, index: number) {
  const task = lesson.tasks[index]
  return lesson.number + '/' + task.id + (task.entryKmh === undefined ? '' : '/' + task.entryKmh)
}

export function resumeIndex(lesson: Lesson, passed: ReadonlySet<string>) {
  return lesson.tasks.findIndex((_, i) => !passed.has(taskKey(lesson, i)))
}

// After a clean repeat, return to the first gap, including in progress imported
// from an older lesson. A fully completed lesson can be repeated in order.
export function nextTaskIndex(lesson: Lesson, index: number, passed: ReadonlySet<string>) {
  const pending = resumeIndex(lesson, passed)
  if (pending >= 0) return pending
  return index + 1 < lesson.tasks.length ? index + 1 : undefined
}

export const skipKey = (lesson: Lesson) => 'ohitettu/' + lesson.number

// The short exam covers the practice course and residential lessons. Skipping
// unlocks a lesson but doesn't replace the missing drives in this recommendation.
export const preparationLessons = lessons.filter(lesson => lesson.number <= 8)
export function examPreparation(passed: ReadonlySet<string>) {
  const missing = preparationLessons.filter(lesson => resumeIndex(lesson, passed) >= 0)
  return { done: preparationLessons.length - missing.length, next: missing.at(0) }
}

export const lessonCompletionKeys = new Set(lessons.flatMap(lesson =>
  [skipKey(lesson), ...lesson.tasks.map((_, index) => taskKey(lesson, index))]))

export function lessonPath(progress: ReadonlySet<string>, series: readonly Lesson[] = lessons) {
  let previousCleared = true
  return series.map(lesson => {
    const complete = resumeIndex(lesson, progress) < 0
    const skipped = progress.has(skipKey(lesson))
    // Earlier releases allowed starting any lesson. Keep partially completed lessons available.
    const started = lesson.tasks.some((_, i) => progress.has(taskKey(lesson, i)))
    const status = complete ? 'complete' : skipped ? 'skipped' : previousCleared || started ? 'open' : 'locked'
    previousCleared = complete || skipped
    return { lesson, status } as const
  })
}

export function passedDrive(frame: DriveFrame) {
  return frame.outcome === 'finished' && frame.eventTick === null
}
