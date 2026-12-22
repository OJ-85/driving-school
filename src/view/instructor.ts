import { preferenceKeys } from '../controls/storage-keys'
import type { KeyLabel } from '../controls/bindings'
import { clearWeatherFogLights } from '../sim/fog-light-use'
import { fogLightReminder } from './fog-light-advice'
import { lessonOverview, type LessonLanguage } from '../content/lesson-translations'
import { lessons } from '../learning/lessons'
import { eventsFor, type RatedEvent } from '../learning/assessment'
import { correctionCue, currentRemark, lessonOpening, readInstructorLevel, type InstructorCue, type InstructorLevel } from '../learning/instructor'
import voice from '../content/instructor-voice.json'
import { HZ } from '../sim/vehicle'
import type { Session } from '../sim/replay'
import { alignedAfterCycleTurn } from '../sim/cycle-turn'
import { bendPace } from '../sim/risk-track-guidance'

// Practice paces for the steering model. Road signs and scoring are independent.
const bendText = {
  fi: { bend: 'Kaarrevinkki', slow: 'Hidasta', about: 'noin' },
  sv: { bend: 'Kurvtips', slow: 'Sakta in till', about: 'cirka' },
  en: { bend: 'Bend speed', slow: 'Slow to', about: 'about' },
}

export function bendSpeed(practice: Session | undefined, level: InstructorLevel) {
  if (level !== 'all' || practice?.outcome !== 'driving') return
  if (practice.world==='course' && practice.cornerRun && !practice.cornerRun.entry) return Math.round(bendPace(practice)*3.6)
  if ((practice.world === 'cycle-turn' && !alignedAfterCycleTurn(practice)) ||
      (practice.world === 'left-turn' && !practice.turnComplete)) return 14
  if (practice.world === 'roundabout' && !practice.dual && practice.phase !== 'exit') return 18
}

const translatedOpenings: Partial<Record<InstructorCue, Record<'sv' | 'en', string>>> = {
  'lesson-9': { sv:'Följ signalen för din färdriktning och förbered vänstersvängen i god tid.', en:'Watch the signal for your direction and prepare for the left turn in good time.' },
  'lesson-10': { sv:'Kontrollera sidospegeln och döda vinkeln och välj en säker lucka i körfältet bredvid.', en:'Check your side mirror and blind spot and choose a safe gap in the adjacent lane.' },
  'lesson-11': { sv:'Håll uppsikt över bussens blinkers och ge den utrymme vid hållplatsen.', en:'Watch the bus’s indicators and give it room at the stop.' },
  'lesson-12': { sv:'Blinka, kör långsamt och parkera hela bilen innanför rutan. Kontrollera utrymmet bakom bilen innan du backar.', en:'Signal, drive slowly and park with the whole car inside the bay. Check the space behind you before reversing.' },
  'lesson-5': { sv:'Se åt båda hållen och var beredd att väja för trafik från höger.', en:'Look both ways and be ready to give way to traffic from the right.' },
  'lesson-6': { sv:'Kontrollera övergångsstället och cykelbanans fortsättning innan du kör över.', en:'Check the pedestrian crossing and the cycle crossing before you drive across.' },
  'lesson-7': { sv:'Identifiera väjningsmärket och vänta på en säker lucka i den korsande trafiken.', en:'Identify the priority sign and look for a safe gap in crossing traffic.' },
  'lesson-8': { sv:'Kontrollera trafiken i cirkulationsplatsen och blinka innan du kör ut.', en:'Check traffic on the roundabout and signal before you leave.' },
  'lesson-13': { sv:'Se åt båda hållen längs landsvägen, bedöm de närmande bilarnas hastighet och välj en säker lucka.', en:'Look both ways along the main road, judge the speed of approaching vehicles and choose a safe gap.' },
  'lesson-14': { sv:'Håll säkerhetsavstånd till bilen framför. Bedöm den mötande trafiken och den fria vägsträckan innan du kör om.', en:'Keep a safe gap to the vehicle ahead. Assess oncoming traffic and how far the road is clear before overtaking.' },
  'lesson-15': { sv:'Läs ortnamnen och riktningspilarna i god tid före korsningen.', en:'Read the place names and direction arrows in good time before the junction.' },
  'lesson-16': { sv:'Anpassa farten till luckan och följ avfartsskyltarna mot Koivula.', en:'Adjust your speed to the gap when merging and follow the exit signs to Koivula.' },
  'lesson-17': { sv:'Anpassa farten till det hala underlaget innan du väjer eller kör in i en kurva.', en:'Adjust your speed for the slippery surface before swerving or entering a bend.' },
  'lesson-18': { sv:'Håll uppsikt över sikten och blända av i god tid.', en:'Watch how far you can see and dip your headlights in good time.' },
  'lesson-19': { sv:'Sakta in innan sikten skyms och kontrollera området bakom sikthindret.', en:'Slow down before the obstruction and check the area hidden behind it.' },
  'lesson-20': { sv:'Jämför hur starthastigheten och vägytan påverkar stoppsträckan.', en:'Compare how starting speed and road surface affect stopping distance.' },
}

