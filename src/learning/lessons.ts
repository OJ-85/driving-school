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

export function passedDrive(frame: DriveFrame) {
  return frame.outcome === 'finished' && frame.eventTick === null
}
