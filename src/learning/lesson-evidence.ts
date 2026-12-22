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

type Occurrence = { report: DriveReport, event: RatedEvent }

// Keep the first occurrence in each drive. Several different findings may
// have the same timestamp, so retain the original event for replay selection.
function recurringGroups(recent: readonly DriveReport[]) {
  const observations = new Map<string, Occurrence[]>()
  for (const report of recent) {
    const seen = new Set<string>()
    for (const event of attemptEvents(report)) {
      const key = JSON.stringify([event.area, event.section, event.title])
      if (seen.has(key)) continue
      seen.add(key)
      const observation = observations.get(key)
      if (observation) observation.push({ report, event })
      else observations.set(key, [{ report, event }])
    }
  }
  return [...observations.values()].filter(group => group.length > 1).sort((a, b) => b.length - a.length)
}

export function recentObservations(rows:readonly DriveReport[]) {
  const recent=[...rows].sort(newestFirst).slice(0,5)
  return {total:recent.length,groups:recurringGroups(recent).slice(0,5)}
}

export function observationSummary(group:readonly Occurrence[]) {
  const {event,report}=group[0]
  return {event,reportId:report.id,count:group.length}
}

export function recurringObservations(recent: readonly DriveReport[]) {
  return recurringGroups(recent).map(observationSummary)
}
