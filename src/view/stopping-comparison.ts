import { stoppingDistances } from '../content/braking-surfaces'
import type { LessonLanguage } from '../content/lesson-translations'
import { riskCueText } from '../content/risk-cue-text'
import { riskReview } from '../content/risk-feedback'
import type { Recording } from '../sim/replay'

let language: LessonLanguage = 'fi'
let displayedDrive: Recording | undefined
const figure = document.getElementById('stopping-comparison')!
const picker = document.getElementById('comparison-speed') as HTMLSelectElement
const rows = document.getElementById('stopping-distances')!

function draw() {
  const format = new Intl.NumberFormat(language, {maximumFractionDigits:1})
  const copy = riskReview[language]
  const values = stoppingDistances(Number(picker.value))
  const longest = Math.max(...values.map(row => row.total))
  rows.replaceChildren(...values.map(({ surface, reaction, braking, total }) => {
    const row = document.createElement('li')
    const name = document.createElement('strong')
    name.textContent = riskCueText[language].surfaces[surface] + ' · ' + format.format(total) + ' m'
    const bar = document.createElement('div')
    bar.className = 'stopping-bar'
    bar.setAttribute('aria-hidden', 'true')
    for (const distance of [reaction, braking]) {
      const segment = document.createElement('span')
      segment.style.width = (100 * distance / longest) + '%'
      bar.append(segment)
    }
    const detail = document.createElement('small')
    detail.textContent = copy.reaction + ' ' + format.format(reaction) + ' m + ' + copy.braking + ' ' + format.format(braking) + ' m'
    row.append(name, bar, detail)
    return row
  }))
}
picker.addEventListener('change', draw)

export function showStoppingComparison(measuredKmh?: number, locale: LessonLanguage = 'fi', record?: Recording) {
  figure.hidden = measuredKmh === undefined
  const previous = record && record === displayedDrive ? picker.value : undefined
  displayedDrive = measuredKmh === undefined ? undefined : record
  if (measuredKmh === undefined) return
  language = locale
  const copy = riskReview[language]
  figure.lang = language
  figure.querySelector('figcaption')!.textContent = copy.compareTitle
  picker.labels![0].textContent = copy.compareSpeed
  figure.querySelector('p')!.textContent = copy.compareNote
  const measured = new Option(copy.measuredSpeed + ' · ' + measuredKmh.toLocaleString(language,{maximumFractionDigits:1}) + ' km/h', String(measuredKmh))
  picker.replaceChildren(measured, ...[20, 30, 50, 80, 100, 120].filter(n => n !== measuredKmh)
    .map(n => new Option(n + ' km/h', String(n))))
  if (previous && Array.from(picker.options).some(option => option.value === previous)) picker.value = previous
  draw()
}
