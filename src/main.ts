import './style.css'
import { HZ, lineZ, scenario, type Input } from './sim/intersection'
import { createStreet } from './view/street'
import { postedLimit, schoolZone } from './sim/school-zone'
import { advanceSession, exampleConflict, newRecording, startSession, type Session } from './sim/replay'
import { course, steeringGuide, steeringTarget, type PracticeState } from './sim/practice'
import { createCabinCheck } from './view/cabin-check'
import type { Gear, Signal } from './sim/vehicle'
import { exercises, exerciseChoices, practiceLesson, junctionLesson, departureCue, crossingLesson, crossingCue, turnCue, roundaboutCue, narrowStreetCue } from './view/exercises'
import { createReview, feedback } from './view/review'
import { createLessonPath } from './view/lesson-path'
import { driveReport } from './learning/history'
import { createDriveHistory } from './view/drive-history'
import { checkKeys } from './sim/observation'
import { assess } from './learning/assessment'
import { roadCue } from './sim/exam-route'
import { route, streetIndex } from './sim/exam-road'
import { examRoadLesson } from './view/exercises'
import { examStages, examVerdict, type ExamStageResult } from './learning/exam'
import { showExamReport } from './view/exam'

type Mode = 'ready' | 'drive' | 'paused' | 'result' | 'replay'
const el = (id: string) => document.getElementById(id)!
const primary = el('primary') as HTMLButtonElement
const speed = el('speed')
const cockpit = el('cockpit')
const instrument = document.querySelector<HTMLElement>('.instrument')!
const keys = new Set<string>()
const cabinCheck = createCabinCheck()
let mode: Mode = 'ready'
const exercise = el('exercise') as HTMLSelectElement
exercise.replaceChildren(...exerciseChoices.map(item => new Option(item.title, item.id)))
exercise.value = scenario.id
let state = startSession(exercise.value, scenario.seed)
let standaloneId = exercise.value
let exam: ExamStageResult[] | undefined
const path = createLessonPath(exerciseChoices, id => {
  exam = undefined
  exercise.value = id ?? standaloneId
  resetDrive()
  show('ready')
})
const gearKeys: Readonly<Record<string, Gear | undefined>> = { Digit5: 'P', Digit6: 'R', Digit7: 'N', Digit8: 'D' }
let pendingGear: { gear: Gear, brake: boolean } | undefined
let pendingSignal: Signal | undefined
let rejectedGearUntil = 0
let accumulator = 0
let last = 0
let dirty = true
let recording = newRecording()
const review = createReview(() => { dirty = true })
let archived: { id: string, previous: 'ready' | 'result' } | undefined
const history = createDriveHistory((record, report, tick) => {
  if (mode !== 'ready' && mode !== 'result') return
  review.open(record, tick, report.assessment)
  archived = { id: report.id, previous: mode }
  show('replay')
  el('title').textContent = report.title
  el('stage').textContent = 'Tallennettu uusinta'
  primary.textContent = 'Palaa edistymiseen'
  el('play').focus()
}, id => {
  standaloneId = id
  path.openStandalone(id)
})
let render: ReturnType<typeof createStreet>
try {
  render = createStreet(document.querySelector('canvas')!)
} catch (error) {
  el('scene-error').hidden = false
  primary.disabled = true
  console.error(error)
}

