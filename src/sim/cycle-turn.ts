import cycleTurn from '../content/cycle-turn.json'
import { gazeTarget } from './observation'
import { bodyPoint, HZ, indicators, moveVehicle, overlapsRoadUser, type DriveFrame, type Indicators, type Input, type Pose, type Vehicle } from './vehicle'

export { cycleTurn }
type Rule = keyof typeof cycleTurn.rules
export interface CycleTurnState extends DriveFrame, Vehicle, Indicators {
  world: 'cycle-turn'
  cyclistZ: number
  cyclistSpeed: number
  cruise: number
  yielding: boolean
  turning: boolean
  mirrorChecked: boolean
  shoulderChecked: boolean
  events: { tick: number, rule: Rule }[]
}

export function startCycleTurn(seed: number): CycleTurnState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const cruise = cycleTurn.cyclistSpeed + sample * 0.6
  return {
    world: 'cycle-turn', ...cycleTurn.spawn, heading: 0, tick: 0, gaze: 'forward', gear: 'D',
    signal: 'off', cancellationArmed: false, steering: 0, pedal: 0, brake: 0, outcome: 'driving',
    cyclistZ: cycleTurn.cyclistStartZ + sample, cyclistSpeed: cruise, cruise, yielding: false, turning: false,
    mirrorChecked: false, shoulderChecked: false, eventTick: null, events: [],
  }
}

function insideRoute(pose: Pose) {
  for (const x of [-0.9, 0.9]) for (const z of [-2.2, 2.2]) {
    const p = bodyPoint(pose, x, z)
    if (p.z > 4.1 && (p.x < 0 || p.x > 4.1)) return false
    if (p.x > 4.1 && (p.z < 0 || p.z > 4.1)) return false
    if (p.x < -4.1 || p.z < -4.1 || p.z > cycleTurn.spawn.z + 8) return false
  }
  return true
}

export function stepCycleTurn(prev: CycleTurnState, input: Input): CycleTurnState {
  if (prev.outcome !== 'driving') return prev
  const tick = prev.tick + 1
  const car = moveVehicle(prev, input)
  const gaze = gazeTarget(input)
  const turning = prev.turning || car.heading > 0.12
  const mirrorChecked = prev.mirrorChecked || (!turning && gaze === 'mirror-right')
  const shoulderChecked = prev.shoulderChecked || (!turning && gaze === 'shoulder-right')
  const aligned = car.x > cycleTurn.trackX && Math.abs(car.heading - Math.PI / 2) < 0.17
  const lights = indicators(prev, input.signal, car.steering, aligned)
  let events = prev.events
  function record(rule: Rule) {
    if (!events.some(event => event.rule === rule)) events = [...events, { tick, rule }]
  }
  if (turning && !prev.turning) {
    if (!mirrorChecked) record('mirror')
    if (!shoulderChecked) record('shoulder')
  }
  if (turning && !aligned && (lights.signal !== 'right' || (!prev.turning && prev.signal !== 'right'))) record('signal')

  const sin = Math.sin(car.heading), cos = Math.cos(car.heading)
  const halfX = 0.9 * Math.abs(cos) + 2.2 * Math.abs(sin)
  const halfZ = 0.9 * Math.abs(sin) + 2.2 * Math.abs(cos)
  const { trackX } = cycleTurn
  const enteringTrack = Math.abs(car.x - trackX) <= halfX + 0.32
  const gap = prev.cyclistZ - 0.9 - (car.z + halfZ)
  const eastSpeed = car.speed * sin
  const clearTime = eastSpeed > 0 ? (trackX + 0.32 - car.x + halfX) / eastSpeed : Infinity
  const arrivalTime = prev.cyclistSpeed > 0 ? gap / prev.cyclistSpeed : Infinity
  const mustBrake = gap <= prev.cyclistSpeed ** 2 / 8 + 1 && arrivalTime <= clearTime + 0.25
  const yielding = enteringTrack && gap >= 0 && (prev.yielding || mustBrake)
  const cyclistSpeed = yielding ? Math.max(0, prev.cyclistSpeed - 4 / HZ) : Math.min(prev.cruise, prev.cyclistSpeed + 1.8 / HZ)
  const cyclistZ = prev.cyclistZ - cyclistSpeed / HZ
  if (yielding) record('yield')
  const contact = overlapsRoadUser(car, trackX, cyclistZ, 0.32, 0.9)
  const onRoute = insideRoute(car)
  if (contact) record('contact')
  if (!onRoute) record('route')
  const finished = car.x >= cycleTurn.finishX && aligned && car.speed > 0
  const outcome = contact ? 'collision' : !onRoute ? 'off-route' : finished ? 'finished' : tick >= 90 * HZ ? 'timeout' : 'driving'
  return {
    ...prev, ...car, ...lights, tick, gaze, turning, mirrorChecked, shoulderChecked, cyclistZ, cyclistSpeed,
    yielding, events, outcome, eventTick: events[0]?.tick ?? null,
  }
}
