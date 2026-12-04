import { easBriefings, type BriefingLanguage } from '../content/eas-briefings'
import { preferenceKeys } from '../controls/storage-keys'

const copy = {
  fi: { heading: 'EAS-perusteet', language: 'Tietoiskun kieli', source: 'Ensimmäisen ajokortin koulutuksen tavoitteet · Ajokorttilaki 35 §' },
  sv: { heading: 'Utbildning för det första körkortet', language: 'Språk för faktarutan', source: 'Utbildningens mål · Körkortslagen 35 §' },
  en: { heading: 'First driving licence training', language: 'Briefing language', source: 'Training objectives · Driving Licence Act, section 35 (in Finnish)' },
}

function briefingLanguage(value: string | null): BriefingLanguage {
  return value === 'sv' || value === 'en' ? value : 'fi'
}

export function createEasBriefing() {
  const panel = document.getElementById('eas-briefing')!
  const picker = panel.querySelector('select')!
  const source = panel.querySelector('a')!
  const start = document.getElementById('primary')!
  let number: number | undefined
  try { picker.value = briefingLanguage(localStorage.getItem(preferenceKeys.briefingLanguage)) } catch { /* Use the initial Finnish selection. */ }

  function render(lessonNumber?: number) {
    number = lessonNumber
    const briefing = number === undefined ? undefined : easBriefings[number]
    panel.hidden = !briefing
    if (!briefing) {
      start.removeAttribute('aria-describedby')
      return
    }

    const language = briefingLanguage(picker.value)
    const labels = copy[language]
    panel.lang = language
    panel.querySelector('label')!.textContent = labels.language
    document.getElementById('eas-heading')!.textContent = labels.heading
    document.getElementById('eas-topic')!.textContent = briefing[language].title
    document.getElementById('eas-body')!.textContent = briefing[language].body
    source.textContent = labels.source
    source.hreflang = language === 'sv' ? 'sv' : 'fi'
    source.href = language === 'sv' ? 'https://www.finlex.fi/sv/lagstiftning/2011/386' : 'https://www.finlex.fi/fi/lainsaadanto/2011/386'
    start.setAttribute('aria-describedby', 'eas-title eas-body')
  }

  picker.addEventListener('change', () => {
    try { localStorage.setItem(preferenceKeys.briefingLanguage, picker.value) } catch { /* Keep this selection for the session. */ }
    render(number)
  })
  return render
}
