import { freeDriveId, freeText } from '../content/free-driving'
import { translatedTask } from '../content/guided-task-translations'
import type { LessonLanguage } from '../content/lesson-translations'
import type { DriveReport } from './history'

export function savedDriveTitle(report: DriveReport, language: LessonLanguage, entryKmh = report.braking?.entryKmh ?? report.brakingEntryKmh) {
  if (report.scenarioId === freeDriveId) return freeText[language].title
  if (language === 'fi') return report.title
  const translated = translatedTask(report.scenarioId, language)
  if (!translated) return report.title
  const speed = entryKmh ? ' · ' + entryKmh + ' km/h' : report.title.match(/ · \d+ km\/h$/)?.[0] ?? ''
  return translated.title + speed
}