function show(next: Mode) {
  mode = next
  keys.clear()
  cabinCheck.clear()
  pendingGear = undefined
  pendingSignal = undefined
  rejectedGearUntil = 0
  accumulator = 0
  last = 0
  dirty = true
  const driving = next === 'drive' || next === 'paused'
  const visible = next === 'replay' ? review.state : state
  const lesson = visible.world === 'street' ? junctionLesson(visible) : visible.world === 'crossing' ? crossingLesson(visible.crossing)
    : visible.world === 'course' ? practiceLesson(visible.drill) : visible.world === 'exam-road' ? examRoadLesson : exercises[visible.world]
  el('open-history').hidden = next !== 'ready' && next !== 'result'
  const manualSteering = 'gear' in state
  el('leave').hidden = next !== 'paused'
  el('place').textContent = lesson.place
  document.querySelector('canvas')!.setAttribute('aria-label', lesson.scene)
  el('environment').textContent = lesson.area
  el('steer-keys').hidden = el('gear-keys').hidden = !manualSteering
  el('other-car').hidden = !lesson.other
  el('other-label').textContent = lesson.other
  el('control-note').textContent = manualSteering ? 'Valitse vaihde pysähdyksissä jarru pohjassa. Sammuta vilkku tarvittaessa painamalla samaa näppäintä uudelleen.' : 'Harjoituksessa auto seuraa omaa kaistaansa. Käytä ajamiseen näppäimistöä.'
  el('details').hidden = next !== 'ready'
  const report = next === 'result' || next === 'replay'
  el('controls').hidden = report
  el('feedback').hidden = !report
  el('replay-tools').hidden = next !== 'replay'
  el('review').hidden = next !== 'result'
  el('sample').hidden = state.world !== 'street' || state.junction !== 'right' || next !== 'result' || state.eventTick !== null
  primary.classList.toggle('secondary', next === 'result')
  if (next === 'result') feedback(state)
  cockpit.hidden = instrument.hidden = !driving
  const content = {
    ready: [lesson.kind, lesson.title, lesson.brief, 'Aloita harjoitus'],
    drive: ['Harjoitus käynnissä', lesson.place, drivingCue(state), 'Pidä tauko'],
    paused: ['Harjoitus tauolla', 'Tauko', 'Jatka samasta kohdasta, kun olet valmis.', 'Jatka ajoa'],
    result: ['Ajopalaute', state.outcome === 'timeout' ? 'Aika päättyi'
      : state.outcome === 'off-route' ? (state.world === 'course' ? 'Portti jäi väliin' : state.world === 'roundabout' ? 'Reitti keskeytyi' : 'Oma kaista ylittyi')
      : state.outcome === 'collision' ? lesson.collision : lesson.finished,
      `Ajo kesti ${(state.tick / HZ).toLocaleString('fi', { maximumFractionDigits: 1 })} sekuntia. Voit tarkastella tilannetta kahdesta kuvakulmasta.`, 'Yritä uudelleen'],
    replay: ['Uusinta', 'Oma ajo', lesson.review, 'Palaa palautteeseen'],
  }[next]
  for (const [i, id] of ['stage', 'title', 'description', 'primary'].entries()) el(id).textContent = content[i]
  path.render(next, state)
  el('exam-mode').setAttribute('aria-pressed', String(!!exam))
  el('exam-report').hidden = !exam || next !== 'result'
  if (exam) renderExam(next, exam)
}

function renderExam(next: Mode, stages: ExamStageResult[]) {
  const stage = examStages[Math.min(stages.length, examStages.length - 1)]
  el('solo-mode').setAttribute('aria-pressed', 'false')
  el('open-history').hidden = true
  el('exercise-picker').hidden = true
  el('sample').hidden = el('review').hidden = true
  el('learning-mode').hidden = !(next === 'result' || next === 'ready' && !stages.length)
  el('leave').hidden = !(next === 'paused' || next === 'ready' && stages.length > 0)
  if (next === 'replay') {
    primary.textContent = 'Palaa koeajon palautteeseen'
    return
  }
  el('stage').textContent = 'Lyhyt koeajo · Tehtävä ' + Math.min(stages.length + 1, examStages.length) + '/' + examStages.length
  if (next === 'result') {
    el('feedback').hidden = true
    el('stage').textContent = 'Koeajon palaute'
    primary.textContent = 'Uusi koeajo'
    showExamReport(stages, index => {
      review.open(stages[index].record)
      show('replay')
      el('title').textContent = examStages[index].title
      el('play').focus()
    })
  } else if (next === 'ready' && !stages.length) {
    el('details').hidden = true
    el('title').textContent = 'Lyhyt koeajo'
    el('description').textContent = 'Tarkasta auto ja aja Koivulan läpi varikolle. Asuntoalueen reitti on 7,7 km ja kestää noin 15 minuuttia. Lopuksi peruutat ruutuun. Saat yhteisen palautteen ajon jälkeen. Vaaratilanne keskeyttää ajon.'
    primary.textContent = 'Aloita koeajo'
  } else if (next === 'ready' || next === 'drive') {
    el('title').textContent = stage.title
    el('description').textContent = stage.instruction
    if (next === 'ready') primary.textContent = 'Aloita osuus'
  }
}

