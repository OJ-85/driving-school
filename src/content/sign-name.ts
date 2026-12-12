import names from './traffic-signs.json'
import translations from './traffic-sign-translations.json'
import type { LessonLanguage } from './lesson-translations'

// Keep sign text available to headless drives without loading the browser artwork.
export function signName(id:keyof typeof names,language:LessonLanguage) {
  return language==='fi' ? names[id] : translations[id][language]
}
