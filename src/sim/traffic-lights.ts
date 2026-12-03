import { HZ } from './vehicle'

export type Light = 'red' | 'red-amber' | 'green' | 'amber'

// The two streets alternate. Each change includes two seconds of all-red clearance.
const halfCycle = 14 * HZ
function aspect(tick: number): Light {
  if (tick < 8 * HZ) return 'green'
  if (tick < 11 * HZ) return 'amber'
  return tick >= 2 * halfCycle - HZ ? 'red-amber' : 'red'
}

export function junctionLights(tick: number, offsetSeconds: number) {
  const phase = (tick + offsetSeconds * HZ) % (2 * halfCycle)
  return { cross: aspect(phase), player: aspect((phase + halfCycle) % (2 * halfCycle)) }
}

// Training model on dry pavement: one second to react, then 5 m/s² deceleration.
// Decide at yellow onset so accelerating toward the line cannot create an exemption.
export function committedOnAmber(light: Light, prior: Light, committed: boolean, distance: number, speed: number) {
  if (light !== 'amber' || speed <= 0 || distance < 0) return false
  return prior === 'amber' ? committed : distance < speed + speed ** 2 / 10
}

export const lightLabels: Record<Light, string> = {
  red:'Punainen', 'red-amber':'Punainen ja keltainen', green:'Vihreä', amber:'Keltainen',
}
