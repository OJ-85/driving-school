import './style.css'
import { HZ, scenario, start, step, type Input } from './sim/intersection'
import { createStreet } from './view/street'

type Mode = 'ready' | 'drive' | 'paused' | 'result'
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
  el('controls').hidden = next === 'result'
  cockpit.hidden = instrument.hidden = !driving
  const content = {
    ready: ['Risteysharjoitus', scenario.title, 'Aja Koivukatua suoraan risteyksen yli. Tarkkaile sivukatuja ja sovita nopeutesi tilanteeseen.', 'Aloita harjoitus'],
    drive: ['Harjoitus käynnissä', 'Koivukatu', 'Jatka suoraan risteyksen yli. Voit tarkkailla sivukatuja pitämällä vasenta tai oikeaa nuolta painettuna.', 'Pidä tauko'],
    paused: ['Harjoitus tauolla', 'Tauko', 'Jatka samasta kohdasta, kun olet valmis.', 'Jatka ajoa'],
    result: ['Ajopalaute', state.outcome === 'collision' ? 'Törmäys risteyksessä' : state.outcome === 'timeout' ? 'Aika päättyi' : 'Risteys ylitetty',
      state.eventTick !== null ? 'Ajolinjasi risteytyi oikealta tulleen auton kanssa.' : state.outcome === 'finished' ? 'Ylitit risteyksen häiritsemättä oikealta tullutta autoa.' : 'Et ehtinyt risteyksen yli harjoituksen aikana.', 'Yritä uudelleen'],
  }[next]
  for (const [i, id] of ['stage', 'title', 'description', 'primary'].entries()) el(id).textContent = content[i]
}

primary.addEventListener('click', () => {
  if (mode === 'drive') show('paused')
  else {
    if (mode !== 'paused') state = start()
    show('drive')
  }
})
window.addEventListener('keydown', event => {
  if (event.code === 'Escape' && (mode === 'drive' || mode === 'paused')) {
    if (!event.repeat) show(mode === 'drive' ? 'paused' : 'drive')
  } else if (mode === 'drive' && event.code.startsWith('Arrow')) {
    event.preventDefault()
    keys.add(event.code)
  }
})
window.addEventListener('keyup', event => keys.delete(event.code))
window.addEventListener('blur', () => { if (mode === 'drive') show('paused') })
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'drive') show('paused') })
new ResizeObserver(() => { dirty = true }).observe(document.querySelector('canvas')!)

function frame(time: number) {
  if (mode === 'drive') {
    accumulator += last ? Math.min((time - last) / 1000, 0.15) : 0
    const input: Input = {
      gas: keys.has('ArrowUp'), brake: keys.has('ArrowDown'),
      look: keys.has('ArrowRight') ? 1 : keys.has('ArrowLeft') ? -1 : 0,
    }
    while (accumulator >= 1 / HZ && state.outcome === 'driving') {
      state = step(state, input)
      accumulator -= 1 / HZ
    }
    speed.textContent = String(Math.round(state.speed * 3.6))
    dirty = true
    if (state.outcome !== 'driving') show('result')
  }
  last = time
  if (dirty && render) {
    render(state, mode === 'ready' ? 'overview' : mode === 'result' ? 'above' : 'driver')
    dirty = false
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
