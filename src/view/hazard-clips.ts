import { clipFrames, clipPassKey, clipResult, hazardClips } from '../learning/hazard-clips'
import { readProgress, savePassedTask } from '../learning/progress'
import { prepareCollisions } from '../sim/collisions'
import { needsCollisionEngine, supportedReplayVersion, type Session } from '../sim/replay'
import type { SirenPlayback } from './drive-audio'
import { HZ } from '../sim/vehicle'

const el = (id: string) => document.getElementById(id)!
const seconds = (frame: number) => (frame/HZ).toLocaleString('fi',{minimumFractionDigits:1,maximumFractionDigits:1}) + ' s'

export function createHazardClips(redraw: () => void, restore: () => void, reactionKey: () => string, audio: SirenPlayback) {
  const panel = el('clip-panel')
  const select = el('clip-select') as HTMLSelectElement
  const seek = el('clip-seek') as HTMLInputElement
  const start = el('clip-start') as HTMLButtonElement
  const react = el('clip-react') as HTMLButtonElement
  const pause = el('clip-pause'), status = el('clip-status')
  const instructions = el('clip-instructions'), defaultInstructions = instructions.textContent
  const passed = new Set<string>()
  let selected = hazardClips[0]
  let frames: Session[] = []
  let phase: 'loading'|'unavailable'|'ready'|'playing'|'paused'|'result' = 'ready'
  let position = 0, generation = 0
  let response: number | null = null

  function progress() {
    let count = 0
    for (const [i,clip] of hazardClips.entries()) {
      const completed = passed.has(clipPassKey(clip))
      if (completed) count++
      select.options[i].text = clip.title + (completed ? ' · Suoritettu' : '')
    }
    el('clip-progress').textContent = 'Ajoissa havaitut tilanteet · ' + count + '/' + hazardClips.length
  }
  select.replaceChildren(...hazardClips.map(clip => new Option(clip.title,clip.id)))
  function buttons() {
    const running = phase === 'playing' || phase === 'paused'
    select.disabled = running
    start.hidden = running
    start.disabled = phase === 'loading'
    start.textContent = phase === 'result' ? 'Harjoittele uudelleen' : phase === 'unavailable' ? 'Yritä latausta uudelleen' : 'Käynnistä klippi'
    react.hidden = pause.hidden = !running
    react.disabled = phase !== 'playing' || response !== null
    react.textContent = 'Havaitsin vaaran (' + reactionKey() + ')'
    pause.textContent = phase === 'paused' ? 'Jatka klippiä' : 'Tauko'
    el('clip-feedback').hidden = phase !== 'result'
    el('clip-instructions').hidden = phase === 'result'
  }
  async function load() {
    const request = ++generation
    selected = hazardClips[select.selectedIndex]
    instructions.textContent = selected.cue ? selected.cue + ' Ensimmäinen painallus tallentuu.' : defaultInstructions
    el('clip-cue').textContent = selected.cue ? 'Näytä havaintohetki' : 'Näytä vaaran alku'
    position = 0
    response = null
    frames = []
    phase = 'loading'
    document.body.classList.add('clip-loading')
    status.textContent = 'Ladataan klippiä…'
    buttons()
    try {
      if (supportedReplayVersion(selected.version) && needsCollisionEngine(selected.version)) await prepareCollisions()
      if (request !== generation) return
      frames = clipFrames(selected)
      phase = 'ready'
      seek.max = String(frames.length-1)
      status.textContent = 'Kesto ' + seconds(frames.length-1)
      document.body.classList.remove('clip-loading')
      redraw()
    } catch {
      if (request !== generation) return
      phase = 'unavailable'
      status.textContent = 'Klipin avaaminen epäonnistui.'
    }
    buttons()
  }
  select.addEventListener('change',load)
  el('open-clips').addEventListener('click',() => {
    panel.hidden = false
    el('drive-panel').hidden = true
    document.body.classList.add('clips-open')
    progress()
    void readProgress().then(stored => {
      for (const key of stored) passed.add(key)
      progress()
    }).catch(() => { el('clip-storage').hidden = false })
    void load()
    select.focus()
  })
  el('clip-leave').addEventListener('click',() => {
    generation++
    audio.siren()
    panel.hidden = true
    frames = []
    el('drive-panel').hidden = false
    document.body.classList.remove('clips-open','clip-loading')
    restore()
    el('open-clips').focus()
  })
  function move(frame: number) {
    position = frame
    seek.value = String(Math.floor(frame))
    seek.setAttribute('aria-valuetext',seconds(frame))
    el('clip-time').textContent = seconds(frame) + ' / ' + seconds(frames.length-1)
    redraw()
  }
  function finish() {
    phase = 'result'
    audio.siren()
    move(frames.length-1)
    const result = clipResult(selected,response)
    const message = {timely:'Havaitsit vaaran ajoissa',early:'Havainto ennen vaaran kehittymistä',
      late:'Havainto tuli myöhään',missed:'Havainto jäi tekemättä'}
    el('clip-result').textContent = selected.cue && result === 'early' ? 'Havainto ennen pyydettyä hetkeä' : message[result]
    el('clip-explanation').textContent = selected.explanation
    const source = el('clip-source') as HTMLAnchorElement
    source.href = selected.url
    source.textContent = selected.source
    const onset = selected.onset-selected.start
    status.textContent = (selected.cue ? 'Havaintohetki ' : 'Vaaran alku ') + seconds(onset) + (response === null ? '.' : ' · Oma havainto ' + seconds(response) + '.')
    el('clip-response').hidden = response === null
    if (result === 'timely') {
      const key = clipPassKey(selected)
      passed.add(key)
      progress()
      void savePassedTask(key).catch(() => { el('clip-storage').hidden = false })
    }
    buttons()
    el('clip-result').focus()
  }
  start.addEventListener('click',() => {
    if (phase === 'unavailable') { void load(); return }
    if (!frames.length) return
    response = null
    move(0)
    audio.activateSiren(frames[0])
    phase = 'playing'
    status.textContent = 'Klippi käynnissä'
    buttons()
    react.focus()
  })
  function mark() {
    if (phase !== 'playing' || response !== null) return
    response = Math.floor(position)
    status.textContent = 'Havainto kirjattu · ' + seconds(response)
    buttons()
    pause.focus()
  }
  react.addEventListener('click',mark)
  function pausePlayback() {
    if (panel.hidden || phase !== 'playing') return
    phase = 'paused'
    audio.siren()
    status.textContent = 'Klippi tauolla'
    buttons()
    pause.focus()
  }
  function toggle() {
    if (phase === 'playing') pausePlayback()
    else if (phase === 'paused') {
      audio.activateSiren(frames[Math.floor(position)])
      phase = 'playing'
      status.textContent = response === null ? 'Klippi käynnissä' : 'Havainto kirjattu · ' + seconds(response)
      buttons()
      if (response === null) react.focus()
    }
  }
  pause.addEventListener('click',toggle)
  window.addEventListener('blur',pausePlayback)
  document.addEventListener('visibilitychange',() => { if (document.hidden) pausePlayback() })
  seek.addEventListener('input',() => move(seek.valueAsNumber))
  el('clip-cue').addEventListener('click',() => move(selected.onset-selected.start))
  el('clip-response').addEventListener('click',() => { if (response !== null) move(response) })
  return {
    get active() { return !panel.hidden },
    get running() { return phase === 'playing' || phase === 'paused' },
    get frame() { return frames[Math.floor(position)] },
    get version() { return selected.version },
    mark, toggle,
    advance(elapsed: number) {
      if (phase !== 'playing') return
      const next = position + elapsed*HZ
      if (next >= frames.length-1) finish()
      else {
        const changed = Math.floor(next) !== Math.floor(position)
        position = next
        audio.siren(frames[Math.floor(position)])
        if (changed) redraw()
      }
    },
  }
}
