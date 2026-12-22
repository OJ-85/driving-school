import { departureRoad, type FileVariant } from '../content/road-scenarios'
import departure from '../content/curb-departure.json'
import type { Recording } from './replay'
import { trackClosePass, type PassSample } from './close-pass'
import { pavementContact, roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, bodyPoint, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Pose, type Vehicle } from './vehicle'

export { departure }
export type DepartureRule = keyof typeof departure.rules
export interface DepartureState extends DriveFrame, Vehicle, Indicators {
  world: 'departure'
  scenarioId: string
  trafficX: number
  trafficCruise: number
  trafficZ: number
  trafficSpeed: number
  trafficBraking: boolean
  mirrorChecked: boolean
  shoulderChecked: boolean
  movingSince: number | null
  // First corrections after rolling are useful for coaching and replay only.
  lateChecks?: Partial<Record<'mirror' | 'shoulder' | 'signal',number>>
  pendingPass?: PassSample
  events: ReadonlyArray<{ tick: number, rule: DepartureRule, closePass?:PassSample['closePass'] }>
  exit: 'kerb' | 'wrong-lane' | null
}

export function startDeparture(variant: FileVariant<typeof departure> = departure.scenarios.standard): DepartureState {
  const [actor] = variant.traffic
  return {
    world: 'departure', scenarioId: variant.id, ...departure.spawn, heading: 0, tick: 0, gaze: 'forward',
    gear: 'D', steering: 0, pedal: 0, brake: 0, signal: 'off', cancellationArmed: false,
    trafficX: actor.x, trafficCruise: actor.speed, trafficZ: actor.z, trafficSpeed: actor.speed, trafficBraking: false, mirrorChecked: false, shoulderChecked: false,
    movingSince: null, events: [], exit: null, eventTick: null, outcome: 'driving',
  }
}

const touchesPavement = pavementContact(departureRoad.pavements)
// Versions 1–4 measured the four corners against the original Koivukatu bay.
const originalBounds = { centerX:0, roadEdge:4.1, outerEdge:6.7, nearZ:12, farZ:39 }
const bounds = { centerX:departureRoad.lane.to.x, roadEdge:departureRoad.roadEdge,
  outerEdge:departureRoad.outerEdge, nearZ:departure.map.bay.nearZ, farZ:departure.map.bay.farZ }

function roadExit(pose: Pose, limits: typeof bounds, usePavement: boolean): DepartureState['exit'] {
  if (usePavement && touchesPavement(pose)) return 'kerb'
  const { roadEdge, outerEdge, nearZ, farZ, centerX } = limits
  for (const x of [-0.9, 0.9]) for (const z of [-2.2, 2.2]) {
    const corner = bodyPoint(pose, x, z)
    if (corner.x < centerX) return 'wrong-lane'
    const limit = corner.z >= nearZ && corner.z <= farZ ? outerEdge : roadEdge
    if (corner.x > limit) return 'kerb'
  }
  return null
}

function halfLengthAlongRoad(heading:number) {
  return 2.2 * Math.abs(Math.cos(heading)) + 0.9 * Math.abs(Math.sin(heading))
}

export function departureTrafficPosition(state:DepartureState) {
  const extent = halfLengthAlongRoad(state.heading) + 2.2
  const offset = state.trafficZ - state.z
  return offset > extent ? 'behind' : offset < -extent ? 'ahead' : 'alongside'
}

// Coaching only. Allow four seconds for a merge at practice pace. A distant
// or slower car in an edited exercise need not arrive during the manoeuvre.
export function departureConflict(state:DepartureState) {
  const position = departureTrafficPosition(state)
  if (position !== 'behind') return position === 'alongside'
  const gap = state.trafficZ - state.z - halfLengthAlongRoad(state.heading) - 2.2
  const closing = state.trafficCruise - state.speed * Math.cos(state.heading)
  return gap <= closing * 4
}

function halfWidthAcrossRoad(heading:number) {
  return 0.9 * Math.abs(Math.cos(heading)) + 2.2 * Math.abs(Math.sin(heading))
}

export function besideTrafficPath(state:DepartureState) {
  return state.x - halfWidthAcrossRoad(state.heading) >= state.trafficX + 0.9
}

export function departureCheck(gaze:DepartureState['gaze']) {
  if(gaze==='mirror-left' || gaze==='mirror-center') return 'mirror'
  if(gaze==='shoulder-left') return 'shoulder'
}

