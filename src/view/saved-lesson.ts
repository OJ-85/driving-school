import { guidedTaskText } from '../content/guided-task-translations'
import { planLessons } from '../content/instructor-plans'
import type { LessonLanguage } from '../content/lesson-translations'
import type { DriveReport } from '../learning/history'
import { exerciseChoices } from './exercises'
import { drills } from '../content/course-scenarios'
import ruralTour from '../content/rural-tour.json'
import { isTechnicalInspection } from '../content/technical-checks'

export function savedTranslatedTask(report: DriveReport, lessonNumber = report.lesson) {
  const lesson = planLessons.find(item => item.number === lessonNumber)
  const braking = Object.values(drills).some(drill => drill.task === 'braking' && drill.id === report.scenarioId)
  if (braking || report.scenarioId === drills.cornerRuts.id || report.scenarioId === ruralTour.scenarios.standard.id || isTechnicalInspection(report.scenarioId) || lesson?.tasks.some(task => task.id === report.scenarioId)) {
    return exerciseChoices.find(item => item.id === report.scenarioId)
  }
}

export function savedDriveTitle(report: DriveReport, language: LessonLanguage, entryKmh = report.braking?.entryKmh, lessonNumber = report.lesson) {
  const task = savedTranslatedTask(report, lessonNumber)
  if (!task || language === 'fi') return report.title
  const speed = entryKmh ? ' · ' + entryKmh + ' km/h' : report.title.match(/ · \d+ km\/h$/)?.[0] ?? ''
  return guidedTaskText(task, language).title + speed
}
