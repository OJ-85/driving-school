import type { LessonLanguage } from '../content/lesson-translations'
import type { Session } from '../sim/replay'

export type SirenDirection = 'ahead' | 'behind' | 'left' | 'right'
const copy = {
  fi: { route: 'Ohje', instructor: 'Opettaja', siren: 'Hälytysajoneuvo', ahead: 'edessä', behind: 'takana', left: 'vasemmalla', right: 'oikealla' },
  sv: { route: 'Anvisning', instructor: 'Lärare', siren: 'Utryckningsfordon', ahead: 'framför', behind: 'bakom', left: 'till vänster', right: 'till höger' },
  en: { route: 'Guidance', instructor: 'Instructor', siren: 'Emergency vehicle', ahead: 'ahead', behind: 'behind', left: 'on the left', right: 'on the right' },
} satisfies Record<LessonLanguage, Record<string, string>>
const arrows: Record<SirenDirection, string> = { ahead: '↑', behind: '↓', left: '←', right: '→' }

/** Where a siren is relative to the driver, from the same geometry the siren audio pans with. */
export function sirenDirection(state: Session): SirenDirection | undefined {
  if (state.world !== 'street' && state.world !== 'lane-change') return
  const actor = state.world === 'street' ? state.traffic.find(a => a.ambulance) : state.rearAmbulance
  if (!actor) return
  const dx = actor.x - state.x, dz = actor.z - state.z, distance = Math.hypot(dx, dz)
  if (distance >= 100) return
  const ahead = dx * Math.sin(state.heading) - dz * Math.cos(state.heading)
  const side = dx * Math.cos(state.heading) + dz * Math.sin(state.heading)
  if (Math.abs(side) > Math.abs(ahead) * 0.6) return side < 0 ? 'left' : 'right'
  return ahead < 0 ? 'behind' : 'ahead'
}

/**
 * A caption strip near the road for spoken route and instructor cues. The side panel keeps
 * the accessible live text, so the strip is hidden from screen readers to avoid repeats.
 */
export function createRoadCaptions(enabled: () => boolean) {
  const strip = document.getElementById('road-caption')!
  const speakerTag = strip.querySelector<HTMLElement>('.speaker')!
  const line = strip.querySelector<HTMLElement>('.caption-text')!
  const siren = document.getElementById('siren-direction')!
  let shown = '', until = 0
  return {
    say(speaker: 'route' | 'instructor', text: string, tick: number, language: LessonLanguage, hz: number) {
      const key = speaker + text
      if (!text || key === shown) return
      shown = key
      until = tick + 6 * hz
      speakerTag.textContent = copy[language][speaker]
      line.textContent = text
      strip.lang = language
    },
    render(state: Session | undefined, language: LessonLanguage) {
      const on = enabled() && !!state
      strip.hidden = !on || !state || state.tick > until || !line.textContent
      const direction = on && state ? sirenDirection(state) : undefined
      siren.hidden = !direction
      if (direction) {
        siren.textContent = `${arrows[direction]} ${copy[language].siren} ${copy[language][direction]}`
        siren.lang = language
      }
    },
    reset() { shown = ''; until = 0; strip.hidden = siren.hidden = true },
  }
}