// Look ahead along the current heading and let the steering return to
// centre before asking for a correction in the other direction.
export function departureSteering(s:DepartureState) {
  const projectedX = s.x + 0.2 * s.speed * Math.sin(s.heading)
  const desired = Math.max(-0.3, Math.min(0.3, (s.trafficX - projectedX) * 0.24))
  return s.heading > desired + 0.11 ? -1 : s.heading < desired - 0.11 ? 1 : 0
}

export function stepDeparture(prev: DepartureState, input: Input, version: Recording['version'] = 42): DepartureState {
  if (prev.outcome !== 'driving') return prev
  const tick = prev.tick + 1
  const car = moveVehicle(prev, input)
  const gaze = gazeTarget(input)
  const halfX = halfWidthAcrossRoad(car.heading)
  const halfZ = halfLengthAlongRoad(car.heading)
  const limits = version >= 5 ? bounds : originalBounds
  const inLane = car.x + halfX <= limits.roadEdge && car.x - halfX >= limits.centerX
  const aligned = Math.cos(car.heading) >= Math.cos(0.15)
  const lights = indicators(prev, input.signal, car.steering, inLane && aligned)
  let events = prev.events
  function record(rule: DepartureRule) {
    if (!events.some(event => event.rule === rule)) events = [...events, { tick, rule }]
  }
  const movingSince = prev.movingSince ?? (Math.abs(car.speed) > 0.05 ? tick : null)
  const check = departureCheck(gaze)
  const mirrorChecked = prev.mirrorChecked || (movingSince === null && check === 'mirror')
  const shoulderChecked = prev.shoulderChecked || (movingSince === null && check === 'shoulder')
  if (movingSince === tick) {
    if (!mirrorChecked) record('mirror')
    if (!shoulderChecked) record('shoulder')
    if (prev.signal !== 'left' || lights.signal !== 'left') record('signal')
  }
  if (prev.movingSince !== null && !(inLane && aligned) && prev.signal === 'left' && lights.signal !== 'left') record('earlyCancel')

  const gap = prev.trafficZ - car.z - halfZ - 2.2
  const closingSpeed = prev.trafficSpeed - car.speed * Math.cos(car.heading)
  const inTrafficPath = car.x - halfX < prev.trafficX + 0.9 && car.x + halfX > prev.trafficX - 0.9
  const mustBrake = inTrafficPath && gap >= 0 && closingSpeed > 0 && gap <= closingSpeed ** 2 / 10 + closingSpeed * 0.6
  const trafficSpeed = mustBrake ? Math.max(0, prev.trafficSpeed - 5 / HZ) : Math.min(prev.trafficCruise, prev.trafficSpeed + 2 / HZ)
  const trafficZ = prev.trafficZ - trafficSpeed / HZ
  if (mustBrake) record('traffic')
  const collision = roadUserContact(car, prev.trafficX, trafficZ, 'car', version === 1 ? 1 : 2)
  if (collision) record('collision')
  const exit = roadExit(car, limits, version >= 5)
  let outcome: DepartureState['outcome'] = 'driving'
  if (collision || exit === 'kerb') outcome = 'collision'
  else if (exit) outcome = 'off-route'
  else if (car.speed > 0 && inLane && aligned && car.z <= departure.triggers.finishZ) outcome = 'finished'
  else if (tick >= HZ * departure.triggers.timeLimitSeconds) outcome = 'timeout'
  const next:DepartureState = {
    ...prev, ...car, ...lights, tick, gaze, mirrorChecked, shoulderChecked, movingSince, events,
    trafficZ, trafficSpeed, trafficBraking: mustBrake, outcome, exit, eventTick: events[0]?.tick ?? (exit ? tick : null),
  }
  if (movingSince !== null) {
    if (check && !(check === 'mirror' ? mirrorChecked : shoulderChecked) && !prev.lateChecks?.[check])
      next.lateChecks = {...next.lateChecks,[check]:tick}
    if (lights.signal === 'left' && !prev.lateChecks?.signal && events.some(event=>event.rule === 'signal'))
      next.lateChecks = {...next.lateChecks,signal:tick}
  }
  if (version>=42 && movingSince!==null) {
    const other={x:prev.trafficX,z:trafficZ,heading:0}
    const pass=collision ? {} : trackClosePass(prev.pendingPass,car,other,'car',departureRoad.lane.street.name,tick,outcome!=='driving',trafficSpeed)
    if (pass.active) next.pendingPass=pass.active
    else delete next.pendingPass
    if (pass.completed) {
      const event={tick:pass.completed.tick,rule:'nearMiss' as const,closePass:pass.completed.closePass}
      next.events=[...events,event].sort((a,b)=>a.tick-b.tick)
      next.eventTick=next.events[0].tick
    }
  }
  return next
}
