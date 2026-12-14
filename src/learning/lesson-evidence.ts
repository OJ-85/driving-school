import { attemptEvents, newestFirst, type DriveReport } from './history'
import type { Lesson } from './lessons'
import type { RatedEvent } from './assessment'

export function lessonEvidence(lesson: Lesson, rows: readonly DriveReport[]) {
  const relevant = rows.filter(row => row.lesson !== undefined ? row.lesson === lesson.number
    : lesson.tasks.some(task => task.id === row.scenarioId &&
      (task.entryKmh === undefined || task.entryKmh === row.braking?.entryKmh)))
  const recent = relevant.sort(newestFirst).slice(0, 5)
  return { recent, recurring: recurringObservations(recent) }
}

export function recurringObservations(recent: readonly DriveReport[]) {
  const observations = new Map<string, { event: RatedEvent, reportId: string, count: number }>()
  for (const report of recent) {
    const seen = new Set<string>()
    for (const event of attemptEvents(report)) {
      const key = JSON.stringify([event.area, event.section, event.title])
      if (seen.has(key)) continue
      seen.add(key)
      const observation = observations.get(key)
      if (observation) observation.count++
      else observations.set(key, { event, reportId: report.id, count: 1 })
    }
  }
  return [...observations.values()].filter(item => item.count > 1).sort((a, b) => b.count - a.count)
}
