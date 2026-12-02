import './style.css'
import { HZ, scenario, start, step, type Input } from './sim/intersection'
import { createStreet } from './view/street'
import { exampleConflict, newRecording } from './sim/replay'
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
let state = start()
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
  accumulator = 0
  last = 0
  dirty = true
  const driving = next === 'drive' || next === 'paused'
  el('details').hidden = next !== 'ready'
  const report = next === 'result' || next === 'replay'
  el('controls').hidden = report
  el('feedback').hidden = !report
  el('replay-tools').hidden = next !== 'replay'
  el('review').hidden = next !== 'result'
  el('sample').hidden = next !== 'result' || state.eventTick !== null
  primary.classList.toggle('secondary', next === 'result')
  if (next === 'result') feedback(state)
  cockpit.hidden = instrument.hidden = !driving
  const content = {
    ready: ['Risteysharjoitus', scenario.title, 'Aja Koivukatua suoraan risteyksen yli. Tarkkaile sivukatuja ja sovita nopeutesi tilanteeseen.', 'Aloita harjoitus'],
    drive: ['Harjoitus käynnissä', 'Koivukatu', 'Jatka suoraan risteyksen yli. Voit tarkkailla sivukatuja pitämällä vasenta tai oikeaa nuolta painettuna.', 'Pidä tauko'],
    paused: ['Harjoitus tauolla', 'Tauko', 'Jatka samasta kohdasta, kun olet valmis.', 'Jatka ajoa'],
    result: ['Ajopalaute', state.outcome === 'collision' ? 'Törmäys risteyksessä' : state.outcome === 'timeout' ? 'Aika päättyi' : 'Risteys ylitetty',
      `Ajo kesti ${(state.tick / HZ).toLocaleString('fi', { maximumFractionDigits: 1 })} sekuntia. Voit tarkastella tilannetta kahdesta kuvakulmasta.`, 'Yritä uudelleen'],
    replay: ['Uusinta', 'Oma ajo', 'Keltainen auto on sinun. Sininen auto saapuu Koivukadulle oikealta.', 'Palaa palautteeseen'],
  }[next]
  for (const [i, id] of ['stage', 'title', 'description', 'primary'].entries()) el(id).textContent = content[i]
}

primary.addEventListener('click', () => {
  if (mode === 'replay') show('result')
  else if (mode === 'drive') show('paused')
  else {
    if (mode !== 'paused') {
      recording = newRecording()
      state = start(recording.seed)
    }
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
  } else if (mode === 'drive' && (event.code.startsWith('Arrow') || checkKeys[event.code])) {
    event.preventDefault()
    keys.add(event.code)
  }
})
window.addEventListener('keyup', event => keys.delete(event.code))
window.addEventListener('blur', () => { if (mode === 'drive') show('paused') })
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'drive') show('paused') })
new ResizeObserver(() => { dirty = true }).observe(document.querySelector('canvas')!)
el('mirror-quality').addEventListener('change', () => { dirty = true })

function frame(time: number) {
  const elapsed = last ? Math.min((time - last) / 1000, 0.15) : 0
  if (mode === 'drive') {
    accumulator += elapsed
    const input: Input = {
      gas: keys.has('ArrowUp'), brake: keys.has('ArrowDown'),
      look: 0,
    }
    // The most recently pressed observation key wins while it is held.
    for (const key of keys) {
      if (checkKeys[key] || key === 'ArrowLeft' || key === 'ArrowRight') {
        input.check = checkKeys[key]
        input.look = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0
      }
    }
    while (accumulator >= 1 / HZ && state.outcome === 'driving') {
      recording.inputs.push(input)
      state = step(state, input)
      accumulator -= 1 / HZ
    }
    speed.textContent = String(Math.round(state.speed * 3.6))
    dirty = true
    if (state.outcome !== 'driving') show('result')
  } else if (mode === 'replay') review.advance(elapsed)
  last = time
  if (dirty && render) {
    if (mode === 'replay') {
      cockpit.hidden = instrument.hidden = review.camera !== 'driver'
      speed.textContent = String(Math.round(review.state.speed * 3.6))
      render(review.state, review.camera, true)
    } else {
      render(state, mode === 'ready' ? 'overview' : mode === 'result' ? 'above' : 'driver')
    }
    dirty = false
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
