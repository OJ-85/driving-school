import type { FileVariant } from '../content/road-scenarios'
import narrowStreet from '../content/narrow-street.json'
import { roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export { narrowStreet }
type Rule = keyof typeof narrowStreet.rules
export interface NarrowStreetState extends DriveFrame, Vehicle, Indicators {
  world: 'narrow-street'
  scenarioId: string
  oncomingX: number
  oncomingCruise: number
  oncomingZ: number
  oncomingSpeed: number
  braking: boolean
  movedOut: boolean
  returning: boolean
  outMirror: boolean
  outShoulder: boolean
  backMirror: boolean
  backShoulder: boolean
  events: { tick: number, rule: Rule, parkedIndex?: number }[]
}

const halfWidth = 0.9, halfLength = 2.2
const firstZ = narrowStreet.map.parkedZ[0], lastZ = narrowStreet.map.parkedZ[narrowStreet.map.parkedZ.length - 1]
export function startNarrowStreet(seed = narrowStreet.seed, variant: FileVariant<typeof narrowStreet> = narrowStreet.scenarios.standard): NarrowStreetState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const [actor] = variant.traffic
  return {
    world: 'narrow-street', scenarioId: variant.id, ...narrowStreet.spawn, heading: 0, tick: 0, gear: 'D', steering: 0, pedal: 0, brake: 0,
    oncomingX: actor.x, oncomingCruise: actor.speed,
    oncomingZ: actor.z - actor.spawnSpread * sample, oncomingSpeed: actor.speed, braking: false,
    gaze: 'forward', signal: 'off', cancellationArmed: false, movedOut: false, returning: false,
    outMirror: false, outShoulder: false, backMirror: false, backShoulder: false,
    events: [], eventTick: null, outcome: 'driving',
  }
}

export function behindParkedRow(s: NarrowStreetState) {
  const rear = s.z + halfLength * Math.abs(Math.cos(s.heading)) + halfWidth * Math.abs(Math.sin(s.heading))
  return rear < lastZ - halfLength
}

export function approachingLastCar(s: NarrowStreetState) {
  return s.movedOut && !s.returning && s.z < lastZ + 6
}

export function shouldWaitForOncoming(s: NarrowStreetState) {
  if (s.oncomingZ - halfLength >= s.z + halfLength) return false
  // Compare arrival at the far end of the row with time to clear it and move back to the right.
  const returnZ = lastZ - 18
  const timeToClear = Math.max(0, s.z - returnZ) / Math.max(4, s.speed) + 1
  const oncomingTime = (returnZ - s.oncomingZ - halfLength) / s.oncomingCruise
  return oncomingTime <= timeToClear
}