export function createInstructor(keyLabel: KeyLabel) {
  const panel = document.getElementById('instructor-remark')!
  const speedTip = document.getElementById('bend-speed')!
  const select = document.getElementById('instructor-level') as HTMLSelectElement
  const key = preferenceKeys.instructor
  let level: InstructorLevel = 'all'
  try { level = readInstructorLevel(localStorage.getItem(key)) } catch { /* Session-only settings. */ }
  const storageNotice = document.querySelector<HTMLElement>('#instructor-status span')!
  select.value = level
  select.addEventListener('change', () => {
    level = readInstructorLevel(select.value)
    try {
      localStorage.setItem(key, level)
      storageNotice.hidden = true
    } catch { storageNotice.hidden = false }
  })

  let source: number | readonly unknown[] | null | undefined
  let events: RatedEvent[] = []
  let shown: RatedEvent | undefined
  let shownOpening: InstructorCue | undefined
  let shownFogTip: string | undefined
  let cue: InstructorCue | undefined
  let shownLanguage: LessonLanguage = 'fi'
  function render(practice?: Session, lessonNumber?: number, language: LessonLanguage = 'fi', retryFromTick = -1) {
    const pace = bendSpeed(practice, level)
    if (pace && practice) {
      // Allow the small variation around the target as the accelerator releases.
      const slow = Math.round(practice.speed * 3.6) > pace + 1
      const copy = bendText[language]
      const message = (slow ? copy.slow : copy.bend) + '\n' + copy.about + ' ' + pace + ' km/h'
      if (speedTip.textContent !== message) {
        speedTip.lang = language
        speedTip.classList.toggle('slow', slow)
        speedTip.textContent = message
        speedTip.hidden = false
      }
    } else if (!speedTip.hidden) {
      speedTip.hidden = true
      speedTip.textContent = ''
    }
    let opening: InstructorCue | undefined
    let next: RatedEvent | undefined
    let fog: ReturnType<typeof clearWeatherFogLights>
    if (practice && practice.outcome === 'driving' && level !== 'off') {
      const current = practice.world === 'course' ? practice.turn?.events ?? practice.uncheckedReverseTick : practice.events
      if (current !== source) {
        source = current
        events = eventsFor(practice)
      }
      next = currentRemark(events, practice.tick, level, retryFromTick)
      if (!next && level === 'all') {
        fog = clearWeatherFogLights(practice)
        if (!fog && retryFromTick <= 0 && practice.tick < 6 * HZ) opening = lessonOpening(lessonNumber)
      }
    } else {
      source = undefined
      // The next practice frame rebuilds the events, including after a retry.
    }
    // Connecting a wheel can change the controls without changing the lights.
    const reminder = fog && fogLightReminder(fog,language,keyLabel)
    if (next === shown && opening === shownOpening && reminder?.tip === shownFogTip && shownLanguage === language) return cue
    shownFogTip = reminder?.tip
    shownLanguage = language
    shownOpening = opening
    cue = next ? correctionCue(next.tip) : opening
    shown = next
    panel.replaceChildren()
    let tip = next?.tip ?? (opening && voice[opening])
    let heading = 'Opettaja · ' + (next?.title ?? 'Tunti ' + lessonNumber)
    panel.lang = 'fi'
    if (reminder) {
      heading = reminder.title
      tip = reminder.tip
      panel.lang = language
    } else if (language !== 'fi' && opening) {
      const lesson = lessons.find(entry => entry.number === lessonNumber)
      const translated = translatedOpenings[opening]?.[language] ?? (lesson && lessonOverview(lesson, language).goal)
      if (translated) {
        tip = translated
        heading = (language === 'sv' ? 'Lärare · Lektion ' : 'Instructor · Lesson ') + lessonNumber
        panel.lang = language
      }
    } else if (language !== 'fi' && next && practice) {
      // Audio uses the Finnish cue. The visible correction follows the current cockpit language.
      const translated = eventsFor(practice, language)[events.indexOf(next)]
      heading = (language === 'sv' ? 'Lärare · ' : 'Instructor · ') + translated.title
      tip = translated.tip
      panel.lang = language
    }
    if (tip) {
      const title = document.createElement('strong')
      title.textContent = heading
      panel.append(title, document.createTextNode(tip))
    }
    return cue
  }
  return { render, get allRemarks() { return level === 'all' } }
}
