import { containsLanePoint, yieldsTo } from '../content/road-network'
import { junctionFile, junctionNetwork } from '../content/road-scenarios'
import yieldRight from '../content/yield-right.json'
import rules from '../content/junction-rules.json'
import { rapierContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, followLane, type DriveFrame, type Input } from './vehicle'

export const junctions = junctionFile.scenarios
export const scenario = junctions.right
export { yieldRight, rules as junctionRules }
export { HZ, neutral, type Input } from './vehicle'
export type Junction = keyof typeof junctions
export type JunctionEvent = { tick: number, rule: keyof typeof rules, side?: 'left' | 'right', actor?: number }
export const lineZ = junctionNetwork.lineZ // Approach-side edge of the painted line, in world metres.
const halfLength = 2.2
const dt = 1 / HZ
const halfConflict = halfLength + 0.9
const deceleration = 5

interface CrossCar {
  x: number
  z: number
  speed: number
  cruiseSpeed: number
  laneFrom: string
  direction: -1 | 1
  yielding: boolean
  following: boolean
}
export interface State extends DriveFrame {
  world: 'street'
  junction: Junction
  pedal: number
  brake: number
  look: Input['look']
  traffic: CrossCar[]
  events: JunctionEvent[]
  stoppedAtLine: boolean
  sawLeft: boolean
  sawRight: boolean
}

export function start(seed = junctionFile.seed, junction: Junction = 'right'): State {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const cars = junctions[junction].traffic
  return {
    world: 'street', junction, tick: 0, ...junctionFile.spawn, heading: 0,
    pedal: 0, brake: 0, look: 0, gaze: 'forward', signal: 'off',
    traffic: cars.map(car => {
      const lane = junctionNetwork.crossTraffic.find(path => containsLanePoint(path, car))!
      const cruiseSpeed = Math.min(car.speed, lane.street.limit / 3.6)
      return { x:car.x - lane.dx*sample*car.spawnSpread, z:car.z, laneFrom:lane.from.id,
        direction:lane.dx < 0 ? -1 : 1, speed:cruiseSpeed, cruiseSpeed, yielding:false, following:false }
    }),
    events: [], eventTick: null, stoppedAtLine: false, sawLeft: false, sawRight: false, outcome: 'driving',
  }
}

export function step(previous: State, input: Input, useRapier = true): State {
  if (previous.outcome !== 'driving') return previous
  const tick = previous.tick + 1
  const { pedal, brake, speed, z } = followLane(previous, input)
  const frontZ = z - halfLength
  const gaze = gazeTarget(input)
  const definition = junctions[previous.junction]
  const approaching = previous.z - halfLength >= junctionNetwork.entryZ
  const sawLeft = previous.sawLeft || (approaching && gaze === 'left')
  const sawRight = previous.sawRight || (approaching && gaze === 'right')
  const control = definition.control
  // Two metres of position tolerance for the simulated front bumper. A complete stop has zero speed.
  const stoppedAtLine = previous.stoppedAtLine || (control === 'B6' && speed === 0 && frontZ >= lineZ && frontZ <= lineZ + 2)
  let events = previous.events
  function record(rule: JunctionEvent['rule'], side?: JunctionEvent['side'], actor?: number) {
    if (!events.some(event => event.rule === rule && event.actor === actor)) events = [...events, { tick, rule, side, actor }]
  }
  if (control === 'B6' && !stoppedAtLine && previous.z - halfLength >= lineZ && frontZ < lineZ) record('stop')
  if (definition.checkBothSides && approaching && frontZ < junctionNetwork.entryZ && !(sawLeft && sawRight)) record('scan')

  let collision = false
  const traffic = previous.traffic.map((car, index) => {
    const inPath = Math.abs(z - car.z) < halfConflict
    const gap = (previous.x - car.x) * car.direction - halfConflict
    const stoppingDistance = car.speed ** 2 / (2 * deceleration)
    const timeToClear = speed > 0 ? (z - car.z + halfConflict) / speed : Infinity
    const timeToArrive = car.speed > 0 ? gap / car.speed : Infinity
    const needsIntervention = gap <= stoppingDistance + 1.5 && timeToClear >= timeToArrive
    const yielding = inPath && gap >= 0 && (car.yielding || needsIntervention)
    const following = previous.traffic.some(lead => {
      if (lead === car || lead.direction !== car.direction || lead.z !== car.z) return false
      const clearance = (lead.x - car.x) * car.direction - 2 * halfLength
      const closing = car.speed - lead.speed
      return clearance >= 0 && closing > 0 && clearance <= 1.5 + closing + closing ** 2 / (2 * deceleration)
    })
    const velocity = yielding || following ? Math.max(0, car.speed - deceleration * dt) : Math.min(car.cruiseSpeed, car.speed + 2 * dt)
    const x = car.x + car.direction * velocity * dt
    const side = car.direction < 0 ? 'right' : 'left'
    const lane = junctionNetwork.incoming.get(car.laneFrom)!
    if (yielding && yieldsTo(junctionNetwork.player, lane, control)) record('yield', side, index)
    const contact = useRapier
      ? rapierContact({ x: previous.x, z, heading: previous.heading }, x, car.z, 'car', car.direction * Math.PI / 2)
      : inPath && Math.abs(x - previous.x) < halfConflict
    if (contact) {
      record('collision', side, index)
      collision = true
    }
    return { ...car, speed: velocity, x, yielding, following }
  })
  let outcome: State['outcome'] = 'driving'
  if (collision) outcome = 'collision'
  else if (z <= junctionFile.triggers.finishZ) outcome = 'finished'
  else if (tick >= HZ * junctionFile.triggers.timeLimitSeconds) outcome = 'timeout'
  return {
    ...previous, tick, z, speed, pedal, brake, traffic, look: input.look, gaze, outcome,
    signal: input.signal ?? previous.signal, stoppedAtLine, sawLeft, sawRight, events, eventTick: events[0]?.tick ?? null,
  }
}