export function stepNarrowStreet(prev: NarrowStreetState, input: Input, version: 1 | 2 = 2): NarrowStreetState {
  if (prev.outcome !== 'driving') return prev
  const tick = prev.tick + 1
  const car = moveVehicle(prev, input)
  const sin = Math.sin(car.heading), cos = Math.cos(car.heading)
  const extentX = halfWidth * Math.abs(cos) + halfLength * Math.abs(sin)
  const extentZ = halfLength * Math.abs(cos) + halfWidth * Math.abs(sin)
  const movedOut = prev.movedOut || car.x < narrowStreet.spawn.x - 0.35
  const returning = prev.returning || (movedOut && car.z < lastZ && car.x > narrowStreet.map.passingX + 0.4 && sin * car.speed > 0.1)
  const lights = indicators(prev, input.signal, car.steering)
  let events = prev.events
  function record(rule: Rule, parkedIndex?: number) {
    if (!events.some(e => e.rule === rule && e.parkedIndex === parkedIndex)) events = [...events, { tick, rule, parkedIndex }]
  }
  const gaze = gazeTarget(input)
  const outMirror = prev.outMirror || (!movedOut && (gaze === 'mirror-center' || gaze === 'mirror-left'))
  const outShoulder = prev.outShoulder || (!movedOut && gaze === 'shoulder-left')
  const beforeReturn = approachingLastCar(prev) && !returning
  const backMirror = prev.backMirror || (beforeReturn && (gaze === 'mirror-center' || gaze === 'mirror-right'))
  const backShoulder = prev.backShoulder || (beforeReturn && gaze === 'shoulder-right')
  if (movedOut && !prev.movedOut) {
    if (!outMirror) record('outMirror')
    if (!outShoulder) record('outShoulder')
    if (prev.signal !== 'left') record('outSignal')
  }
  if (returning && !prev.returning) {
    if (!backMirror) record('backMirror')
    if (!backShoulder) record('backShoulder')
    if (prev.signal !== 'right') record('backSignal')
  }

  const gap = car.z - extentZ - (prev.oncomingZ + halfLength)
  const closing = prev.oncomingSpeed + car.speed * cos
  const inPath = Math.abs(car.x - prev.oncomingX) < extentX + halfWidth + 0.2
  const brakingDistance = prev.oncomingSpeed ** 2 / 10 + Math.max(0, closing) * 0.7 + 1
  const braking = inPath && gap >= 0 && (prev.braking || (closing > 0 && gap <= brakingDistance))
  const oncomingSpeed = braking ? Math.max(0, prev.oncomingSpeed - 5 / HZ) : Math.min(prev.oncomingCruise, prev.oncomingSpeed + 2 / HZ)
  const oncomingZ = prev.oncomingZ + oncomingSpeed / HZ
  if (braking && oncomingSpeed < prev.oncomingSpeed) record('yield')
  let contact = roadUserContact(car, prev.oncomingX, oncomingZ, 'car', version)
  if (contact) record('oncoming')
  else if (roadUserContact(car, prev.oncomingX, oncomingZ, 'meetingSpace', version)) record('meetingSpace')
  narrowStreet.map.parkedZ.forEach((z, i) => {
    if (roadUserContact(car, narrowStreet.map.parkedX, z, 'car', version)) {
      record('parked', i)
      contact = true
    } else if (roadUserContact(car, narrowStreet.map.parkedX, z, 'parkedSpace', version)) {
      record('clearance', i)
    }
  })
  const edge = Math.abs(car.x) + extentX > narrowStreet.map.roadHalfWidth || car.z > narrowStreet.spawn.z + 8
  if (edge) record('edge')
  const atFinish = car.z <= narrowStreet.triggers.finishZ
  const home = car.x - extentX >= 0 && cos > 0.97 && car.speed > 0
  if (atFinish && !home) record('return')
  const outcome = contact ? 'collision' : edge || (atFinish && !home) ? 'off-route' : atFinish ? 'finished'
    : tick >= HZ * narrowStreet.triggers.timeLimitSeconds ? 'timeout' : 'driving'
  return { ...prev, ...car, ...lights, tick, gaze, oncomingZ, oncomingSpeed, braking, movedOut, returning,
    outMirror, outShoulder, backMirror, backShoulder, events, eventTick: events[0]?.tick ?? null, outcome }
}

// Steering advice follows a smooth lateral shift on each side of the row. The driver supplies every steering input.
export function narrowStreetSteering(car: Vehicle) {
  const lookahead = 3.5 + 0.25 * Math.abs(car.speed)
  const z = car.z - lookahead
  const out = Math.max(0, Math.min(1, (firstZ + 18 - z) / 13))
  const back = Math.max(0, Math.min(1, (lastZ - 6 - z) / 14))
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const targetX = narrowStreet.spawn.x + (narrowStreet.map.passingX - narrowStreet.spawn.x) * (smooth(out) - smooth(back))
  const desired = Math.atan2(targetX - car.x, lookahead)
  const predicted = car.heading + 0.22 * car.speed * Math.tan(car.steering) / 2.65
  return desired > predicted + 0.035 ? 1 : desired < predicted - 0.035 ? -1 : 0
}
