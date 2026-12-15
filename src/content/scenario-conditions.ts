import crossings from './crossings.json'
import { crossingConditions } from './crossing-road'
import { crossingWeather } from './crossing-weather'
import type { LessonLanguage } from './lesson-translations'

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
  return []
}
