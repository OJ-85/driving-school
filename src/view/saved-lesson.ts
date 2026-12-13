import { planLessons } from '../content/instructor-plans'
import type { DriveReport } from '../learning/history'
import { exerciseChoices, hasTranslatedStreetPractice } from './exercises'
import { drills } from '../content/course-scenarios'
import { roadScenarios } from '../content/road-scenarios'
import ruralTour from '../content/rural-tour.json'
import { isTechnicalInspection } from '../content/technical-checks'
import { cyclePractice } from '../content/cycle-crossing-practice'
import { freeDriveId, freeLesson } from '../content/free-driving'
import { kallioId, kallioLesson } from '../content/kallio-approach'
import { kallioYieldId, kallioYieldLesson } from '../content/kallio-crossings'
import { plannedKallioId, plannedLesson } from '../content/kallio-route-drive'
import { stationLesson, stationVersions } from '../content/kamppi-station'

export function savedTranslatedTask(report: DriveReport, lessonNumber = report.lesson) {
  if (report.scenarioId === freeDriveId) return freeLesson
  if (report.scenarioId === kallioId) return kallioLesson()
  if (report.scenarioId === kallioYieldId) return kallioYieldLesson()
  if (report.scenarioId === plannedKallioId) return plannedLesson()
  if (stationVersions.has(report.scenarioId)) return stationLesson('fi',report.scenarioId)
  const practice=cyclePractice(report.scenarioId)
  if (practice) return practice.lesson
  const lesson = planLessons.find(item => item.number === lessonNumber)
  const course = Object.values(drills).find(drill => drill.id === report.scenarioId)
  const translatedCourse = course && (course.task === 'braking' || course.task === 'manual' || course.task === 'shifting' || course.id === drills.cornerRuts.id)
  const world = roadScenarios.steeredById.get(report.scenarioId)?.world
  if (translatedCourse || roadScenarios.junctionById.has(report.scenarioId) || roadScenarios.crossingById.has(report.scenarioId)
    || hasTranslatedStreetPractice(world) || roadScenarios.schoolById.has(report.scenarioId) || roadScenarios.nightById.has(report.scenarioId)
    || report.scenarioId === ruralTour.scenarios.standard.id || isTechnicalInspection(report.scenarioId)
    || lesson?.tasks.some(task => task.id === report.scenarioId)) {
    return exerciseChoices.find(item => item.id === report.scenarioId)
  }
}
