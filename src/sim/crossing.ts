import { crossingFile as crossings } from '../content/road-scenarios'
import { pedestrianRadius, rapierContact } from './collisions'
import { gazeTarget } from './observation'
import { followLane, HZ, type DriveFrame, type Input } from './vehicle'

export { crossings }
export type Crossing = keyof typeof crossings.scenarios
type Rule = keyof typeof crossings.rules
export interface CrossingState extends DriveFrame {
  world: 'crossing'
  crossing: Crossing
  pedal: number
  brake: number
  walkerX: number
  walkSpeed: number
  waitingForCar: boolean
  stoppedBeside: boolean
  events: { tick: number, rule: Rule }[]
}

const layout = crossings.map
const halfLength = 2.2
const bodyClearance = 0.9 + pedestrianRadius // Half car width plus the pedestrian's radius.
export const vanFront = layout.vanZ - layout.vanLength / 2
export const crossingEdge = layout.centerZ + layout.depth / 2

export function startCrossing(crossing: Crossing, seed: number): CrossingState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const [walker] = crossings.scenarios[crossing].traffic
  return {
    world: 'crossing', crossing, tick: 0, ...crossings.spawn, heading: 0,
    pedal: 0, brake: 0, gaze: 'forward', signal: 'off', outcome: 'driving', eventTick: null,
    walkerX: walker.x, walkSpeed: walker.speed + sample * walker.speedSpread, waitingForCar: false, stoppedBeside: false, events: [],
  }
}

// Car centre is measured ahead of the walking line along the direction of travel.
export function crossingEncounter(ahead: number, carX: number, previousX: number, speed: number, useRapier = true) {
  const nextX = Math.max(-5.4, previousX - speed / HZ)
  const nearSide = carX + bodyClearance
  const blocksWalkingLine = ahead + halfLength >= -0.7 && ahead - halfLength <= 0.25
  const obstructsWalker = blocksWalkingLine && previousX > nearSide && nextX <= nearSide + 0.55
  const walkerX = obstructsWalker ? previousX : nextX
  // In the crossing's local frame the pedestrian walks along z = 0.
  const contact = useRapier
    ? rapierContact({ x: carX, z: -ahead, heading: 0 }, walkerX, 0, 'pedestrian')
    : Math.abs(ahead) <= halfLength + 0.25 && Math.abs(walkerX - carX) <= bodyClearance
  return { walkerX, obstructsWalker, contact }
}

export function stepCrossing(previous: CrossingState, input: Input, useRapier = true): CrossingState {
  if (previous.outcome !== 'driving') return previous
  const motion = followLane(previous, input)
  const tick = previous.tick + 1
  const frontZ = motion.z - halfLength
  let events = previous.events
  function record(rule: Rule) {
    if (!events.some(event => event.rule === rule)) events = [...events, { tick, rule }]
  }

  const besideVan = frontZ >= vanFront && frontZ <= layout.vanZ + layout.vanLength / 2 + 2
  const screened = crossings.scenarios[previous.crossing].stoppedVan
  const stoppedBeside = previous.stoppedBeside || (screened && motion.speed === 0 && besideVan)
  if (screened && !stoppedBeside && previous.z - halfLength >= vanFront && frontZ < vanFront) record('pass')

  const { walkerX, obstructsWalker, contact } = crossingEncounter(layout.centerZ - motion.z, previous.x, previous.walkerX, previous.walkSpeed, useRapier)
  if (obstructsWalker) record('yield')
  if (contact) record('contact')
  const outcome = contact ? 'collision' : motion.z <= crossings.triggers.finishZ ? 'finished' : tick >= crossings.triggers.timeLimitSeconds * HZ ? 'timeout' : 'driving'
  return {
    ...previous, ...motion, tick, walkerX, waitingForCar: obstructsWalker, stoppedBeside, events, eventTick: events[0]?.tick ?? null, outcome,
    gaze: gazeTarget(input), signal: input.signal ?? previous.signal,
  }
}
