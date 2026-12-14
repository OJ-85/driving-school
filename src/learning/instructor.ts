import { severityGrades, type RatedEvent } from './assessment'
import { HZ } from '../sim/vehicle'
import voice from '../content/instructor-voice.json'

export type InstructorCue = keyof typeof voice
const corrections = new Map<string, InstructorCue>()
const openings = new Map<number, InstructorCue>()
for (const cue of Object.keys(voice) as InstructorCue[]) {
  if (cue.startsWith('lesson-')) openings.set(Number(cue.slice(7)), cue)
  else corrections.set(voice[cue], cue)
}

export function lessonOpening(number: number | undefined) {
  return number === undefined ? undefined : openings.get(number)
}

export function correctionCue(tip: string) {
  for (const sentence of tip.split(/(?<=[.!?])\s+/)) {
    const cue = corrections.get(sentence)
    if (cue) return cue
  }
}

export type InstructorLevel = 'all' | 'serious' | 'off'
export function readInstructorLevel(value: string | null): InstructorLevel {
  return value === 'serious' || value === 'off' ? value : 'all'
}

export function currentRemark(events: readonly RatedEvent[], tick: number, level: InstructorLevel, retryFromTick = -1) {
  if (level === 'off') return
  let selected: RatedEvent | undefined
  for (const event of events) {
    // Keep the original list intact so the selected event still maps to the
    // same translated row. A restored warning cannot outrank a fresh one.
    if (retryFromTick > 0 && event.tick <= retryFromTick) continue
    const age = tick - event.tick
    if (age < 0 || age >= 6 * HZ) continue
    const grade = severityGrades[event.severity]
    if (level === 'serious' && grade > 2) continue
    if (!selected || grade < severityGrades[selected.severity] ||
        grade === severityGrades[selected.severity] && event.tick > selected.tick) selected = event
  }
  return selected
}