function resetDrive() {
  recording = newRecording(scenario.seed, exam ? examStages[exam.length].id : exercise.value)
  state = startSession(recording.scenarioId, recording.seed)
}
exercise.addEventListener('change', () => { standaloneId = exercise.value; resetDrive(); show('ready') })
el('exam-mode').addEventListener('click', () => {
  path.openStandalone(standaloneId)
  exam = []
  resetDrive()
  show('ready')
  primary.focus()
})
el('solo-mode').addEventListener('click', () => { if (exam) path.openStandalone(standaloneId) })
el('suggested-practice').addEventListener('click', () => {
  const suggested = el('suggested-practice').dataset.exercise
  if (mode === 'result' && suggested) {
    standaloneId = suggested
    path.openStandalone(suggested)
  }
})
el('leave').addEventListener('click', () => {
  if (exam) { path.openStandalone(standaloneId); return }
  resetDrive()
  show('ready')
  if (el('exercise-picker').hidden) el('lesson').focus()
  else exercise.focus()
})
primary.addEventListener('click', () => {
  if (mode === 'replay' && archived) {
    const { id, previous } = archived
    archived = undefined
    show(previous)
    void history.open(id)
  } else if (mode === 'replay') show('result')
  else if (mode === 'drive') show('paused')
  else {
    if (mode === 'result' && exam) {
      exam = []
      resetDrive()
      show('ready')
      return
    }
    if (mode !== 'paused') resetDrive()
    show('drive')
  }
})
function openReview(sample: boolean) {
  review.open(sample ? exampleConflict() : recording)
  show('replay')
  if (sample) {
    el('title').textContent = 'Esimerkkiajo'
    el('description').textContent = 'Esimerkissä keltainen auto ajaa sinisen auton eteen. Tarkastele tilannetta molemmista kuvakulmista.'
  }
  el('play').focus()
}
el('review').addEventListener('click', () => openReview(false))
el('sample').addEventListener('click', () => openReview(true))
window.addEventListener('keydown', event => {
  if (event.code === 'Escape' && (mode === 'drive' || mode === 'paused')) {
    if (!event.repeat) show(mode === 'drive' ? 'paused' : 'drive')
  } else if (mode === 'drive' && (event.code === 'KeyZ' || event.code === 'KeyX')) {
    event.preventDefault()
    if (!event.repeat) {
      const request = event.code === 'KeyZ' ? 'left' : 'right'
      pendingSignal = (pendingSignal ?? state.signal) === request ? 'off' : request
    }
  } else if (mode === 'drive' && 'gear' in state && gearKeys[event.code]) {
    event.preventDefault()
    if (!event.repeat) pendingGear = { gear: gearKeys[event.code]!, brake: keys.has('ArrowDown') }
  } else if (mode === 'drive' && (event.code.startsWith('Arrow') || checkKeys[event.code] ||
    ('gear' in state && (event.code === 'KeyA' || event.code === 'KeyD')))) {
    event.preventDefault()
    keys.add(event.code)
  }
})
window.addEventListener('keyup', event => keys.delete(event.code))
window.addEventListener('blur', () => { if (mode === 'drive') show('paused') })
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'drive') show('paused') })
new ResizeObserver(() => { dirty = true }).observe(document.querySelector('canvas')!)
el('mirror-quality').addEventListener('change', () => { dirty = true })

