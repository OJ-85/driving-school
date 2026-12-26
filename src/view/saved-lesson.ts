import { planLessons } from '../content/instructor-plans'
import type { DriveReport } from '../learning/history'
import { exerciseChoices, hasTranslatedStreetPractice, steeredLessons } from './exercises'
import { isHandlingPractice } from '../content/handling-text'
import { isRiskCourse } from '../content/risk-course-text'
import { roadScenarios } from '../content/road-scenarios'
import { isTechnicalInspection } from '../content/technical-checks'
import { cyclePractice } from '../content/cycle-crossing-practice'
import { freeDriveId, freeLesson } from '../content/free-driving'
import { kallioId, kallioLesson } from '../content/kallio-approach'
import { kallioYieldId, kallioYieldLesson } from '../content/kallio-crossings'
import { plannedKallioId, plannedLesson } from '../content/kallio-route-drive'
import { stationLesson, stationVersions } from '../content/kamppi-station'
import { cityLesson, isCityDrive } from '../content/city-drives'

export function savedTranslatedTask(report: DriveReport, lessonNumber = report.lesson) {
  if (report.scenarioId === freeDriveId) return freeLesson
  if (report.scenarioId === kallioId) return kallioLesson()
  if (report.scenarioId === kallioYieldId) return kallioYieldLesson()
  if (report.scenarioId === plannedKallioId) return plannedLesson()
  if (stationVersions.has(report.scenarioId)) return stationLesson('fi',report.scenarioId)
  if (isCityDrive(report.scenarioId)) return cityLesson('fi',report.scenarioId)
  const practice=cyclePractice(report.scenarioId)
  if (practice) return practice.lesson
  const lesson = planLessons.find(item => item.number === lessonNumber)
  const course = roadScenarios.courseById.get(report.scenarioId)
  const translatedCourse = course && (isHandlingPractice(course.key) || isRiskCourse(course.task) || course.task === 'manual' || course.task === 'shifting')
  const world = roadScenarios.steeredById.get(report.scenarioId)?.world
  if (translatedCourse || roadScenarios.junctionById.has(report.scenarioId) || roadScenarios.crossingById.has(report.scenarioId)
    || hasTranslatedStreetPractice(world) || roadScenarios.schoolById.has(report.scenarioId) || roadScenarios.nightById.has(report.scenarioId)
    || isTechnicalInspection(report.scenarioId)
    || lesson?.tasks.some(task => task.id === report.scenarioId)) {
    return steeredLessons.get(report.scenarioId) ?? exerciseChoices.find(item => item.id === report.scenarioId)
  }
}
