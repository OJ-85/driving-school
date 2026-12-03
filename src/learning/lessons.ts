import residential from '../content/residential-lessons.json'
import { course, drills } from '../content/course-scenarios'
import type { DriveFrame } from '../sim/vehicle'

export const lessons = [
  ...Object.values(drills).flatMap(variant => 'lesson' in variant ? [{ ...variant.lesson,
    title: variant.title, summary: variant.summary, tasks: [variant.id], area: course.street }] : []),
  ...residential.map(item => ({ ...item, area: 'Asuntoalue' })),
].sort((a, b) => a.number - b.number)
export type Lesson = typeof lessons[number]

export function taskKey(lesson: Lesson, index: number) {
  return lesson.number + '/' + lesson.tasks[index]
}

export function resumeIndex(lesson: Lesson, passed: ReadonlySet<string>) {
  return lesson.tasks.findIndex((_, i) => !passed.has(taskKey(lesson, i)))
}

export const skipKey = (lesson: Lesson) => 'ohitettu/' + lesson.number

export function lessonPath(progress: ReadonlySet<string>) {
  let previousCleared = true
  return lessons.map(lesson => {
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
