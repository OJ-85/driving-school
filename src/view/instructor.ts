import { preferenceKeys } from '../controls/storage-keys'
import { lessonOverview, type LessonLanguage } from '../content/lesson-translations'
import { lessons } from '../learning/lessons'
import { eventsFor, type RatedEvent } from '../learning/assessment'
import { correctionCue, currentRemark, lessonOpening, readInstructorLevel, type InstructorCue, type InstructorLevel } from '../learning/instructor'
import voice from '../content/instructor-voice.json'
import { HZ } from '../sim/vehicle'
import type { Session } from '../sim/replay'

const translatedOpenings: Partial<Record<InstructorCue, Record<'sv' | 'en', string>>> = {
  'lesson-5': { sv:'Se åt båda hållen och var beredd att väja för trafik från höger.', en:'Look both ways and be ready to give way to traffic from the right.' },
  'lesson-6': { sv:'Kontrollera övergångsstället och cykelbanans fortsättning innan du kör över.', en:'Check the pedestrian crossing and the cycle crossing before you drive across.' },
  'lesson-7': { sv:'Identifiera väjningsmärket och vänta på en säker lucka i den korsande trafiken.', en:'Identify the priority sign and look for a safe gap in crossing traffic.' },
  'lesson-8': { sv:'Kontrollera trafiken i cirkulationsplatsen och blinka innan du kör ut.', en:'Check traffic on the roundabout and signal before you leave.' },
  'lesson-17': { sv:'Anpassa farten till det hala underlaget innan du väjer eller kör in i en kurva.', en:'Adjust your speed for the slippery surface before swerving or entering a bend.' },
  'lesson-18': { sv:'Håll uppsikt över sikten och blända av i god tid.', en:'Watch how far you can see and dip your headlights in good time.' },
  'lesson-19': { sv:'Sakta in innan sikten skyms och kontrollera området bakom sikthindret.', en:'Slow down before the obstruction and check the area hidden behind it.' },
  'lesson-20': { sv:'Jämför hur starthastigheten och vägytan påverkar stoppsträckan.', en:'Compare how starting speed and road surface affect stopping distance.' },
}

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
  let shownLanguage: LessonLanguage = 'fi'
  return function render(practice?: Session, lessonNumber?: number, language: LessonLanguage = 'fi') {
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
    if (next === shown && opening === shownOpening && shownLanguage === language) return cue
    shownLanguage = language
    shownOpening = opening
    cue = next ? correctionCue(next.tip) : opening
    shown = next
    panel.replaceChildren()
    let tip = next?.tip ?? (opening && voice[opening])
    let heading = 'Opettaja · ' + (next?.title ?? 'Tunti ' + lessonNumber)
    panel.lang = 'fi'
    if (language !== 'fi' && opening) {
      const lesson = lessons.find(entry => entry.number === lessonNumber)
      const translated = translatedOpenings[opening]?.[language] ?? (lesson && lessonOverview(lesson, language).goal)
      if (translated) {
        tip = translated
        heading = (language === 'sv' ? 'Lärare · Lektion ' : 'Instructor · Lesson ') + lessonNumber
        panel.lang = language
      }
    } else if (language !== 'fi' && cue === 'course-reverse') {
      heading = language === 'sv' ? 'Lärare · Backning utan kontroll' : 'Instructor · Reversing without checking'
      tip = language === 'sv' ? 'Kontrollera spegeln och se över axeln innan bilen börjar backa.' : 'Check a mirror and look over your shoulder before the car moves backwards.'
      panel.lang = language
    }
    if (tip) {
      const title = document.createElement('strong')
      title.textContent = heading
      panel.append(title, document.createTextNode(tip))
    }
    return cue
  }
}
