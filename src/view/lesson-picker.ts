import { lessonOverview, type LessonLanguage } from '../content/lesson-translations'
import { preferenceKeys } from '../controls/storage-keys'
import { lessonPath, type Lesson } from '../learning/lessons'

const labels = {
  fi: {
    language: 'Tuntivalikon ja tietoiskujen kieli', series: 'Opetusjakso', basic: 'Ajo-opetus', risk: 'Riskientunnistus',
    choose: 'Valitse oppitunti', lesson: 'Tunti', complete: 'Suoritettu', skipped: 'Ohitettu', locked: 'Lukittu',
    doneCount: 'Suoritettuja tunteja', skipCount: 'Ohitettuja', unlock: 'Seuraava tunti avautuu, kun suoritat tai ohitat edellisen.',
    skip: 'Ohita tämä tunti', skipLesson: 'Ohita tunti', skipHelp: 'Voit palata ohitettuun tuntiin myöhemmin. Jo suorittamasi tehtävät säilyvät.',
  },
  sv: {
    language: 'Språk för lektionsmenyn och faktarutorna', series: 'Utbildningsdel', basic: 'Körundervisning', risk: 'Riskutbildning',
    choose: 'Välj lektion', lesson: 'Lektion', complete: 'Genomförd', skipped: 'Överhoppad', locked: 'Låst',
    doneCount: 'Genomförda lektioner', skipCount: 'Överhoppade', unlock: 'Nästa lektion öppnas när du genomför eller hoppar över den föregående.',
    skip: 'Hoppa över den här lektionen', skipLesson: 'Hoppa över lektion', skipHelp: 'Du kan återvända till lektionen senare. De uppgifter du redan har klarat sparas.',
  },
  en: {
    language: 'Lesson menu and briefing language', series: 'Course', basic: 'Driving lessons', risk: 'Risk recognition',
    choose: 'Choose a lesson', lesson: 'Lesson', complete: 'Completed', skipped: 'Skipped', locked: 'Locked',
    doneCount: 'Completed lessons', skipCount: 'Skipped', unlock: 'Complete or skip the previous lesson to unlock the next one.',
    skip: 'Skip this lesson', skipLesson: 'Skip lesson', skipHelp: 'You can return to this lesson later. Tasks you have already completed keep their progress.',
  },
}

export function createLessonPicker(onLanguageChange: () => void) {
  const panel = document.getElementById('lesson-picker')!
  const selector = panel.querySelector<HTMLSelectElement>('#lesson')!
  const options = document.getElementById('lesson-options')!
  const languagePicker = options.querySelector<HTMLSelectElement>('#lesson-language')!
  try {
    const saved = localStorage.getItem(preferenceKeys.briefingLanguage)
    if (saved === 'en' || saved === 'sv') languagePicker.value = saved
  } catch { /* The picker also works without persistent storage. */ }

  function language(): LessonLanguage {
    const value = languagePicker.value
    return value === 'en' || value === 'sv' ? value : 'fi'
  }
  languagePicker.addEventListener('change', () => {
    try { localStorage.setItem(preferenceKeys.briefingLanguage, language()) } catch { /* Use the selection for this session. */ }
    onLanguageChange()
  })

  function update(series: Lesson[], passed: ReadonlySet<string>, current?: Lesson) {
    const locale = language()
    const copy = labels[locale]
    panel.lang = locale
    options.querySelector('label[for="lesson-language"]')!.textContent = copy.language
    options.querySelector('label[for="lesson-series"]')!.textContent = copy.series
    options.querySelector('option[value="basic"]')!.textContent = copy.basic
    options.querySelector('option[value="risk"]')!.textContent = copy.risk
    panel.querySelector('label[for="lesson"]')!.textContent = copy.choose
    const path = lessonPath(passed, series)
    selector.replaceChildren(...path.map(({lesson, status}) => {
      const suffix = status === 'open' ? '' : ' · ' + copy[status]
      const title = lessonOverview(lesson, locale).title
      const option = new Option(copy.lesson + ' ' + lesson.number + ' · ' + title + suffix, String(lesson.number))
      option.disabled = status === 'locked'
      return option
    }))
    const done = path.filter(entry => entry.status === 'complete').length
    const skipped = path.filter(entry => entry.status === 'skipped').length
    document.getElementById('lesson-access')!.textContent = copy.doneCount + ' ' + done + '/' + path.length + ' · ' + copy.skipCount + ' ' + skipped + '.' +
      (path.some(entry => entry.status === 'locked') ? ' ' + copy.unlock : '')
    if (current) selector.value = String(current.number)
  }
  function updateSkip(number: number) {
    const locale = language()
    const copy = labels[locale]
    const skip = document.getElementById('lesson-skip')!
    skip.lang = locale
    skip.querySelector('summary')!.textContent = copy.skip
    skip.querySelector('p')!.textContent = copy.skipHelp
    skip.querySelector('button')!.textContent = copy.skipLesson + ' ' + number
  }
  return { selector, language, update, updateSkip }
}
