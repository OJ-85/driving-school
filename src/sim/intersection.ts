import { advanceRain, startRain, type RainState } from './rain'
import { firstSpeedEvent, type SpeedEvent } from './posted-speed'
import { containsLanePoint, yieldsTo } from '../content/road-network'
import { priorityRoad } from '../content/priority-road'
import { committedOnAmber, junctionLights, speedAtSignal } from './traffic-lights'
import { junctionWinter, leftViewBlocked } from '../content/winter-junction'
import { fenceSightLine } from '../content/junction-sight'
import { brakingSurfaces } from '../content/braking-surfaces'
import { junctionFile, junctionNetwork } from '../content/road-scenarios'
import yieldRight from '../content/yield-right.json'
import rules from '../content/junction-rules.json'
import { ambulanceBody } from './emergency-vehicle'
import { advanceTram, startTram } from './tram'
import { advanceTurningCar, startTurningCar } from './unsignaled-turn'
import { carHalfSize, roadUserContact, rapierContact, type ClosePass } from './collisions'
import { gazeTarget } from './observation'
import { advanceFlow, startFlow, type CrossCar, type TrafficDensity } from './junction-flow'
import { HZ, followLane, type DriveFrame, type Input } from './vehicle'

export const junctions = junctionFile.scenarios
export const scenario = junctions.right
export { yieldRight, rules as junctionRules }
export { HZ, neutral, type Input } from './vehicle'
export type Junction = keyof typeof junctions
export type JunctionEvent = {
  side?: 'left' | 'right', actor?: number, closePass?: ClosePass
  scan?: {street:string, sawLeft:boolean, sawRight:boolean}
} & (
  {tick:number,rule: keyof typeof rules} | SpeedEvent
)
export function lightsAt(junction: Junction, tick: number) {
  const definition = junctions[junction]
  if ('signalOffsetSeconds' in definition) return junctionLights(tick, definition.signalOffsetSeconds)
}
export const lineZ = junctionNetwork.lineZ // Approach-side edge of the painted line, in world metres.
export const stopTolerance = 2
const halfLength = carHalfSize.y
export function junctionStreet(junction:Junction,z:number) {
  if (junctions[junction].control === 'priority-road') return priorityRoad.approaches[0].player.street
  return (z - halfLength > junctionNetwork.player.to.z ? junctionNetwork.player : junctionNetwork.through).street
}
export const stopLineGap = (z:number) => z - halfLength - lineZ
const dt = 1 / HZ
const halfConflict = halfLength + 0.9
const dryTrafficDeceleration = 5

// Replay uses the same front bumper and crossing-car footprint as the simulation.
export function beforeJunction(z: number) {
  return z - halfLength >= junctionNetwork.entryZ
}

// Begin the next observation task once the rear clears the first cross street.
export function priorityApproach(z:number) {
  const [first,second] = priorityRoad.approaches
  const exitZ = 2 * first.player.to.z - first.entryZ
  const crossing = z + halfLength < exitZ ? second : first
  const front = z - halfLength
  return {crossing, beforeEntry:front >= crossing.entryZ, beforeSign:front > crossing.signZ}
}

export function passedPlayerLane(car: CrossCar, playerX:number) {
  return (car.x - playerX) * car.direction > halfConflict
}


export interface State extends DriveFrame {
  world: 'street'
  rain?: RainState
  junction: Junction
  pedal: number
  brake: number
  look: Input['look']
  traffic: CrossCar[]
  tram?: ReturnType<typeof startTram>
  turner?: ReturnType<typeof startTurningCar>
  flow?: ReturnType<typeof startFlow>['flow']
  events: JunctionEvent[]
  stoppedAtLine: boolean
  fenceScan?: true
  priorityScan?: true
  amberCommitted?: boolean
  sawLeft: boolean
  sawRight: boolean
}

export function rightJunctionIncident(state: State) {
  if (state.outcome === 'collision') return state.events.find(event => event.rule === 'collision')
  return state.events.find(event => event.rule === 'yield' || event.rule === 'nearMiss')
}

