import type { FileVariant } from '../content/road-scenarios'
import leftFile from '../content/left-turn.json'
import { junctionNetwork, turnRoads } from '../content/road-scenarios'
import junctionRules from '../content/junction-rules.json'
import { committedOnAmber, protectedTurnLights, speedAtSignal } from './traffic-lights'
import { gazeTarget } from './observation'
import type { Recording } from './replay'
import { firstSpeedEvent, type SpeedEvent } from './posted-speed'
import { leftSpeedVersion, turnStreet, insideTurnRoute, exitsAgainstArrow, onTurnSolidLine } from './turn-route'
import markingRules from '../content/turn-marking-rules.json'
import { trackClosePass, type PassSample } from './close-pass'
import { carHalfSize, roadUserContact } from './collisions'
import { HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

const road = turnRoads['left-turn']
export const leftTurn = { ...leftFile, rules:{...leftFile.rules,...markingRules,
  redLight:junctionRules.redLight, amberLight:junctionRules.amberLight}, map:{ ...leftFile.map, laneX:road.laneX } }
interface OncomingCar {
  z: number
  speed: number
  cruise: number
  brakingForPlayer: boolean
  brakingForLead: boolean
  pendingPass?:PassSample
  amberCommitted?: boolean
}
type Rule = keyof typeof leftTurn.rules
export interface LeftTurnState extends DriveFrame, Vehicle, Indicators {
  world: 'left-turn'
  scenarioId: string
  traffic: OncomingCar[]
  signalOffsetSeconds?: number
  amberCommitted?: boolean
  turning: boolean
  turnComplete: boolean
  mirrorChecked: boolean
  shoulderChecked: boolean
  events: (({ tick: number, rule: Rule } | SpeedEvent) & { actor?: number, closePass?:PassSample['closePass'] })[]
}

export function startLeftTurn(seed = leftTurn.seed, variant: FileVariant<typeof leftTurn> = leftTurn.scenarios.standard): LeftTurnState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  return {
    world: 'left-turn', scenarioId: variant.id, ...leftTurn.spawn, heading: 0, tick: 0, gear: 'D', steering: 0, pedal: 0, brake: 0,
    signal: 'off', cancellationArmed: false, gaze: 'forward', turning: false, turnComplete: false,
    mirrorChecked: false, shoulderChecked: false, events: [], eventTick: null, outcome: 'driving',
    ...('signalOffsetSeconds' in variant && {signalOffsetSeconds:variant.signalOffsetSeconds}),
    traffic: variant.traffic.map(car => {
      const cruise = Math.min(car.speed, road.oncoming.street.limit / 3.6)
      return { speed:cruise, z:car.z - sample * car.spawnSpread, cruise, brakingForPlayer:false, brakingForLead:false }
    }),
  }
}

// Measure from the leading corner, including when the driver steers before the line.
export function leftTurnLineDistance(car:Pick<Vehicle,'heading'|'z'>) {
  return car.z - (2.2 * Math.abs(Math.cos(car.heading)) + 0.9 * Math.abs(Math.sin(car.heading))) - junctionNetwork.lineZ
}

// Use the front for entry and the rear for clearance in both coaching and replay.
export const oncomingClearedZ = road.center.z + road.exitSide + carHalfSize.y
export const oncomingDistance = (z:number) => road.center.z - road.exitSide - (z + carHalfSize.y)
export function behindOncomingLine(car:OncomingCar) {
  return !car.amberCommitted && car.z + carHalfSize.y <= -junctionNetwork.lineZ + 1e-6
}

