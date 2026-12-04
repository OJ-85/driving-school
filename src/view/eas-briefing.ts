import { easBriefings } from '../content/eas-briefings'
import type { LessonLanguage } from '../content/lesson-translations'

const copy = {
  fi: { heading: 'EAS-perusteet', source: 'Ensimmäisen ajokortin koulutuksen tavoitteet · Ajokorttilaki 35 §' },
  sv: { heading: 'Utbildning för det första körkortet', source: 'Utbildningens mål · Körkortslagen 35 §' },
  en: { heading: 'First driving licence training', source: 'Training objectives · Driving Licence Act, section 35 (in Finnish)' },
}

export function createEasBriefing() {
  const panel = document.getElementById('eas-briefing')!
  const source = panel.querySelector('a')!
  const start = document.getElementById('primary')!

  return function render(number: number | undefined, language: LessonLanguage) {
    const briefing = number === undefined ? undefined : easBriefings[number]
    panel.hidden = !briefing
    if (!briefing) {
      start.removeAttribute('aria-describedby')
      return
    }

    const labels = copy[language]
    panel.lang = language
    document.getElementById('eas-heading')!.textContent = labels.heading
    document.getElementById('eas-topic')!.textContent = briefing[language].title
    document.getElementById('eas-body')!.textContent = briefing[language].body
    source.textContent = labels.source
    source.hreflang = language === 'sv' ? 'sv' : 'fi'
    source.href = language === 'sv' ? 'https://www.finlex.fi/sv/lagstiftning/2011/386' : 'https://www.finlex.fi/fi/lainsaadanto/2011/386'
    start.setAttribute('aria-describedby', 'eas-title eas-body')
  }
}
