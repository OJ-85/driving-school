import type { FileVariant } from '../content/road-scenarios'
import cycleFile from '../content/cycle-turn.json'
import { turnRoads } from '../content/road-scenarios'
import { gazeTarget } from './observation'
import { trackClosePass, type PassSample } from './close-pass'
import { riderFootprints, roadUserContact } from './collisions'
import { HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'
import type { Recording } from './replay'
import { firstSpeedEvent, type SpeedEvent } from './posted-speed'
import { cycleSpeedVersion, turnStreet, insideTurnRoute, exitsAgainstArrow, onTurnSolidLine } from './turn-route'
import markingRules from '../content/turn-marking-rules.json'

const road = turnRoads['cycle-turn']
export const cycleTurn = { ...cycleFile, rules:{...cycleFile.rules,...markingRules}, map:{ ...cycleFile.map, trackX:road.trackX } }
type Rule = keyof typeof cycleTurn.rules
export interface CycleTurnState extends DriveFrame, Vehicle, Indicators {
  world: 'cycle-turn'
  scenarioId: string
  riderKind: keyof typeof riderFootprints
  cyclistZ: number
  cyclistSpeed: number
  cruise: number
  yielding: boolean
  turning: boolean
  mirrorChecked: boolean
  shoulderChecked: boolean
  pendingPass?:PassSample
  events: (({ tick: number, rule: Rule } | SpeedEvent) & { closePass?:PassSample['closePass'] })[]
}

export function startCycleTurn(seed = cycleTurn.seed, variant: FileVariant<typeof cycleTurn> = cycleTurn.scenarios.standard): CycleTurnState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const [cyclist] = variant.traffic
  const cruise = cyclist.speed + sample * cyclist.speedSpread
  return {
    world: 'cycle-turn', scenarioId: variant.id, ...cycleTurn.spawn, heading: 0, tick: 0, gaze: 'forward', gear: 'D',
    signal: 'off', cancellationArmed: false, steering: 0, pedal: 0, brake: 0, outcome: 'driving',
    riderKind: cyclist.kind === 'scooter' ? 'scooter' : 'bicycle',
    cyclistZ: cyclist.z + sample * cyclist.spawnSpread, cyclistSpeed: cruise, cruise, yielding: false, turning: false,
    mirrorChecked: false, shoulderChecked: false, eventTick: null, events: [],
  }
}


export function alignedAfterCycleTurn(car: Pick<Vehicle,'x'|'heading'>) {
  return car.x > cycleTurn.map.trackX && Math.abs(car.heading - Math.PI / 2) < 0.17
}

export function riderCrossingDistance(s: CycleTurnState) {
  return s.cyclistZ - riderFootprints[s.riderKind].y - road.southEdge
}

// Contact with either edge still counts as occupying the crossing.
export function riderCrossing(s: CycleTurnState) {
  const half = riderFootprints[s.riderKind].y
  if (riderCrossingDistance(s) > 0) return 'approaching'
  if (s.cyclistZ + half < road.northEdge) return 'across'
  return 'crossing'
}

export function stepCycleTurn(prev: CycleTurnState, input: Input, version: Recording['version'] = cycleSpeedVersion): CycleTurnState {
  if (prev.outcome !== 'driving') return prev
  const tick = prev.tick + 1
  const car = moveVehicle(prev, input)
  const gaze = gazeTarget(input)
  const turning = prev.turning || car.heading > 0.12
  const mirrorChecked = prev.mirrorChecked || (!turning && gaze === 'mirror-right')
  const shoulderChecked = prev.shoulderChecked || (!turning && gaze === 'shoulder-right')
  const aligned = alignedAfterCycleTurn(car)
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
  const { trackX } = cycleTurn.map
  const footprint = riderFootprints[prev.riderKind]
  const enteringTrack = Math.abs(car.x - trackX) <= halfX + footprint.x
  const gap = prev.cyclistZ - footprint.y - (car.z + halfZ)
  const eastSpeed = car.speed * sin
  const clearTime = eastSpeed > 0 ? (trackX + footprint.x - car.x + halfX) / eastSpeed : Infinity
  const arrivalTime = prev.cyclistSpeed > 0 ? gap / prev.cyclistSpeed : Infinity
  const mustBrake = gap <= prev.cyclistSpeed ** 2 / 8 + 1 && arrivalTime <= clearTime + 0.25
  const yielding = enteringTrack && gap >= 0 && (prev.yielding || mustBrake)
  const cyclistSpeed = yielding ? Math.max(0, prev.cyclistSpeed - 4 / HZ) : Math.min(prev.cruise, prev.cyclistSpeed + 1.8 / HZ)
  const cyclistZ = prev.cyclistZ - cyclistSpeed / HZ
  if (yielding) record(prev.riderKind === 'scooter' ? 'scooterYield' : 'yield')
  const contact = roadUserContact(car, trackX, cyclistZ, prev.riderKind, version === 1 ? 1 : 2)
  const onRoute = insideTurnRoute(car, road, version >= 4)
  if (contact) record(prev.riderKind === 'scooter' ? 'scooterContact' : 'contact')
  if (version >= 7 && onTurnSolidLine(car,road)) record('solidLine')
  if (!onRoute) record(version >= 7 && exitsAgainstArrow(car,road) ? 'laneArrow' : 'route')
  const finished = car.x >= cycleTurn.triggers.finishX && aligned && car.speed > 0
  const outcome = contact ? 'collision' : !onRoute ? 'off-route' : finished ? 'finished' : tick >= cycleTurn.triggers.timeLimitSeconds * HZ ? 'timeout' : 'driving'
  let pendingPass=prev.pendingPass
  if (version>=cycleSpeedVersion) {
    const speed = firstSpeedEvent(events,tick,Math.abs(car.speed),turnStreet(prev.world,car).limit)
    if (speed) events = [...events,speed]
  }
  if (version>=34) {
    const rider={x:trackX,z:cyclistZ,heading:0}
    const pass=contact ? {} : trackClosePass(pendingPass,car,rider,prev.riderKind,road.exit.street.name,tick,outcome!=='driving')
    pendingPass=pass.active
    if (pass.completed) {
      const rule:Rule=prev.riderKind==='scooter' ? 'scooterNearMiss' : 'nearMiss'
      events=[...events,{tick:pass.completed.tick,rule,closePass:pass.completed.closePass}].sort((a,b)=>a.tick-b.tick)
    }
  }
  return {
    ...prev, ...car, ...lights,...(version>=34 && {pendingPass}), tick, gaze, turning, mirrorChecked, shoulderChecked, cyclistZ, cyclistSpeed,
    yielding, events, outcome, eventTick: events[0]?.tick ?? null,
  }
}
