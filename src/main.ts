import './style.css'
import { HZ, scenario, type Input } from './sim/intersection'
import { createStreet } from './view/street'
import { advanceSession, exampleConflict, newRecording, startSession, type Session } from './sim/replay'
import { course, type PracticeState } from './sim/practice'
import type { Gear } from './sim/vehicle'
import { createReview, feedback } from './view/review'
import { checkKeys } from './sim/observation'

type Mode = 'ready' | 'drive' | 'paused' | 'result' | 'replay'
const el = (id: string) => document.getElementById(id)!
const primary = el('primary') as HTMLButtonElement
const speed = el('speed')
const cockpit = el('cockpit')
const instrument = document.querySelector<HTMLElement>('.instrument')!
const keys = new Set<string>()
let mode: Mode = 'ready'
const exercise = el('exercise') as HTMLSelectElement
exercise.value = scenario.id
let state = startSession(exercise.value, scenario.seed)
const gearKeys: Readonly<Record<string, Gear | undefined>> = { Digit5: 'P', Digit6: 'R', Digit7: 'N', Digit8: 'D' }
let pendingGear: { gear: Gear, brake: boolean } | undefined
let rejectedGearUntil = 0
let accumulator = 0
let last = 0
let dirty = true
let recording = newRecording()
const review = createReview(() => { dirty = true })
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
  pendingGear = undefined
  rejectedGearUntil = 0
  accumulator = 0
  last = 0
  dirty = true
  const driving = next === 'drive' || next === 'paused'
  const practice = state.world === 'course'
  el('exercise-picker').hidden = next !== 'ready' && next !== 'result'
  el('leave').hidden = next !== 'paused'
  el('place').textContent = practice ? 'Harjoitusrata' : scenario.street
  document.querySelector('canvas')!.setAttribute('aria-label', practice ? 'Suljettu harjoitusrata' : 'Koivukadun ja Lehmustien risteys')
  el('environment').textContent = practice ? 'Suljettu harjoitusrata' : 'Asuntoalue'
  el('steer-keys').hidden = el('gear-keys').hidden = !practice
  el('other-car').hidden = practice
  el('control-note').textContent = practice ? 'Pidä jarrua painettuna ja valitse vaihde auton ollessa pysähdyksissä. Numerot 5–8 vastaavat järjestystä P–R–N–D.' : 'Harjoituksessa auto seuraa omaa kaistaansa. Käytä ajamiseen näppäimistöä.'
  el('details').hidden = next !== 'ready'
  const report = next === 'result' || next === 'replay'
  el('controls').hidden = report
  el('feedback').hidden = !report
  el('replay-tools').hidden = next !== 'replay'
  el('review').hidden = next !== 'result'
  el('sample').hidden = practice || next !== 'result' || state.eventTick !== null
  primary.classList.toggle('secondary', next === 'result')
  if (next === 'result') feedback(state)
  cockpit.hidden = instrument.hidden = !driving
  const content = {
    ready: practice
      ? ['Käsittelyharjoitus', course.title, 'Aja keltaiseen ruutuun ja pysähdy. Peruuta sitten siniseen ruutuun ja valitse P.', 'Aloita harjoitus']
      : ['Risteysharjoitus', scenario.title, 'Aja Koivukatua suoraan risteyksen yli. Tarkkaile sivukatuja ja sovita nopeutesi tilanteeseen.', 'Aloita harjoitus'],
    drive: ['Harjoitus käynnissä', practice ? 'Harjoitusrata' : scenario.street, state.world === 'course' ? practiceCue(state) : 'Jatka suoraan risteyksen yli. Voit tarkkailla sivukatuja pitämällä vasenta tai oikeaa nuolta painettuna.', 'Pidä tauko'],
    paused: ['Harjoitus tauolla', 'Tauko', 'Jatka samasta kohdasta, kun olet valmis.', 'Jatka ajoa'],
    result: ['Ajopalaute', state.outcome === 'timeout' ? 'Aika päättyi'
      : state.outcome === 'collision' ? (practice ? 'Osuma radalla' : 'Törmäys risteyksessä') : (practice ? 'Rata suoritettu' : 'Risteys ylitetty'),
      `Ajo kesti ${(state.tick / HZ).toLocaleString('fi', { maximumFractionDigits: 1 })} sekuntia. Voit tarkastella tilannetta kahdesta kuvakulmasta.`, 'Yritä uudelleen'],
    replay: ['Uusinta', 'Oma ajo', practice ? 'Tarkastele ajolinjaa ja auton sijaintia pysäytys- ja peruutusruuduissa.' : 'Keltainen auto on sinun. Sininen auto saapuu Koivukadulle oikealta.', 'Palaa palautteeseen'],
  }[next]
  for (const [i, id] of ['stage', 'title', 'description', 'primary'].entries()) el(id).textContent = content[i]
}

