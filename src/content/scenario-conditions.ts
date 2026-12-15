import crossings from './crossings.json'
import { crossingConditions } from './crossing-road'
import { crossingWeather } from './crossing-weather'
import { junctionLabels } from './junction-practice-text'
import type { LessonLanguage } from './lesson-translations'
import { riskCourseText } from './risk-course-text'
import { riskReview } from './risk-feedback'
import { junctionFile, roadScenarios } from './road-scenarios'
import { pickerText } from './scenario-picker-text'

export function rainyRoad(language: LessonLanguage) {
  return language === 'fi' ? 'Kesä · vesisade · märkä tie' : junctionLabels[language].rain
}

// Only the moving approach to the same adult pedestrian. The cold start,
// running child and stopped van change the exercise itself.
const walking = Object.values(crossings.scenarios).filter(variant =>
  !variant.stoppedVan && !('childRun' in variant) && !('coldCabin' in variant))

const giveWay = ['yield', 'rainYield', 'winterYield'] as const
const snowbank = { fi: 'lumivalli', sv: 'snövall', en: 'snowbank' }

export function scenarioConditions(id: string, language: LessonLanguage) {
  if (giveWay.some(key => junctionFile.scenarios[key].id === id)) {
    return giveWay.map(key => ({
      id: junctionFile.scenarios[key].id,
      label: key === 'yield' ? pickerText[language].summerDry : key === 'rainYield' ? rainyRoad(language)
        : riskCourseText[language].conditions.snow + ' · ' + snowbank[language],
    }))
  }
  if (walking.some(variant => variant.id === id)) {
    return walking.map(variant => ({
      id: variant.id,
      label: crossingWeather[language][crossingConditions(variant)],
    }))
  }
  const course = roadScenarios.courseById.get(id)
  // The ABS/ESC comparison has a separate task on its own fixed snow course.
  if (!course?.surface || course.key === 'assistComparison') return []
  return Array.from(roadScenarios.courseById).flatMap(([variantId, variant]) => {
    if (variant.task !== course.task || !variant.surface || variant.key === 'assistComparison') return []
    const label = variant.rutted ? riskReview[language].rutConditions
      : variant.key === 'brakingWet' ? rainyRoad(language)
      : riskCourseText[language].conditions[variant.surface]
    return [{ id: variantId, label }]
  })
}
