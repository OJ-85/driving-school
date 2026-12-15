import { HZ } from './vehicle'

export type Light = 'red' | 'red-amber' | 'green' | 'amber'

// The two streets alternate. Each change includes two seconds of all-red clearance.
const phaseLength = 14 * HZ
function aspect(tick: number, cycle: number): Light {
  if (tick < 8 * HZ) return 'green'
  if (tick < 11 * HZ) return 'amber'
  return tick >= cycle - HZ ? 'red-amber' : 'red'
}

export function junctionLights(tick: number, offsetSeconds: number) {
  const cycle = 2 * phaseLength
  const phase = (tick + offsetSeconds * HZ) % cycle
  return { cross: aspect(phase, cycle), player: aspect((phase + phaseLength) % cycle, cycle) }
}

export function protectedTurnLights(tick: number, offsetSeconds: number) {
  const cycle = 3 * phaseLength
  const phase = (tick + offsetSeconds * HZ) % cycle
  return { oncoming:aspect(phase, cycle), player:aspect((phase + 2 * phaseLength) % cycle, cycle),
    cross:aspect((phase + phaseLength) % cycle, cycle) }
}

export function speedAtSignal(speed: number, remaining: number, deceleration: number) {
  const brakeStep = deceleration / HZ
  const safeSpeed = Math.sqrt(brakeStep ** 2 + 2 * deceleration * remaining) - brakeStep
  return Math.min(speed, safeSpeed, remaining * HZ)
}

// Training model on dry pavement: one second to react, then 5 m/s² deceleration.
export function signalStoppingDistance(speed:number) {
  return speed + speed ** 2 / 10
}

// Decide at yellow onset so accelerating toward the line cannot create an exemption.
export function committedOnAmber(light: Light, prior: Light, committed: boolean, distance: number, speed: number) {
  if (light !== 'amber' || speed <= 0 || distance < 0) return false
  return prior === 'amber' ? committed : distance < signalStoppingDistance(speed)
}

export const lightLabels: Record<Light, string> = {
  red:'Punainen', 'red-amber':'Punainen ja keltainen', green:'Vihreä', amber:'Keltainen',
}