function practiceCue(s: PracticeState) {
  if (s.drill === 'inspection') return 'Säädä istuin ensin sopivalle korkeudelle. Tarkista peilit istuimen säädön jälkeen.'
  if (s.phase === 'forward' && s.gear !== 'D') return 'Pidä jarru pohjassa (↓) ja valitse D (8).'
  if (s.drill === 'steering') {
    const target = steeringTarget(s)
    const steer = steeringGuide(s)
    const direction = steer < 0 ? 'Ohjaa vasemmalle (A).' : steer > 0 ? 'Ohjaa oikealle (D).' : 'Vapauta ohjaus.'
    const goal = s.gatesPassed < course.steeringGates.length ? (s.gatesPassed + 1) + '. portille' : 'Pysähdy suorassa keltaiseen ruutuun. Ruudun keskelle'
    return direction + ' ' + goal + ' ' + Math.round(Math.hypot(s.x - target.x, s.z - target.z)) + ' m.'
  }
  if (s.drill === 'reverse' && s.eventTick === null && !(s.sawMirror && s.sawShoulder)) {
    return s.sawMirror ? 'Tarkista tila olan yli (Q tai E) ennen peruutusta.' : 'Tarkista takana oleva tila peilistä (1, 2 tai 3) ennen peruutusta.'
  }
  if (s.phase === 'reverse' && s.reverseEntry) return 'Pysähdy siniseen ruutuun ja valitse jarru pohjassa P (5).'
  if (s.phase === 'reverse' && s.gear !== 'R') return 'Pidä jarru pohjassa (↓) ja valitse R (6). Tarkista tila takana.'
  const forward = s.phase === 'forward'
  const target = forward ? course.stopBay : course.reverseBay
  const metres = Math.round(Math.hypot(s.x - target.x, s.z - target.z))
  return (forward ? 'Pysähdy kokonaan keltaiseen ruutuun.' : 'Peruuta kokonaan siniseen ruutuun.') + ' Ruudun keskelle ' + metres + ' m.'
}
function drivingCue(s: Session) {
  if (s.tick < rejectedGearUntil) return 'Pysäytä auto kokonaan ja valitse vaihde uudelleen jarru pohjassa.'
  if (s.world === 'exam-road') return roadCue(s)
  if (s.world === 'cycle-turn' || s.world === 'left-turn') return turnCue(s)
  if (s.world === 'school') {
    if (s.z - 2.2 > schoolZone.entryZ) return 'Edessä rajoitus 30 km/h. Sovita nopeus ennen merkkiä.'
    if (s.z + 2.2 >= schoolZone.gateZ - 1) return 'Lapsia portin kohdalla. Harjoituksen tavoite lasten lähellä on enintään 20 km/h.'
    return 'Jatka Koulukatua ja seuraa nopeusrajoitusmerkkejä.'
  }
  if (s.world === 'narrow-street') return narrowStreetCue(s)
  if (s.world === 'roundabout') return roundaboutCue(s)
  if (s.world === 'course') return practiceCue(s)
  if (s.world === 'departure') return departureCue(s)
  if (s.world === 'crossing') return crossingCue(s)
  if (s.junction === 'stop') {
    if (s.stoppedAtLine) return 'Pysähdys kirjattu. Tarkista molemmat suunnat ja jatka, kun risteys on vapaa.'
    const metres = Math.ceil(s.z - 2.2 - lineZ)
    if (metres > 0) return 'Pysäytä auto viivan kohdalle. Keulasta viivaan ' + metres + ' m.'
  }
  if (s.junction === 'yield') return 'Väistä risteävää liikennettä molemmista suunnista. Jatka sopivassa välissä.'
  return 'Jatka suoraan risteyksen yli. Tarkkaile sivukatuja vasemmalla ja oikealla nuolella.'
}
function instruments(frame: Session) {
  const inspecting = frame.world === 'course' && frame.drill === 'inspection'
  cabinCheck.render(inspecting && (mode === 'drive' || mode === 'replay') ? frame.cabin : undefined, mode !== 'drive')
  const trip = el('trip')
  trip.hidden = frame.world !== 'exam-road'
  if (frame.world === 'exam-road') trip.textContent = Math.round(frame.distance).toLocaleString('fi') + ' m'
  speed.textContent = String(Math.round(Math.abs(frame.speed) * 3.6))
  const limit = el('speed-limit')
  limit.hidden = frame.world !== 'school' && frame.world !== 'exam-road'
  if (frame.world === 'school' || frame.world === 'exam-road') {
    const street = frame.world === 'exam-road' ? route.streets[streetIndex(frame.distance + 2.2)] : undefined
    if (street) el('place').textContent = street.name
    limit.textContent = String(street?.limit ?? postedLimit(frame.z))
    limit.setAttribute('aria-label', 'Nopeusrajoitus ' + limit.textContent + ' km/h')
  }
  el('gear').hidden = !('gear' in frame)
  const indicator = el('indicator')
  indicator.hidden = frame.signal === 'off'
  if ('gear' in frame) el('gear').textContent = frame.gear
  indicator.textContent = frame.signal === 'left' ? '◀ Vasen' : 'Oikea ▶'
  indicator.classList.toggle('lit', frame.tick % 40 < 20)
}
function frame(time: number) {
  const elapsed = last ? Math.min((time - last) / 1000, 0.15) : 0
  if (mode === 'drive') {
    accumulator += elapsed
    const input: Input = {
      gas: keys.has('ArrowUp'), brake: keys.has('ArrowDown'),
      look: 0,
    }
    if ('gear' in state) input.steer = (Number(keys.has('KeyD')) - Number(keys.has('KeyA'))) as -1 | 0 | 1
    // The most recently pressed observation key wins while it is held.
    for (const key of keys) {
      if (checkKeys[key] || key === 'ArrowLeft' || key === 'ArrowRight') {
        input.check = checkKeys[key]
        input.look = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0
      }
    }
    while (accumulator >= 1 / HZ && state.outcome === 'driving') {
      let consumed = pendingGear ? { ...input, selectGear: pendingGear.gear, brake: pendingGear.brake } : input
      const cabin = cabinCheck.next()
      if (cabin) consumed = { ...consumed, cabin }
      if (pendingSignal !== undefined) consumed = { ...consumed, signal: pendingSignal }
      pendingGear = undefined
      pendingSignal = undefined
      recording.inputs.push(consumed)
      const wasManual = 'gear' in state
      state = advanceSession(state, consumed)
      if (!wasManual && 'gear' in state) {
        show('drive')
        break
      }
      if ('gear' in state && consumed.selectGear) {
        rejectedGearUntil = state.gear === consumed.selectGear ? 0 : state.tick + HZ * 2
      }
      accumulator -= 1 / HZ
    }
    if (state.world === 'exam-road' || !exam && (state.world !== 'street' || state.junction === 'stop')) el('description').textContent = drivingCue(state)
    dirty = true
    if (state.outcome !== 'driving') {
      if (exam) {
        exam.push({ assessment: assess(state), outcome: state.outcome, record: recording })
        if (examVerdict(exam).complete) show('result')
        else {
          resetDrive()
          show('ready')
          primary.focus()
        }
      } else {
        const task = exerciseChoices.find(item => item.id === recording.scenarioId)!
        const report = driveReport(state, task.id, task.title, path.lessonNumber)
        history.record(report, recording, path.finish(state))
        show('result')
      }
    }
  } else if (mode === 'replay') review.advance(elapsed)
  last = time
  if (dirty && render) {
    if (mode === 'replay') {
      cockpit.hidden = instrument.hidden = review.camera !== 'driver'
      instruments(review.state)
      render(review.state, review.camera, true)
    } else {
      instruments(state)
      render(state, mode === 'ready' ? 'overview' : mode === 'result' ? 'above' : 'driver')
    }
    dirty = false
  }
  requestAnimationFrame(frame)
}
show('ready')
requestAnimationFrame(frame)
