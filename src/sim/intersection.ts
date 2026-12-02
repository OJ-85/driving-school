import scenario from '../content/intersection.json'
import yieldRight from '../content/yield-right.json'
import { gazeTarget, type Check, type Gaze } from './observation'

export { scenario, yieldRight }
export const HZ = 60
const dt = 1 / HZ
// Both vehicles are 4.4 m long and 1.8 m wide.
const halfConflict = 2.2 + 0.9
const deceleration = 5

export interface Input {
  gas: boolean
  brake: boolean
  look: -1 | 0 | 1
  check?: Check
}
export const neutral: Input = { gas: false, brake: false, look: 0 }

export interface State {
  tick: number
  z: number
  speed: number
  pedal: number
  brake: number
  look: Input['look']
  gaze: Gaze
  trafficX: number
  trafficSpeed: number
  eventTick: number | null
  outcome: 'driving' | 'finished' | 'collision' | 'timeout'
}

export function start(seed = scenario.seed): State {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  return {
    tick: 0, z: scenario.player.z, speed: scenario.player.speed,
    pedal: 0, brake: 0, look: 0, gaze: 'forward',
    trafficX: scenario.traffic.x + sample * scenario.traffic.spawnSpread,
    trafficSpeed: scenario.traffic.speed, eventTick: null, outcome: 'driving',
  }
}

// Coordinates in metres. The player drives north (-z), cross traffic west (-x).
export function step(previous: State, input: Input): State {
  if (previous.outcome !== 'driving') return previous
  const tick = previous.tick + 1
  const pedal = previous.pedal + (Number(input.gas && !input.brake) - previous.pedal) * 0.065
  const brake = previous.brake + (Number(input.brake) - previous.brake) * 0.18
  const speed = Math.max(0, Math.min(12, previous.speed + (2.6 * pedal - 7.2 * brake - 0.45) * dt))
  const z = previous.z - speed * dt
  const inPath = Math.abs(z - scenario.traffic.z) < halfConflict
  const gap = previous.trafficX - scenario.player.x - halfConflict
  const stoppingDistance = previous.trafficSpeed ** 2 / (2 * deceleration)
  // Only react if the player still occupies the crossing when the other car arrives.
  const timeToClear = speed > 0 ? (z - scenario.traffic.z + halfConflict) / speed : Infinity
  const timeToArrive = previous.trafficSpeed > 0 ? gap / previous.trafficSpeed : Infinity
  const needsIntervention = gap <= stoppingDistance + 1.5 && timeToClear >= timeToArrive
  const mustBrake = inPath && gap >= 0 && (previous.eventTick !== null || needsIntervention)
  const trafficSpeed = mustBrake
    ? Math.max(0, previous.trafficSpeed - deceleration * dt)
    : Math.min(scenario.traffic.speed, previous.trafficSpeed + 2 * dt)
  const trafficX = previous.trafficX - trafficSpeed * dt
  const collision = inPath && Math.abs(trafficX - scenario.player.x) < halfConflict
  let outcome: State['outcome'] = 'driving'
  if (collision) outcome = 'collision'
  else if (z <= scenario.finishZ) outcome = 'finished'
  else if (tick >= HZ * scenario.timeLimitSeconds) outcome = 'timeout'
  return {
    tick, z, speed, pedal, brake, trafficX, trafficSpeed, look: input.look, gaze: gazeTarget(input), outcome,
    eventTick: previous.eventTick ?? (mustBrake || collision ? tick : null),
  }
}
