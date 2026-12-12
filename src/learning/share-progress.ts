import { areas } from './areas'
import { newestFirst, progressByArea, type DriveReport } from './history'
import type { InstructorSnapshot, ReportTitles } from './instructor-snapshot'
import { savedDriveTitle } from './saved-drive-title'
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
    observations: recurring.map(({event,count}) => {
      const titles: ReportTitles = {}
      for (const language of ['sv','en'] as const) {
        const title = event.titles?.[language]
        if (typeof title === 'string' && title.trim()) titles[language] = title.slice(0,200)
      }
      return {area:areas.indexOf(event.area), title:event.title.slice(0,200), count,
        ...(Object.keys(titles).length && {titles})}
    }),
    recent: [...rows].sort(newestFirst).slice(0, 5).map(row => {
      const titles: ReportTitles = {}
      for (const language of ['sv','en'] as const) {
        const title = savedDriveTitle(row, language)
        if (title !== row.title) titles[language] = title.slice(0,200)
      }
      return {title:row.title.slice(0,200), ended:row.endedAt, outcome:row.outcome, faults:row.assessment.events.length,
        ...(row.lesson !== undefined && {lesson:row.lesson}), ...(Object.keys(titles).length && {titles})}
    }),
  }
}