export function stepLeftTurn(prev: LeftTurnState, input: Input, version: Recording['version'] = leftSpeedVersion): LeftTurnState {
  if (prev.outcome !== 'driving') return prev
  const tick = prev.tick + 1
  const car = moveVehicle(prev, input)
  const gaze = gazeTarget(input)
  const turning = prev.turning || (car.z < road.center.z + road.exitSide + 0.9 && car.heading < -0.12)
  const mirrorChecked = prev.mirrorChecked || (!turning && (gaze === 'mirror-left' || gaze === 'mirror-center'))
  const shoulderChecked = prev.shoulderChecked || (!turning && gaze === 'shoulder-left')
  const aligned = Math.abs(car.heading + Math.PI / 2) < 0.17
  const turnComplete = prev.turnComplete || (aligned && car.x < road.center.x - road.entrySide)
  const lights = indicators(prev, input.signal, car.steering, turnComplete)
  let events = prev.events
  function record(rule: Rule, actor?: number) {
    if (!events.some(event => event.rule === rule && event.actor === actor)) events = [...events, { tick, rule, actor }]
  }
  if (turning && !prev.turning) {
    if (!mirrorChecked) record('mirror')
    if (!shoulderChecked) record('shoulder')
    if (car.x > road.approach.end.x + 0.2) record('position')
  }
  if (turning && !turnComplete && (lights.signal !== 'left' || (!prev.turning && prev.signal !== 'left'))) record('signal')

  const sin = Math.sin(car.heading), cos = Math.cos(car.heading)
  const halfX = 0.9 * Math.abs(cos) + 2.2 * Math.abs(sin)
  const halfZ = 2.2 * Math.abs(cos) + 0.9 * Math.abs(sin)
  const offset = prev.signalOffsetSeconds
  const phases = offset === undefined ? undefined : protectedTurnLights(tick, offset)
  const prior = offset === undefined ? undefined : protectedTurnLights(prev.tick, offset)
  let amberCommitted = false
  if (phases && prior) {
    const remaining = leftTurnLineDistance(prev)
    amberCommitted = committedOnAmber(phases.player, prior.player, !!prev.amberCommitted, remaining, prev.speed) && car.speed > 0
    if (remaining >= 0 && leftTurnLineDistance(car) < 0) {
      if (phases.player === 'red' || phases.player === 'red-amber') record('redLight')
      if (phases.player === 'amber' && !amberCommitted) record('amberLight')
    }
  }
  const inPath = Math.abs(car.x - leftTurn.map.laneX) < halfX + 0.9
  const westSpeed = -car.speed * sin
  const clearTime = westSpeed > 0 ? (car.x + halfX - (leftTurn.map.laneX - 0.9)) / westSpeed : Infinity
  const traffic: OncomingCar[] = []
  let collision = false
  for (const [i, actor] of prev.traffic.entries()) {
    const gap = car.z - halfZ - (actor.z + 2.2)
    const closing = actor.speed + car.speed * cos
    const arrivalTime = closing > 0 ? gap / closing : Infinity
    const brakingDistance = actor.speed ** 2 / 10 + Math.max(0, closing) * 0.35
    // Cars are ordered front to back. A driver behind a stopped lead car brakes for that car.
    const lead = traffic[i - 1]
    const unobstructed = !lead || lead.z - 2.2 > car.z + halfZ
    const remaining = -junctionNetwork.lineZ - actor.z - 2.2
    const committed = phases && prior && committedOnAmber(phases.oncoming, prior.oncoming, !!actor.amberCommitted, remaining, actor.speed)
    const stoppingForSignal = phases && phases.oncoming !== 'green' && !committed && remaining >= 0
    const brakingForPlayer = !stoppingForSignal && inPath && unobstructed && gap >= 0 && (actor.brakingForPlayer || (gap <= brakingDistance && arrivalTime <= clearTime + 0.25))
    const headway = lead ? lead.z - actor.z - 4.4 : Infinity
    const brakingForLead = lead && actor.speed >= lead.speed && headway <= 1.5 + actor.speed * 0.5 + (actor.speed ** 2 - lead.speed ** 2) / 10
    let speed = brakingForPlayer || brakingForLead ? Math.max(0, actor.speed - 5 / HZ) : Math.min(actor.cruise, actor.speed + 2 / HZ)
    speed = Math.min(speed, Math.max(0, (headway - 1) * HZ))
    if (stoppingForSignal) speed = speedAtSignal(speed, remaining, 5)
    const z = actor.z + speed / HZ
    traffic.push({ ...actor, speed, z, brakingForPlayer, brakingForLead: !!brakingForLead, ...(phases && {amberCommitted:!!committed && speed > 0}) })
    if (brakingForPlayer) record('yield', i)
    if (roadUserContact(car, leftTurn.map.laneX, z, 'car', version === 1 ? 1 : 2)) {
      record('contact', i)
      collision = true
    }
  }
  const onRoute = insideTurnRoute(car, road, version >= 4)
  if (version >= 7 && onTurnSolidLine(car,road)) record('solidLine')
  if (!onRoute) record(version >= 7 && exitsAgainstArrow(car,road) ? 'laneArrow' : 'route')
  const finished = car.x <= leftTurn.triggers.finishX && aligned && car.speed > 0
  const outcome = collision ? 'collision' : !onRoute ? 'off-route' : finished ? 'finished' : tick >= HZ * leftTurn.triggers.timeLimitSeconds ? 'timeout' : 'driving'
  if (version>=leftSpeedVersion) {
    const speed = firstSpeedEvent(events,tick,Math.abs(car.speed),turnStreet(prev.world,car).limit)
    if (speed) events = [...events,speed]
  }
  if (version>=36) {
    for (const [i,actor] of traffic.entries()) {
      // The leading and following car can be at different stages of a pass on the same frame.
      const impact=collision && events.some(event=>event.tick===tick && event.rule==='contact' && event.actor===i)
      const pose={x:leftTurn.map.laneX,z:actor.z,heading:Math.PI}
      const pass=impact ? {} : trackClosePass(actor.pendingPass,car,pose,'car',road.approach.street.name,tick,outcome!=='driving')
      if (pass.active) actor.pendingPass=pass.active
      else delete actor.pendingPass
      if (pass.completed) {
        const event={tick:pass.completed.tick,rule:'nearMiss' as const,actor:i,closePass:pass.completed.closePass}
        events=[...events,event].sort((a,b)=>a.tick-b.tick)
      }
    }
  }
  return {
    ...prev, ...car, ...lights, traffic, tick, turning, turnComplete, mirrorChecked, shoulderChecked, gaze, events,
    ...(phases && {amberCommitted}), eventTick: events[0]?.tick ?? null, outcome,
  }
}
