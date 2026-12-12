import { guidedTaskText } from '../content/guided-task-translations'
import { planLessons } from '../content/instructor-plans'
import type { LessonLanguage } from '../content/lesson-translations'
import type { DriveReport } from '../learning/history'
import { exerciseChoices, hasTranslatedStreetPractice } from './exercises'
import { drills } from '../content/course-scenarios'
import { roadScenarios } from '../content/road-scenarios'
import ruralTour from '../content/rural-tour.json'
import { isTechnicalInspection } from '../content/technical-checks'
import { cyclePractice } from '../content/cycle-crossing-practice'
import { freeDriveId, freeLesson, freeText } from '../content/free-driving'

export function savedTranslatedTask(report: DriveReport, lessonNumber = report.lesson) {
  if (report.scenarioId === freeDriveId) return freeLesson
  const practice=cyclePractice(report.scenarioId)
  if (practice) return practice.lesson
  const lesson = planLessons.find(item => item.number === lessonNumber)
  const course = Object.values(drills).find(drill => drill.id === report.scenarioId)
  const translatedCourse = course && (course.task === 'braking' || course.task === 'manual' || course.task === 'shifting' || course.id === drills.cornerRuts.id)
  const world = roadScenarios.steeredById.get(report.scenarioId)?.world
  if (translatedCourse || roadScenarios.crossingById.get(report.scenarioId) === 'screened' || hasTranslatedStreetPractice(world) || roadScenarios.schoolById.has(report.scenarioId) || roadScenarios.nightById.has(report.scenarioId) || report.scenarioId === ruralTour.scenarios.standard.id || isTechnicalInspection(report.scenarioId)
    || lesson?.tasks.some(task => task.id === report.scenarioId)) {
    return exerciseChoices.find(item => item.id === report.scenarioId)
  }
}

export function savedDriveTitle(report: DriveReport, language: LessonLanguage, entryKmh = report.braking?.entryKmh, lessonNumber = report.lesson) {
  if (report.scenarioId === freeDriveId) return freeText[language].title
  const task = savedTranslatedTask(report, lessonNumber)
  if (!task || language === 'fi') return report.title
  const speed = entryKmh ? ' · ' + entryKmh + ' km/h' : report.title.match(/ · \d+ km\/h$/)?.[0] ?? ''
  return guidedTaskText(task, language).title + speed
}
