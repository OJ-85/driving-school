import { eventsFor, type RatedEvent } from '../learning/assessment'
import { currentRemark, readInstructorLevel, type InstructorLevel } from '../learning/instructor'
import type { Session } from '../sim/replay'

export function createInstructor() {
  const panel = document.getElementById('instructor-remark')!
  const select = document.getElementById('instructor-level') as HTMLSelectElement
  const key = 'ajovuoro.instructor-level'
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
  return function render(practice?: Session) {
    let next: RatedEvent | undefined
    if (practice && practice.outcome === 'driving' && level !== 'off') {
      // Street exercises append rule events. The course records its live reverse check as a tick.
      const current = practice.world === 'course' ? practice.uncheckedReverseTick : practice.events
      if (current !== source) {
        source = current
        events = eventsFor(practice)
      }
      next = currentRemark(events, practice.tick, level)
    } else {
      source = undefined
      // The next practice frame rebuilds the events, including after a retry.
    }
    if (next === shown) return
    shown = next
    panel.replaceChildren()
    if (next) {
      const title = document.createElement('strong')
      title.textContent = 'Opettaja · ' + next.title
      panel.append(title, document.createTextNode(next.tip))
    }
  }
}
