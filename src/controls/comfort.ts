import type { LessonLanguage } from '../content/lesson-translations'
import { preferenceKeys } from './storage-keys'

export type Comfort = { fov: number, deadZone: number, reducedMotion: boolean, captions: boolean, latchPedals: boolean, gameSpeed: number }
export const fovRange = { min: 55, max: 90 } as const
export const gameSpeeds = [1, 0.75, 0.5]
export const deadZoneRange = { min: 0.04, max: 0.3 } as const

function systemReducedMotion() {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}
export function defaultComfort(): Comfort {
  return { fov: 69, deadZone: 0.12, reducedMotion: systemReducedMotion(), captions: true, latchPedals: false, gameSpeed: 1 }
}
const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback

export function readComfort(raw: string | null): Comfort {
  const base = defaultComfort()
  try {
    const saved = JSON.parse(raw ?? 'null')
    if (saved?.version !== 1) return base
    return {
      fov: Math.round(clamp(saved.fov, fovRange.min, fovRange.max, base.fov)),
      deadZone: clamp(saved.deadZone, deadZoneRange.min, deadZoneRange.max, base.deadZone),
      reducedMotion: typeof saved.reducedMotion === 'boolean' ? saved.reducedMotion : base.reducedMotion,
      captions: typeof saved.captions === 'boolean' ? saved.captions : base.captions,
      latchPedals: typeof saved.latchPedals === 'boolean' ? saved.latchPedals : base.latchPedals,
      gameSpeed: gameSpeeds.includes(saved.gameSpeed) ? saved.gameSpeed : base.gameSpeed,
    }
  } catch { return base }
}

/** Live comfort settings read by the camera and the gamepad every frame. */
export const comfort: Comfort = (() => {
  try { return readComfort(localStorage.getItem(preferenceKeys.comfort)) } catch { return defaultComfort() }
})()

/** Eases the driver's head turn so a glance takes about 120 ms instead of one frame. */
export function easeTurn(current: number | undefined, target: number, elapsedMs: number, instant: boolean) {
  if (instant || current === undefined || elapsedMs <= 0 || elapsedMs > 500) return target
  const next = current + (target - current) * (1 - Math.exp(-elapsedMs / 40))
  return Math.abs(target - next) < 0.002 ? target : next
}

export function stickValue(value = 0, deadZone = comfort.deadZone) {
  const magnitude = Math.abs(value)
  return magnitude <= deadZone ? 0 : Math.sign(value) * Math.min(1, (magnitude - deadZone) / (1 - deadZone))
}

const text = {
  fi: { title: 'Liike ja mukavuus', fov: 'Näkökentän leveys', motion: 'Vähennä liikettä (katse kääntyy heti, ei liu’u)', deadZone: 'Peliohjaimen sauvan kuollut alue', captions: 'Tekstitys tienäkymässä (reittiohjeet, opettaja ja hälytysajoneuvon suunta)', motor: 'Motoriikka', latch: 'Kaasu ja jarru painalluksella päälle ja pois (ei tarvitse pitää pohjassa)', speed: 'Pelin nopeus', speed1: 'Normaali', speed75: '75 %', speed50: '50 %', saved: 'Asetus tallennettu.', session: 'Asetus on voimassa vain tämän istunnon ajan.' },
  sv: { title: 'Rörelse och komfort', fov: 'Synfältets bredd', motion: 'Minska rörelse (blicken vänds direkt utan att glida)', deadZone: 'Spelkontrollens dödzon', captions: 'Textning i vägvyn (vägbeskrivning, lärare och utryckningsfordonets riktning)', motor: 'Motorik', latch: 'Gas och broms slås på och av med ett tryck (behöver inte hållas ned)', speed: 'Spelhastighet', speed1: 'Normal', speed75: '75 %', speed50: '50 %', saved: 'Inställningen har sparats.', session: 'Inställningen gäller bara under den här sessionen.' },
  en: { title: 'Motion and comfort', fov: 'Field of view', motion: 'Reduce motion (head turns cut instead of panning)', deadZone: 'Gamepad stick dead zone', captions: 'Captions over the road (directions, instructor and emergency vehicle direction)', motor: 'Motor control', latch: 'Gas and brake switch on and off with one press (no need to hold)', speed: 'Game speed', speed1: 'Normal', speed75: '75%', speed50: '50%', saved: 'Setting saved.', session: 'This setting lasts only for this session.' },
} satisfies Record<LessonLanguage, Record<string, string>>

export function createComfortSettings(onChange: () => void) {
  const fov = document.getElementById('comfort-fov') as HTMLInputElement
  const fovValue = document.getElementById('comfort-fov-value')!
  const deadZone = document.getElementById('comfort-dead-zone') as HTMLInputElement
  const deadZoneValue = document.getElementById('comfort-dead-zone-value')!
  const motion = document.getElementById('comfort-motion') as HTMLInputElement
  const captions = document.getElementById('road-captions') as HTMLInputElement
  const latch = document.getElementById('comfort-latch') as HTMLInputElement
  const speed = document.getElementById('comfort-speed') as HTMLSelectElement
  const status = document.getElementById('comfort-status')!
  const labels = Array.from(document.querySelectorAll<HTMLElement>('[data-comfort-text]'))
  let language: LessonLanguage = 'fi'
  function render() {
    fov.value = String(comfort.fov)
    fovValue.textContent = comfort.fov + '°'
    deadZone.value = String(Math.round(comfort.deadZone * 100))
    deadZoneValue.textContent = Math.round(comfort.deadZone * 100) + ' %'
    motion.checked = comfort.reducedMotion
    captions.checked = comfort.captions
    latch.checked = comfort.latchPedals
    speed.value = String(comfort.gameSpeed)
  }
  function save() {
    let message = text[language].saved
    try { localStorage.setItem(preferenceKeys.comfort, JSON.stringify({ version: 1, ...comfort })) }
    catch { message = text[language].session }
    status.textContent = message
    render()
    onChange()
  }
  fov.addEventListener('input', () => { comfort.fov = Math.round(clamp(Number(fov.value), fovRange.min, fovRange.max, 69)); save() })
  deadZone.addEventListener('input', () => { comfort.deadZone = clamp(Number(deadZone.value) / 100, deadZoneRange.min, deadZoneRange.max, 0.12); save() })
  motion.addEventListener('change', () => { comfort.reducedMotion = motion.checked; save() })
  captions.addEventListener('change', () => { comfort.captions = captions.checked; save() })
  latch.addEventListener('change', () => { comfort.latchPedals = latch.checked; save() })
  speed.addEventListener('change', () => { comfort.gameSpeed = Number(speed.value); save() })
  render()
  return {
    setLanguage(next: LessonLanguage) {
      language = next
      for (const item of labels) item.textContent = text[language][item.dataset.comfortText as keyof typeof text.fi]
      status.textContent = ''
    },
  }
}
