import type { Session } from '../sim/replay'

export type EventSound = 'collision' | 'parking-brake-on' | 'parking-brake-off' | 'gear' | 'wiper' | 'train-horn' | 'tram-bell'

const tramRange = 35

/** One-shot sounds for what changed between two consecutive frames of the same drive. */
export function eventSounds(previous: Session | undefined, state: Session): EventSound[] {
  if (!previous || previous.world !== state.world || state.tick <= previous.tick || state.tick - previous.tick > 10) return []
  const sounds: EventSound[] = []
  if (state.outcome === 'collision' && previous.outcome !== 'collision') sounds.push('collision')
  if (!!state.parkingBrake !== !!previous.parkingBrake) sounds.push(state.parkingBrake ? 'parking-brake-on' : 'parking-brake-off')
  if ('gear' in state && 'gear' in previous && state.gear !== previous.gear) sounds.push('gear')
  const rain = 'rain' in state ? state.rain : undefined
  const before = 'rain' in previous ? previous.rain : undefined
  if (rain && rain.cycleStart !== null && rain.cycleStart !== before?.cycleStart) sounds.push('wiper')
  if (state.world === 'railway' && previous.world === 'railway' && state.train && !previous.train) sounds.push('train-horn')
  if (state.world === 'street' && previous.world === 'street' && state.tram && previous.tram
    && Math.abs(state.tram.x - state.x) < tramRange && Math.abs(previous.tram.x - previous.x) >= tramRange) sounds.push('tram-bell')
  return sounds
}