function resetDrive() {
  recording = newRecording(scenario.seed, exercise.value)
  state = startSession(recording.scenarioId, recording.seed)
}
exercise.addEventListener('change', () => { resetDrive(); show('ready') })
el('leave').addEventListener('click', () => { resetDrive(); show('ready'); exercise.focus() })
primary.addEventListener('click', () => {
  if (mode === 'replay') show('result')
  else if (mode === 'drive') show('paused')
  else {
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
  } else if (mode === 'drive' && state.world === 'course' && gearKeys[event.code]) {
    event.preventDefault()
    if (!event.repeat) pendingGear = { gear: gearKeys[event.code]!, brake: keys.has('ArrowDown') }
  } else if (mode === 'drive' && (event.code.startsWith('Arrow') || checkKeys[event.code] ||
    (state.world === 'course' && (event.code === 'KeyA' || event.code === 'KeyD')))) {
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
  if (s.tick < rejectedGearUntil) return 'Pysäytä auto kokonaan ja valitse vaihde uudelleen jarru pohjassa.'
  if (s.phase === 'forward' && s.gear !== 'D') return 'Pidä jarru pohjassa (↓) ja valitse D (8).'
  if (s.phase === 'reverse' && s.reverseEntry) return 'Pysähdy siniseen ruutuun ja valitse jarru pohjassa P (5).'
  if (s.phase === 'reverse' && s.gear !== 'R') return 'Pidä jarru pohjassa (↓) ja valitse R (6). Tarkista tila takana.'
  const forward = s.phase === 'forward'
  const target = forward ? course.stopBay : course.reverseBay
  const metres = Math.round(Math.hypot(s.x - target.x, s.z - target.z))
  return (forward ? 'Pysähdy kokonaan keltaiseen ruutuun.' : 'Peruuta kokonaan siniseen ruutuun.') + ' Ruudun keskelle ' + metres + ' m.'
}
function instruments(frame: Session) {
  speed.textContent = String(Math.round(Math.abs(frame.speed) * 3.6))
  el('gear').hidden = frame.world !== 'course'
  if (frame.world === 'course') el('gear').textContent = frame.gear
}
function frame(time: number) {
  const elapsed = last ? Math.min((time - last) / 1000, 0.15) : 0
  if (mode === 'drive') {
    accumulator += elapsed
    const input: Input = {
      gas: keys.has('ArrowUp'), brake: keys.has('ArrowDown'),
      look: 0,
    }
    if (state.world === 'course') input.steer = (Number(keys.has('KeyD')) - Number(keys.has('KeyA'))) as -1 | 0 | 1
    // The most recently pressed observation key wins while it is held.
    for (const key of keys) {
      if (checkKeys[key] || key === 'ArrowLeft' || key === 'ArrowRight') {
        input.check = checkKeys[key]
        input.look = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0
      }
    }
    while (accumulator >= 1 / HZ && state.outcome === 'driving') {
      const consumed = pendingGear ? { ...input, selectGear: pendingGear.gear, brake: pendingGear.brake } : input
      pendingGear = undefined
      recording.inputs.push(consumed)
      state = advanceSession(state, consumed)
      if (state.world === 'course' && consumed.selectGear) {
        rejectedGearUntil = state.gear === consumed.selectGear ? 0 : state.tick + HZ * 2
      }
      accumulator -= 1 / HZ
    }
    if (state.world === 'course') el('description').textContent = practiceCue(state)
    dirty = true
    if (state.outcome !== 'driving') show('result')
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
