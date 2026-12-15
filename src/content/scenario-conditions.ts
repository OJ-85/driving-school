import crossings from './crossings.json'
import { crossingConditions } from './crossing-road'
import { crossingWeather } from './crossing-weather'
import { junctionLabels } from './junction-practice-text'
import type { LessonLanguage } from './lesson-translations'
import { riskCourseText } from './risk-course-text'
import { riskReview } from './risk-feedback'
import { roadScenarios } from './road-scenarios'

export function rainyRoad(language: LessonLanguage) {
  return language === 'fi' ? 'Kesä · vesisade · märkä tie' : junctionLabels[language].rain
}

// Only the moving approach to the same adult pedestrian. The cold start,
// running child and stopped van change the exercise itself.
const walking = Object.values(crossings.scenarios).filter(variant =>
  !variant.stoppedVan && !('childRun' in variant) && !('coldCabin' in variant))

export function scenarioConditions(id: string, language: LessonLanguage) {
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
