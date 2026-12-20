import { stoppingDistances } from '../content/braking-surfaces'
import { brakeDistanceLabels } from '../content/cockpit-language'
import type { LessonLanguage } from '../content/lesson-translations'
import { riskCueText } from '../content/risk-cue-text'
import { riskReview } from '../content/risk-feedback'
import type { PracticeState } from '../sim/practice'
import type { Recording } from '../sim/replay'

let displayedDrive: Recording | undefined
const figure = document.getElementById('stopping-comparison')!
const picker = document.getElementById('comparison-speed') as HTMLSelectElement
const delay = document.getElementById('comparison-reaction') as HTMLSelectElement
const measured = document.getElementById('measured-stop')!
const rows = document.getElementById('stopping-distances')!

export function showStoppingComparison(run: PracticeState['braking'], language: LessonLanguage = 'fi', record?: Recording) {
  figure.hidden = !run
  const sameDrive = record && record === displayedDrive
  displayedDrive = run ? record : undefined
  if (!run) return
  const previousSpeed = sameDrive ? picker.value : undefined
  const previousDelay = sameDrive ? delay.value : '1'
  const format = new Intl.NumberFormat(language, {maximumFractionDigits:1})
  const decimal = new Intl.NumberFormat(language, {minimumFractionDigits:1, maximumFractionDigits:1})
  const copy = riskReview[language]
  const labels = brakeDistanceLabels[language]
  const surfaces = riskCueText[language].surfaces
  const measuredKmh = run.startSpeed * 3.6
  figure.lang = language
  figure.querySelector('figcaption')!.textContent = copy.compareTitle
  picker.labels![0].textContent = copy.compareSpeed
  delay.labels![0].textContent = copy.compareReaction
  figure.querySelector('p')!.textContent = copy.compareNote
  const speed = new Option(copy.measuredSpeed + ' · ' + format.format(measuredKmh) + ' km/h', String(measuredKmh))
  picker.replaceChildren(speed, ...[20, 30, 50, 80, 100, 120].filter(n => n !== measuredKmh)
    .map(n => new Option(n + ' km/h', String(n))))
  delay.replaceChildren(...[0.5, 1, 1.5, 2].map(n => new Option(format.format(n) + ' s', String(n))))
  if (previousSpeed && Array.from(picker.options).some(option => option.value === previousSpeed)) picker.value = previousSpeed
  delay.value = previousDelay

  const {beforeBrake, afterBrake, surface} = run
  const metres = (distance:number) => decimal.format(distance) + ' m'
  function draw() {
    const values = stoppingDistances(Number(picker.value), Number(delay.value))
    const longest = Math.max(beforeBrake + afterBrake, ...values.map(row => row.total))
    function fill(row: HTMLElement, title: string, first: number, second: number, firstLabel: string, secondLabel: string) {
      const name = document.createElement('strong')
      name.textContent = title + ' · ' + metres(first + second)
      const bar = document.createElement('div')
      bar.className = 'stopping-bar'
      bar.setAttribute('aria-hidden', 'true')
      for (const distance of [first, second]) {
        const segment = document.createElement('span')
        segment.style.width = (100 * distance / longest) + '%'
        bar.append(segment)
      }
      const detail = document.createElement('small')
      detail.textContent = firstLabel + ' ' + metres(first) + ' · ' + secondLabel + ' ' + metres(second)
      row.replaceChildren(name, bar, detail)
      return row
    }
    fill(measured, copy.measuredStop + ' · ' + surfaces[surface],
      beforeBrake, afterBrake, labels.before, labels.after)
    const onset = document.createElement('small')
    onset.textContent = copy.measuredSpeed + ' · ' + decimal.format(measuredKmh) + ' km/h'
    measured.append(onset)
    rows.replaceChildren(...values.map(value => fill(document.createElement('li'), surfaces[value.surface],
      value.reaction, value.braking, copy.reaction, copy.braking)))
  }
  picker.onchange = delay.onchange = draw
  draw()
}
