import { areas } from './areas'
import { newestFirst, progressByArea, type DriveReport } from './history'
import type { InstructorSnapshot } from './instructor-snapshot'
import { recurringObservations } from './lesson-evidence'

export function sharedObservations(rows: readonly DriveReport[]) {
  return recurringObservations([...rows].sort(newestFirst).slice(0, 5)).slice(0, 5)
}

export function summarizeProgress(rows: readonly DriveReport[], created: number, recurring = sharedObservations(rows)): InstructorSnapshot | undefined {
  if (!rows.length) return
  const { trends } = progressByArea(rows)
  return {
    version: 1, created, drives: rows.length,
    grades: trends.map(trend => trend.samples.map(sample => sample.grade)),
    observations: recurring.map(({ event, count }) => ({
      area: areas.indexOf(event.area), title: event.title.slice(0, 200), count,
    })),
  }
}
