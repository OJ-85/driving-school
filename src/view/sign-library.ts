import { findSigns, signGroups, signName, signUrl, type SignId } from '../content/traffic-signs'
import { libraryText, signStudyCard } from '../content/sign-library-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { signReference } from '../learning/sign-practice'
import { createSignPractice, signSource } from './sign-practice'

export function createSignLibrary(preferredLanguage: () => LessonLanguage) {
  const dialog = document.querySelector<HTMLDialogElement>('#sign-library')!
  const group = dialog.querySelector('select')!
  const search = dialog.querySelector<HTMLInputElement>('#sign-query')!
  const list = dialog.querySelector('ul')!
  const open = document.getElementById('open-signs')!
  const groups = Object.keys(signGroups) as (keyof typeof signGroups)[]
  for (const id of groups) group.add(new Option(signGroups[id], id))
  let matches: SignId[] = []
  const practice = createSignPractice(dialog, () => matches, preferredLanguage)

  function render() {
    const language = preferredLanguage()
    matches = findSigns(group.value, search.value)
    list.replaceChildren(...matches.map(id => {
      const row = document.createElement('li')
      const details = document.createElement('details')
      const summary = document.createElement('summary')
      const image = new Image(76,76)
      image.onerror = () => { image.hidden = true }
      image.src = signUrl(id)
      image.alt = ''
      const code = document.createElement('span')
      code.textContent = id.split('_')[0]
      summary.append(image,code,document.createTextNode(signName(id, language)))
      details.append(summary)
      details.addEventListener('toggle', () => {
        if (!details.open || details.childElementCount > 1) return

        const card = signStudyCard(id, language)
        const description = document.createElement('div')
        description.className = 'sign-description'
        description.textContent = card.alt
        const explanation = document.createElement('p')
        explanation.lang = language
        explanation.textContent = card.explanation
        const source = document.createElement('a')
        source.textContent = signReference(id, language)
        signSource(source, language)
        source.target = '_blank'
        source.rel = 'noopener'
        details.append(description, explanation, source)
      })
      row.append(details)
      return row
    }))
    practice.updateMastery()
  }
  function setLanguage() {
    const language = preferredLanguage(), copy = libraryText[language]
    open.lang = dialog.lang = language
    open.textContent = copy.title
    for (const item of Array.from(dialog.querySelectorAll<HTMLElement>('[data-sign-text]'))) {
      const label = copy[item.dataset.signText as keyof typeof copy]
      if (typeof label === 'string') item.textContent = label
    }
    for (const option of Array.from(group.options).slice(1)) option.textContent = copy.groups[option.value as keyof typeof signGroups]
    signSource(dialog.querySelector('#sign-law')!, language)
  }
  group.addEventListener('change', render)
  search.addEventListener('input', render)
  open.addEventListener('click', () => {
    render()
    dialog.showModal()
    void practice.readMastery()
  })
  return setLanguage
}