export function start(seed = junctionFile.seed, junction: Junction = 'right', density?: TrafficDensity, checkFence = true): State {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const definition = junctions[junction]
  const winter = junctionWinter(junction)
  const rain = 'rain' in definition ? definition.rain : undefined
  const network = definition.control === 'priority-road' ? priorityRoad : junctionNetwork
  const traffic = definition.traffic.map((car): CrossCar => {
    const lane = network.crossTraffic.find(path => containsLanePoint(path, car))!
    const cruiseSpeed = Math.min(car.speed, lane.street.limit / 3.6) * (winter?.trafficSpeedFactor ?? rain?.trafficSpeedFactor ?? 1)
    return { ...(car.kind === 'ambulance' && {ambulance:true}), x:car.x - lane.dx*sample*car.spawnSpread, z:car.z, laneFrom:lane.from.id,
      direction:lane.dx < 0 ? -1 : 1, speed:cruiseSpeed, cruiseSpeed, yielding:false, following:false }
  })
  return {
    world: 'street', junction, ...(rain && { rain: startRain() }), tick: 0, ...junctionFile.spawn, heading: 0,
    ...(junction==='stop' && checkFence && {fenceScan:true}),
    ...('tram' in definition && {tram:startTram(definition.tram, sample)}),
    ...('turningCar' in definition && {turner:startTurningCar(definition.turningCar, sample)}),
    pedal: 0, brake: 0, look: 0, gaze: 'forward', signal: 'off',
    ...(density && !traffic.some(car => car.ambulance) ? startFlow(traffic,network.crossTraffic,network.outgoing,junctionFile.spawn.z,density,seed) : {traffic}),
    events: [], eventTick: null, stoppedAtLine: false, sawLeft: false, sawRight: false, outcome: 'driving',
  }
}

function clearance(dx: number, dz: number, halfX: number, halfZ: number) {
  return Math.hypot(Math.max(0, Math.abs(dx) - halfX), Math.max(0, Math.abs(dz) - halfZ))
}

