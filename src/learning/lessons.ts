import residential from '../content/residential-lessons.json'
import drills from '../content/handling-drills.json'
import type { DriveFrame } from '../sim/vehicle'

export const lessons = [
  ...Object.values(drills).map(({ number, title, goal, summary, id }) => ({
    number, title, goal, summary, tasks: [id], area: 'Harjoitusrata',
  })),
  ...residential.map(item => ({ ...item, area: 'Asuntoalue' })),
]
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
