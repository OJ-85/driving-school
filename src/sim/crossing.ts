import crossings from '../content/crossings.json'
import { gazeTarget } from './observation'
import { followLane, HZ, type DriveFrame, type Input } from './vehicle'

export { crossings }
export type Crossing = 'walking' | 'screened'
type Rule = keyof typeof crossings.rules
export interface CrossingState extends DriveFrame {
  world: 'crossing'
  crossing: Crossing
  pedal: number
  brake: number
  walkerX: number
  walkSpeed: number
  stoppedBeside: boolean
  events: { tick: number, rule: Rule }[]
}

const layout = crossings.layout
const halfLength = 2.2
const bodyClearance = 0.9 + 0.25 // Half car width plus the pedestrian's radius.
export const vanFront = layout.vanZ - layout.vanLength / 2
export const crossingEdge = layout.centerZ + layout.depth / 2

export function startCrossing(crossing: Crossing, seed: number): CrossingState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  return {
    world: 'crossing', crossing, tick: 0, x: layout.playerX, z: layout.startZ, heading: 0, speed: 5.2,
    pedal: 0, brake: 0, gaze: 'forward', signal: 'off', outcome: 'driving', eventTick: null,
    walkerX: crossings[crossing].startX, walkSpeed: 1.05 + sample * 0.24, stoppedBeside: false, events: [],
  }
}

export function stepCrossing(previous: CrossingState, input: Input): CrossingState {
  if (previous.outcome !== 'driving') return previous
  const motion = followLane(previous, input)
  const tick = previous.tick + 1
  const frontZ = motion.z - halfLength
  let events = previous.events
  function record(rule: Rule) {
    if (!events.some(event => event.rule === rule)) events = [...events, { tick, rule }]
  }

  const besideVan = frontZ >= vanFront && frontZ <= layout.vanZ + layout.vanLength / 2 + 2
  const screened = previous.crossing === 'screened'
  const stoppedBeside = previous.stoppedBeside || (screened && motion.speed === 0 && besideVan)
  if (screened && !stoppedBeside && previous.z - halfLength >= vanFront && frontZ < vanFront) record('pass')

  // A pedestrian about to enter the player's path waits when the car blocks the crossing.
  // Once already alongside the car, the pedestrian keeps moving and actual overlap decides contact.
  const nextX = Math.max(-5.4, previous.walkerX - previous.walkSpeed / HZ)
  const nearSide = previous.x + bodyClearance
  // A bumper over the paint can still leave the actual walking line clear.
  const blocksWalkingLine = frontZ <= layout.centerZ + 0.25 + 0.45 && motion.z + halfLength >= layout.centerZ - 0.25
  const obstructsWalker = blocksWalkingLine && previous.walkerX > nearSide && nextX <= nearSide + 0.55
  if (obstructsWalker) record('yield')
  const walkerX = obstructsWalker ? previous.walkerX : nextX
  const contact = Math.abs(motion.z - layout.centerZ) <= halfLength + 0.25 && Math.abs(walkerX - previous.x) <= bodyClearance
  if (contact) record('contact')
  const outcome = contact ? 'collision' : motion.z <= layout.finishZ ? 'finished' : tick >= 90 * HZ ? 'timeout' : 'driving'
  return {
    ...previous, ...motion, tick, walkerX, stoppedBeside, events, eventTick: events[0]?.tick ?? null, outcome,
    gaze: gazeTarget(input), signal: input.signal ?? previous.signal,
  }
}