// From replay version 44 every unsignalled junction grades the side-street scan, not only the ones marked in content.
export function step(previous: State, input: Input, useRapier = true, detectClosePass = useRapier, scanEveryJunction = false, gradeSpeed = false, splitPriorityChecks = scanEveryJunction): State {
  if (previous.outcome !== 'driving') return previous
  const tick = previous.tick + 1
  const winter = junctionWinter(previous.junction)
  const grip = winter ? brakingSurfaces.snow.deceleration : previous.rain ? brakingSurfaces.wet.deceleration : undefined
  const deceleration = winter ? brakingSurfaces.snow.deceleration : previous.rain
    ? dryTrafficDeceleration * brakingSurfaces.wet.deceleration / brakingSurfaces.dry.deceleration : dryTrafficDeceleration
  const { pedal, brake, speed, z } = followLane(previous, input, grip === undefined ? undefined : grip - 0.45)
  const frontZ = z - halfLength
  const gaze = gazeTarget(input)
  const definition = junctions[previous.junction]
  const approach = splitPriorityChecks && definition.control==='priority-road' ? priorityApproach(z) : undefined
  const approaching = approach ? previous.z - halfLength >= approach.crossing.entryZ : beforeJunction(previous.z)
  const reset = approach && approach.crossing !== priorityApproach(previous.z).crossing
  const blocked = previous.fenceScan ? fenceSightLine(previous.x,z).blocked : winter && leftViewBlocked(previous.x, z, winter)
  const canCheck = approach ? approach.beforeEntry : winter || previous.fenceScan ? frontZ >= junctionNetwork.entryZ : approaching
  const sawLeft = (!reset && previous.sawLeft) || (canCheck && !blocked && gaze === 'left')
  const sawRight = (!reset && previous.sawRight) || (canCheck && gaze === 'right')
  const control = definition.control
  const lights = lightsAt(previous.junction, tick)
  const priorLights = lights && lightsAt(previous.junction, previous.tick)
  const distanceToLine = stopLineGap(previous.z)
  const amberCommitted = lights && priorLights && committedOnAmber(lights.player, priorLights.player,
    !!previous.amberCommitted, distanceToLine, previous.speed) && speed > 0
  // Two metres of position tolerance for the simulated front bumper. A complete stop has zero speed.
  const stoppedAtLine = previous.stoppedAtLine || (control === 'B6' && speed === 0 && frontZ >= lineZ && frontZ <= lineZ + stopTolerance)
  let events = previous.events
  function record(rule: keyof typeof rules, side?: JunctionEvent['side'], actor?: number, closePass?: ClosePass) {
    if (!events.some(event => event.rule === rule && event.actor === actor)) events = [...events, { tick, rule, side, actor, ...(closePass && {closePass}) }]
  }
  if (distanceToLine >= 0 && frontZ < lineZ) {
    if (control === 'B6' && !stoppedAtLine) record('stop')
    if (lights?.player === 'red' || lights?.player === 'red-amber') record('redLight')
    if (lights?.player === 'amber' && !amberCommitted) record('amberLight')
  }
  const gradeScan = previous.fenceScan || definition.checkBothSides || (scanEveryJunction && control !== 'signals')
  if (gradeScan && approaching && frontZ < (approach?.crossing.entryZ ?? junctionNetwork.entryZ) && !(sawLeft && sawRight)) {
    if (approach) {
      // Entry is crossed just once per street. Preserve both results even after the checks reset.
      const street = approach.crossing.crossTraffic[0].street.name
      events = [...events,{tick,rule:'scan',scan:{street,sawLeft,sawRight}}]
    } else record(winter && !sawLeft ? 'snowbank' : 'scan')
  }

  const route = control === 'priority-road' ? priorityRoad : undefined
  let collision = false
  const traffic = previous.traffic.map((car, index) => {
    const halfX = car.ambulance ? ambulanceBody.y + 0.9 : halfConflict
    const halfZ = car.ambulance ? ambulanceBody.x + halfLength : halfConflict
    const inPath = Math.abs(z - car.z) < halfZ
    const gap = (previous.x - car.x) * car.direction - halfX
    const stoppingDistance = car.speed ** 2 / (2 * deceleration)
    const timeToClear = speed > 0 ? (z - car.z + halfZ) / speed : Infinity
    const timeToArrive = car.speed > 0 ? gap / car.speed : Infinity
    const needsIntervention = gap <= stoppingDistance + 1.5 && timeToClear >= timeToArrive
    const yielding = inPath && gap >= 0 && (car.yielding || needsIntervention)
    let following = false, queueLimit = Infinity
    for (const lead of previous.traffic) {
      const sameLane = previous.flow ? lead.laneFrom === car.laneFrom : lead.direction === car.direction && lead.z === car.z
      const ahead = (lead.x-car.x)*car.direction
      if (!sameLane || ahead <= 0) continue
      const clearance = ahead - 2*halfLength
      const closing = car.speed - lead.speed
      following ||= clearance >= 0 && closing > 0 && clearance <= 1.5 + closing + closing ** 2 / (2 * deceleration)
      // Stream traffic can queue indefinitely behind a stopped car. Reserve 1.5 m even as a follower starts moving.
      if (previous.flow) queueLimit = Math.min(queueLimit,Math.max(0,(clearance-1.5)*HZ))
    }
    const crossing = route?.byLane.get(car.laneFrom)
    let velocity = yielding || following ? Math.max(0, car.speed - deceleration * dt) : Math.min(car.cruiseSpeed, car.speed + 2 * dt)
    if (queueLimit < velocity) { velocity = queueLimit; following = true }
    let yieldingAtSign = false
    if (crossing?.code === 'B1') {
      // Wait before the main carriageway when the arriving priority car needs the crossing.
      const distance = (crossing.player.to.x - car.x) * car.direction - crossing.sideLine - halfLength
      const timeToEnter = (z - car.z - halfConflict) / Math.max(0.01,speed)
      const timeToLeave = (gap + 2*halfConflict) / Math.max(1,car.speed)
      if (distance >= -0.01 && z >= car.z - halfConflict && timeToEnter <= timeToLeave + 1) {
        const brakeStep = deceleration * dt
        const safeSpeed = Math.sqrt(brakeStep ** 2 + 2 * deceleration * Math.max(0,distance)) - brakeStep
        yieldingAtSign = safeSpeed < velocity || distance < 0.01
        velocity = Math.min(velocity,safeSpeed)
      }
    }
    let crossCommitted = false
    if (lights && priorLights) {
      const remaining = (junctionNetwork.player.to.x - car.x) * car.direction - lineZ - halfLength
      crossCommitted = committedOnAmber(lights.cross, priorLights.cross, !!car.amberCommitted, remaining, car.speed)
      if (remaining >= 0 && lights.cross !== 'green' && !crossCommitted) {
        velocity = speedAtSignal(velocity, remaining, deceleration)
      }
    }
    const x = car.x + car.direction * velocity * dt
    const side = car.direction < 0 ? 'right' : 'left'
    const junction = crossing ?? junctionNetwork
    const lane = junction.incoming.get(car.laneFrom)!
    if (yielding && car.ambulance) record('emergencyYield',side)
    else if (yielding && !lights && crossing?.code !== 'B1' && yieldsTo(junction.player, lane, crossing ? 'equal' : control)) {
      record(crossing ? 'priorityEnd' : 'yield', side, car.id ?? index)
    }
    const contact = useRapier
      ? rapierContact({ x: previous.x, z, heading: previous.heading }, x, car.z, car.ambulance ? 'ambulance' : 'car', car.direction * Math.PI / 2)
      : inPath && Math.abs(x - previous.x) < halfX
    if (contact) {
      if (car.ambulance) record('emergencyContact',side)
      else record('collision', side, car.id ?? index)
      collision = true
    } else if (detectClosePass && previous.speed * 3.6 >= junctionFile.triggers.nearMissSpeedKmh) {
      const gap = clearance(previous.x - car.x, previous.z - car.z, halfX, halfZ)
      if (gap > 0 && gap <= junctionFile.triggers.nearMissClearance && clearance(previous.x - x, z - car.z, halfX, halfZ) > gap) {
        record('nearMiss', side, car.id ?? index, { gap, speedKmh: previous.speed * 3.6 })
      }
    }
    return { ...car, speed: velocity, x, yielding, following, ...(lights && {amberCommitted:crossCommitted && velocity > 0}), ...(crossing?.code === 'B1' && {yieldingAtSign}) }
  })
  const tram = previous.tram && advanceTram(previous.tram, tick, previous.x, z, speed)
  if (tram?.yielding) record('tramYield', 'left')
  if (tram && roadUserContact({x:previous.x, z, heading:previous.heading}, tram.x, tram.z, 'tram', useRapier ? 2 : 1, Math.PI/2)) {
    record('tramContact', 'left')
    collision = true
  }
  const turner = previous.turner && advanceTurningCar(previous.turner, tick, dt)
  if (turner && roadUserContact({x:previous.x, z, heading:previous.heading}, turner.x, turner.z, 'car', useRapier ? 2 : 1, turner.heading)) {
    record('turnContact')
    collision = true
  }
  if (gradeSpeed) {
    const excess=firstSpeedEvent(events,tick,speed,junctionStreet(previous.junction,z).limit)
    if (excess) events=[...events,excess]
  }
  let outcome: State['outcome'] = 'driving'
  if (collision) outcome = 'collision'
  else if (z <= (route?.finishZ ?? junctionFile.triggers.finishZ)) outcome = 'finished'
  else if (tick >= HZ * junctionFile.triggers.timeLimitSeconds) outcome = 'timeout'
  return {
    ...previous, ...(previous.rain && { rain: advanceRain(previous.rain, tick, input.wipers) }), tick, z, speed, pedal, brake, ...(previous.flow ? advanceFlow(previous.flow,traffic,z,tick) : {traffic}),
    ...(tram && {tram}), ...(turner && {turner}), look: input.look, gaze, outcome,
    signal: input.signal ?? previous.signal, stoppedAtLine, ...(lights && {amberCommitted}),
    ...(approach && {priorityScan:true}), sawLeft, sawRight, events, eventTick: events[0]?.tick ?? null,
  }
}
