import { brakeDistanceLabels } from '../content/cockpit-language'
import type { LessonLanguage } from '../content/lesson-translations'
import { riskCueText } from '../content/risk-cue-text'
import type { PracticeState } from '../sim/practice'
import { HZ, type Input } from '../sim/vehicle'

// Allow a little travel at the end of a physical trigger. This only affects feedback.
function pressure(brake: Input['brake']) {
  return !brake ? 'released' : Number(brake) >= 0.95 ? 'full' : 'partial'
}

export function brakingGuidance(run: NonNullable<PracticeState['braking']>, brake: Input['brake'], language: LessonLanguage, key: string) {
  const copy = riskCueText[language]
  const started = run.startTick !== null
  const distance = started ? run.afterBrake : run.beforeBrake
  const label = started ? copy.braking : brakeDistanceLabels[language].before
  const hint = copy.surfaces[run.surface] + ' · ' + label + ' ' + distance.toLocaleString(language, {
    minimumFractionDigits: 1, maximumFractionDigits: 1,
  }) + ' m.'
  const pedal = pressure(brake)
  const instruction = pedal === 'full' ? copy.holdBrake : pedal === 'partial' ? copy.harder : copy.reapply
  const action = started ? instruction + ' (' + key + ').' : copy.applyBrake(key)
  return { action, hint }
}

// A press already gets a marker from handlingReplay. Pair it with the release,
// and show sustained changes in analogue pressure at the first tick of each change.
export function brakeMoments(inputs: readonly Input[], startTick: number, language: LessonLanguage, add: (tick: number, label: string) => void) {
  const copy = riskCueText[language]
  let partial = false
  for (let i = startTick - 1; i < inputs.length;) {
    const pedal = pressure(inputs[i].brake)
    let end = i + 1
    while (end < inputs.length && pressure(inputs[end].brake) === pedal) end++
    if (pedal === 'released') {
      add(i + 1, copy.released)
      partial = false
    } else if (end - i >= HZ / 10 && partial !== (pedal === 'partial')) {
      add(i + 1, copy[pedal])
      partial = pedal === 'partial'
    }
    i = end
  }
}
