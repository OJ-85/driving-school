import { areas } from './areas'
import { attemptEvents, newestFirst, progressByArea, type DriveReport } from './history'
import type { ExamSummary, InstructorSnapshot, LessonProgress, ReportTitles } from './instructor-snapshot'
import { lessonPath, lessons } from './lessons'
import { savedDriveTitle } from './saved-drive-title'
import { observationSummary, recentObservations } from './lesson-evidence'

export function sharedObservations(rows: readonly DriveReport[]) {
  return recentObservations(rows).groups.map(observationSummary)
}

export interface PathProgress { lessons?: LessonProgress, exam?: ExamSummary }

/** Lessons finished on the main learning path, from the passed-task keys. */
export function lessonProgress(passed: ReadonlySet<string>): LessonProgress {
  return { done: lessonPath(passed, lessons).filter(entry => entry.status === 'complete').length, total: lessons.length }
}

/** A pending latest exam must not reveal a verdict or fall back to an earlier one. */
export function examSummary(attempts: readonly { id: string, endedAt: number, kind?: 'short' | 'full', reason: string | null, submitted:boolean }[]): ExamSummary | undefined {
  if (!attempts.length) return
  const latest = attempts.reduce((a, b) => newestFirst(a,b) > 0 ? b : a)
  return { ended: latest.endedAt, kind: latest.kind ?? 'short', passed: latest.submitted ? latest.reason === null : null, attempts: attempts.length }
}

export function summarizeProgress(rows: readonly DriveReport[], created: number, recurring = sharedObservations(rows), path: PathProgress = {}): InstructorSnapshot | undefined {
  if (!rows.length) return
  const { trends } = progressByArea(rows)
  return {
    version: 1, created, drives: rows.length,
    ...(path.lessons && { lessons: path.lessons }), ...(path.exam && { exam: path.exam }),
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
      return {title:row.title.slice(0,200), ended:row.endedAt, outcome:row.outcome, faults:attemptEvents(row).length,
        ...(row.retryFromTick !== undefined && (row.clipId ? {partial:true as const} : {retry:true as const})),
        ...(row.lesson !== undefined && {lesson:row.lesson}), ...(Object.keys(titles).length && {titles})}
    }),
  }
}
