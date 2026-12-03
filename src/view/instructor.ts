import { preferenceKeys } from '../controls/storage-keys'
import { eventsFor, type RatedEvent } from '../learning/assessment'
import { correctionCue, currentRemark, lessonOpening, readInstructorLevel, type InstructorCue, type InstructorLevel } from '../learning/instructor'
import voice from '../content/instructor-voice.json'
import { HZ } from '../sim/vehicle'
import type { Session } from '../sim/replay'

export function createInstructor() {
  const panel = document.getElementById('instructor-remark')!
  const select = document.getElementById('instructor-level') as HTMLSelectElement
  const key = preferenceKeys.instructor
  let level: InstructorLevel = 'all'
  try { level = readInstructorLevel(localStorage.getItem(key)) } catch { /* Session-only settings. */ }
  select.value = level
  select.addEventListener('change', () => {
    level = readInstructorLevel(select.value)
    try { localStorage.setItem(key, level) }
    catch { document.getElementById('instructor-status')!.textContent = 'Valinta on käytössä tämän sivun sulkemiseen asti.' }
  })

  let source: number | readonly unknown[] | null | undefined
  let events: RatedEvent[] = []
  let shown: RatedEvent | undefined
  let shownOpening: InstructorCue | undefined
  let cue: InstructorCue | undefined
  return function render(practice?: Session, lessonNumber?: number) {
    let opening: InstructorCue | undefined
    let next: RatedEvent | undefined
    if (practice && practice.outcome === 'driving' && level !== 'off') {
      // Street exercises append rule events. The course records its live reverse check as a tick.
      const current = practice.world === 'course' ? practice.uncheckedReverseTick : practice.events
      if (current !== source) {
        source = current
        events = eventsFor(practice)
      }
      next = currentRemark(events, practice.tick, level)
      if (!next && level === 'all' && practice.tick < 6 * HZ) opening = lessonOpening(lessonNumber)
    } else {
      source = undefined
      // The next practice frame rebuilds the events, including after a retry.
    }
    if (next === shown && opening === shownOpening) return cue
    shownOpening = opening
    cue = next ? correctionCue(next.tip) : opening
    shown = next
    panel.replaceChildren()
    const tip = next?.tip ?? (opening && voice[opening])
    if (tip) {
      const title = document.createElement('strong')
      title.textContent = 'Opettaja · ' + (next?.title ?? 'Tunti ' + lessonNumber)
      panel.append(title, document.createTextNode(tip))
    }
    return cue
  }
}
