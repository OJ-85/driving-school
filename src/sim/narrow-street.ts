import { firstSpeedEvent, type SpeedEvent } from './posted-speed'
import { narrowRoad, type FileVariant } from '../content/road-scenarios'
import narrowStreet from '../content/narrow-street.json'
import type { Recording } from './replay'
import { collisionEngine, roadUserContact, type ClosePass } from './collisions'
import { gazeTarget } from './observation'
import { HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export { narrowStreet }
export const narrowSpeedVersion = 80
type Rule = keyof typeof narrowStreet.rules
export interface NarrowStreetState extends DriveFrame, Vehicle, Indicators {
  world: 'narrow-street'
  scenarioId: string
  oncomingX: number
  oncomingCruise: number
  oncomingZ: number
  oncomingSpeed: number
  braking: boolean
  yieldingAtSign?: boolean
  movedOut: boolean
  returning: boolean
  outMirror: boolean
  outShoulder: boolean
  backMirror: boolean
  backShoulder: boolean
  clearanceMinima?: Partial<Record<number | 'oncoming', {tick:number, measurement:ClosePass}>>
  events: (({ tick: number, rule: Rule } | SpeedEvent) & { parkedIndex?: number, closePass?:ClosePass })[]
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

// Signed longitudinal distance from the back corner to the end of the row.
export function parkedRowMargin(s: NarrowStreetState) {
  const rear = s.z + halfLength * Math.abs(Math.cos(s.heading)) + halfWidth * Math.abs(Math.sin(s.heading))
  return lastZ - halfLength - rear
}

export function behindParkedRow(s: NarrowStreetState) {
  return parkedRowMargin(s)>0
}

export function approachingLastCar(s: NarrowStreetState) {
  return s.movedOut && !s.returning && s.z < lastZ + 6
}

// Leave room between the waiting car's front bumper and its B4 sign.
function distanceToWait(s: NarrowStreetState, signZ: number) {
  return signZ - halfLength - 0.8 - s.oncomingZ
}

function canYieldBeforeSign(s: NarrowStreetState, distance: number) {
  return distance >= -0.001 && s.oncomingSpeed**2/10 <= distance+0.05
}

export function oncomingHasPassed(s: NarrowStreetState) {
  return s.oncomingZ - halfLength >= s.z + halfLength
}

export function shouldWaitForOncoming(s: NarrowStreetState) {
  if (oncomingHasPassed(s)) return false
  const signs = narrowRoad.meetings.get(s.scenarioId)
  if (signs?.player.code === 'B3' && canYieldBeforeSign(s,distanceToWait(s,signs.oncoming.z))) return false
  // Compare arrival at the far end of the row with time to clear it and move back to the right.
  const returnZ = lastZ - 18
  const timeToClear = Math.max(0, s.z - returnZ) / Math.max(4, s.speed) + 1
  const oncomingTime = (returnZ - s.oncomingZ - halfLength) / s.oncomingCruise
  return oncomingTime <= timeToClear
}

export function stepNarrowStreet(prev: NarrowStreetState, input: Input, version: Recording['version'] = narrowSpeedVersion): NarrowStreetState {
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
  const emergency = inPath && gap >= 0 && ((prev.braking && !prev.yieldingAtSign) || (closing > 0 && gap <= brakingDistance))
  let oncomingSpeed = emergency ? Math.max(0, prev.oncomingSpeed - 5 / HZ) : Math.min(prev.oncomingCruise, prev.oncomingSpeed + 2 / HZ)
  const signs = narrowRoad.meetings.get(prev.scenarioId)
  let yieldingAtSign = false
  if (signs?.oncoming.code === 'B4') {
    const remaining = distanceToWait(prev,signs.oncoming.z)
    const playerClear = car.z+extentZ < lastZ-halfLength && car.x-extentX >= 0
    const toEntry = car.z-extentZ-signs.player.z
    const timeAcross = (signs.player.z+halfLength-prev.oncomingZ)/prev.oncomingCruise
    const needsPassage = toEntry <= 0 || (car.speed*cos > 0 && toEntry/(car.speed*cos) <= timeAcross)
    if (!playerClear && needsPassage && canYieldBeforeSign(prev,remaining)) {
      // Solve v*dt + v²/(2a) = distance so the bumper comes to rest before the sign.
      const deceleration = 3
      const step = deceleration/HZ
      const safeSpeed = remaining <= 0.001 ? 0 : Math.sqrt(step**2+2*deceleration*remaining)-step
      yieldingAtSign = safeSpeed < prev.oncomingCruise
      oncomingSpeed = Math.min(oncomingSpeed,safeSpeed)
    }
  }
  const braking = emergency || yieldingAtSign
  const oncomingZ = prev.oncomingZ + oncomingSpeed / HZ
  if (emergency && !yieldingAtSign && oncomingSpeed < prev.oncomingSpeed) {
    record(signs?.player.code === 'B4' ? 'signedYield' : signs ? 'blockedPass' : 'yield')
  }
  const physics = version===1 ? 1 : 2
  let minima = prev.clearanceMinima
  function recordClearance(x:number,z:number,parkedIndex?:number) {
    record(parkedIndex===undefined ? 'meetingSpace' : 'clearance',parkedIndex)
    if (version<43) return
    const limit=parkedIndex===undefined ? narrowStreet.map.meetingClearance : narrowStreet.map.clearanceTarget
    const shape=collisionEngine().car
    const sample=shape.contactShape({x:car.x,y:car.z},car.heading,shape,{x,y:z},0,limit+0.001)
    if (!sample) return
    const actor=parkedIndex ?? 'oncoming', previous=minima?.[actor]
    const gap=Math.max(0,sample.distance)
    if (previous && previous.measurement.gap<=gap) return
    const measurement:ClosePass={gap,speedKmh:Math.abs(car.speed)*3.6}
    if (parkedIndex===undefined) measurement.otherSpeedKmh=oncomingSpeed*3.6
    minima={...minima,[actor]:{tick,measurement}}
  }
  let contact = roadUserContact(car, prev.oncomingX, oncomingZ, 'car', physics)
  if (contact) record('oncoming')
  else if (roadUserContact(car, prev.oncomingX, oncomingZ, 'meetingSpace', physics)) recordClearance(prev.oncomingX,oncomingZ)
  narrowRoad.parked.forEach(({x,z}, i) => {
    if (roadUserContact(car, x, z, 'car', physics)) {
      record('parked', i)
      contact = true
    } else if (roadUserContact(car, x, z, 'parkedSpace', physics)) {
      recordClearance(x,z,i)
    }
  })
  const edge = Math.abs(car.x) + extentX > narrowRoad.lane.width || car.z > narrowStreet.spawn.z + 8
  if (edge) record('edge')
  const atFinish = car.z <= narrowStreet.triggers.finishZ
  const home = car.x - extentX >= 0 && cos > 0.97 && car.speed > 0
  if (atFinish && !home) record('return')
  const outcome = contact ? 'collision' : edge || (atFinish && !home) ? 'off-route' : atFinish ? 'finished'
    : tick >= HZ * narrowStreet.triggers.timeLimitSeconds ? 'timeout' : 'driving'
  if (version>=narrowSpeedVersion) {
    const speed = firstSpeedEvent(events,tick,Math.abs(car.speed),narrowRoad.lane.street.limit)
    if (speed) events = [...events,speed]
  }
  // Coach at the first intrusion. Once the drive ends, point each warning to its closest frame.
  if (outcome!=='driving' && minima) {
    const samples=minima
    events=events.map(event=>{
      const sample=event.rule==='meetingSpace' ? samples.oncoming : event.rule==='clearance' && event.parkedIndex!==undefined ? samples[event.parkedIndex] : undefined
      return sample ? {...event,tick:sample.tick,closePass:sample.measurement} : event
    }).sort((a,b)=>a.tick-b.tick)
  }
  return { ...prev, ...car, ...lights, ...(minima && {clearanceMinima:minima}), tick, gaze, oncomingZ, oncomingSpeed, braking, movedOut, returning,
    ...(signs?.player.code === 'B3' ? {yieldingAtSign} : {}),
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
