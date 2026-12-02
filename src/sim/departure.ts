import departure from '../content/curb-departure.json'
import { gazeTarget } from './observation'
import { HZ, bodyPoint, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Pose, type Vehicle } from './vehicle'

export { departure }
export type DepartureRule = keyof typeof departure.rules
export interface DepartureState extends DriveFrame, Vehicle, Indicators {
  world: 'departure'
  trafficZ: number
  trafficSpeed: number
  mirrorChecked: boolean
  shoulderChecked: boolean
  movingSince: number | null
  events: ReadonlyArray<{ tick: number, rule: DepartureRule }>
  exit: 'kerb' | 'wrong-lane' | null
}

export function startDeparture(): DepartureState {
  return {
    world: 'departure', ...departure.spawn, heading: 0, speed: 0, tick: 0, gaze: 'forward',
    gear: 'D', steering: 0, pedal: 0, brake: 0, signal: 'off', cancellationArmed: false,
    trafficZ: departure.traffic.z, trafficSpeed: departure.traffic.speed, mirrorChecked: false, shoulderChecked: false,
    movingSince: null, events: [], exit: null, eventTick: null, outcome: 'driving',
  }
}

function roadExit(pose: Pose): DepartureState['exit'] {
  const { roadEdge, outerEdge, nearZ, farZ } = departure.bay
  for (const x of [-0.9, 0.9]) for (const z of [-2.2, 2.2]) {
    const corner = bodyPoint(pose, x, z)
    if (corner.x < 0) return 'wrong-lane'
    const limit = corner.z >= nearZ && corner.z <= farZ ? outerEdge : roadEdge
    if (corner.x > limit) return 'kerb'
  }
  return null
}

// Separating axes of the two car bodies. The approaching car is aligned with the lane.
function overlapsCar(pose: Pose, trafficZ: number) {
  const c = Math.cos(pose.heading), s = Math.sin(pose.heading)
  const dx = departure.traffic.x - pose.x, dz = trafficZ - pose.z
  const width = 0.9 + 0.9 * Math.abs(c) + 2.2 * Math.abs(s)
  const length = 2.2 + 0.9 * Math.abs(s) + 2.2 * Math.abs(c)
  return Math.abs(dx) < width && Math.abs(dz) < length &&
    Math.abs(dx * c + dz * s) < width && Math.abs(-dx * s + dz * c) < length
}

export function stepDeparture(prev: DepartureState, input: Input): DepartureState {
  if (prev.outcome !== 'driving') return prev
  const tick = prev.tick + 1
  const car = moveVehicle(prev, input)
  const gaze = gazeTarget(input)
  const halfX = 0.9 * Math.abs(Math.cos(car.heading)) + 2.2 * Math.abs(Math.sin(car.heading))
  const halfZ = 2.2 * Math.abs(Math.cos(car.heading)) + 0.9 * Math.abs(Math.sin(car.heading))
  const inLane = car.x + halfX <= departure.bay.roadEdge && car.x - halfX >= 0
  const aligned = Math.cos(car.heading) >= Math.cos(0.15)
  const lights = indicators(prev, input.signal, car.steering, inLane && aligned)
  let events = prev.events
  function record(rule: DepartureRule) {
    if (!events.some(event => event.rule === rule)) events = [...events, { tick, rule }]
  }
  const movingSince = prev.movingSince ?? (Math.abs(car.speed) > 0.05 ? tick : null)
  const mirrorChecked = prev.mirrorChecked || (movingSince === null && (gaze === 'mirror-left' || gaze === 'mirror-center'))
  const shoulderChecked = prev.shoulderChecked || (movingSince === null && gaze === 'shoulder-left')
  if (movingSince === tick) {
    if (!mirrorChecked) record('mirror')
    if (!shoulderChecked) record('shoulder')
    if (prev.signal !== 'left' || lights.signal !== 'left') record('signal')
  }
  if (prev.movingSince !== null && !(inLane && aligned) && prev.signal === 'left' && lights.signal !== 'left') record('earlyCancel')

  const gap = prev.trafficZ - car.z - halfZ - 2.2
  const closingSpeed = prev.trafficSpeed - car.speed * Math.cos(car.heading)
  const inTrafficPath = car.x - halfX < departure.traffic.x + 0.9 && car.x + halfX > departure.traffic.x - 0.9
  const mustBrake = inTrafficPath && gap >= 0 && closingSpeed > 0 && gap <= closingSpeed ** 2 / 10 + closingSpeed * 0.6
  const trafficSpeed = mustBrake ? Math.max(0, prev.trafficSpeed - 5 / HZ) : Math.min(departure.traffic.speed, prev.trafficSpeed + 2 / HZ)
  const trafficZ = prev.trafficZ - trafficSpeed / HZ
  if (mustBrake) record('traffic')
  const collision = overlapsCar(car, trafficZ)
  if (collision) record('collision')
  const exit = roadExit(car)
  let outcome: DepartureState['outcome'] = 'driving'
  if (collision || exit === 'kerb') outcome = 'collision'
  else if (exit) outcome = 'off-route'
  else if (car.speed > 0 && inLane && aligned && car.z <= departure.spawn.z - 7) outcome = 'finished'
  else if (tick >= HZ * departure.timeLimitSeconds) outcome = 'timeout'
  return {
    world: 'departure', ...car, ...lights, tick, gaze, mirrorChecked, shoulderChecked, movingSince, events,
    trafficZ, trafficSpeed, outcome, exit, eventTick: events[0]?.tick ?? (exit ? tick : null),
  }
}
