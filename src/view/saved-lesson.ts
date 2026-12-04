import { guidedTaskText } from '../content/guided-task-translations'
import { planLessons } from '../content/instructor-plans'
import type { LessonLanguage } from '../content/lesson-translations'
import type { DriveReport } from '../learning/history'
import { exerciseChoices } from './exercises'

export function savedLessonTask(report: DriveReport, lessonNumber = report.lesson) {
  const lesson = planLessons.find(item => item.number === lessonNumber)
  if (lesson?.tasks.some(task => task.id === report.scenarioId)) return exerciseChoices.find(item => item.id === report.scenarioId)
}

export function savedDriveTitle(report: DriveReport, language: LessonLanguage, entryKmh = report.braking?.entryKmh, lessonNumber = report.lesson) {
  const task = savedLessonTask(report, lessonNumber)
  if (!task || language === 'fi') return report.title
  const speed = entryKmh ? ' · ' + entryKmh + ' km/h' : report.title.match(/ · \d+ km\/h$/)?.[0] ?? ''
  return guidedTaskText(task, language).title + speed
}
