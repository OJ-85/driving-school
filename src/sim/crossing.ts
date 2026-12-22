import { advanceCondensation, fullMist, viewObscured, type Condensation } from './condensation'
import { crossingConditions } from '../content/crossing-road'
import type { AuthoredCrossing } from '../content/authored-scenario'
import { seasonalDeceleration, type SeasonalSurface } from '../content/seasonal-crossing'
import { brakingSurfaces } from '../content/braking-surfaces'
import { crossingFile, crossingRoad } from '../content/road-scenarios'
import { carHalfSize, pedestrianRadius, rapierContact, type ClosePass } from './collisions'
import { gazeTarget } from './observation'
import { firstSpeedEvent, type SpeedEvent } from './posted-speed'
import { driverEye, followLane, HZ, type DriveFrame, type Input } from './vehicle'

const van = crossingRoad.screened.van
export const crossings = { ...crossingFile, map:{ ...crossingFile.map, centerZ:crossingRoad.centerZ } }
export type Crossing = keyof typeof crossings.scenarios
type Rule = keyof typeof crossings.rules

export interface CrossingState extends DriveFrame {
  world: 'crossing'
  crossing: Crossing
  authored?: AuthoredCrossing
  glass?: Condensation
  surface?: 'snow' | 'wet'
  season?: SeasonalSurface
  pedal: number
  brake: number
  runStartedAt?: number | null
  walkerX: number
  walkSpeed: number
  waitingForCar: boolean
  stoppedBeside: boolean
  approachStop?: number
  events: ({closePass?:ClosePass} & ({tick:number,rule:Rule} | SpeedEvent))[]
}

const halfLength = carHalfSize.y
const bodyClearance = 0.9 + pedestrianRadius // Half car width plus the pedestrian's radius.
export const vanFront = crossingRoad.vanFront
export const crossingEdge = crossingRoad.edge
export const vanStopStart = van.z + van.length / 2 + 2
// Practice and replay only. A stop back at the spawn is not a stop on the
// final approach, and stopping at an open crossing is not a scoring rule.
export const approachRange = 7

export function crossingDistance(s:CrossingState) {
  const target=crossings.scenarios[s.crossing].stoppedVan ? vanFront : crossingEdge
  return s.z-halfLength-target
}

export function crossingEnvironment(frame: CrossingState) {
  return frame.authored?.conditions ?? crossingConditions(crossings.scenarios[frame.crossing])
}

export function walkerOnFarPavement(frame: CrossingState) {
  return frame.walkerX + pedestrianRadius <= crossingRoad.farKerbX
}

// Project the sight line from the cockpit to the pedestrian's torso through the
// parked van's cargo body. Both endpoints are at heights covered by that body.
export function vanSightObstruction(frame: CrossingState) {
  if (!crossings.scenarios[frame.crossing].stoppedVan) return
  const eye = driverEye(frame), cargo = van.cargo
  const front = cargo.z - cargo.length/2, rear = cargo.z + cargo.length/2
  if (eye.z < front) return
  const slope = (eye.x - frame.walkerX) / (eye.z - crossingRoad.centerZ)
  const xAt = (z:number) => frame.walkerX + (z - crossingRoad.centerZ) * slope
  const a = xAt(front), b = xAt(Math.min(eye.z, rear))
  const left=cargo.x-cargo.width/2, right=cargo.x+cargo.width/2
  if (Math.min(a,b)>right || Math.max(a,b)<left) return
  // The replay line ends where the driver's view first meets the rear or side of the van.
  const x=Math.max(left,Math.min(right,b))
  const z=x===b ? Math.min(eye.z,rear) : crossingRoad.centerZ+(x-frame.walkerX)/slope
  return {x,z}
}

export function vanScreensWalker(frame: CrossingState) {
  return vanSightObstruction(frame)!==undefined
}

export function crossingPosition(frame: CrossingState) {
  const front=frame.z-halfLength
  const road=crossings.scenarios[frame.crossing].stoppedVan ? crossingRoad.screened : crossingRoad.open
  return {entered:front<crossingEdge,passed:front<vanFront,onRoad:frame.walkerX<=road.right,
    cleared:frame.walkerX<frame.x-bodyClearance}
}

export function startCrossing(crossing: Crossing, seed: number, authored?: AuthoredCrossing): CrossingState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const [walker] = crossings.scenarios[crossing].traffic
  const variant = crossings.scenarios[crossing]
  const conditions = authored?.conditions ?? crossingConditions(variant)
  return {
    world: 'crossing', crossing, tick: 0, ...crossings.spawn, heading: 0,
    ...(authored && {authored, speed:authored.carKmh / 3.6}),
    ...('coldCabin' in variant && variant.coldCabin && {speed:0,glass:{moisture:fullMist,blower:false}}),
    ...(conditions === 'fog' && {surface:'wet'}), ...(conditions === 'snowfall' && {surface:'snow'}),
    ...((conditions === 'slush' || conditions === 'leaves') && {surface:'wet' as const, season:conditions}),
    ...('childRun' in variant && {runStartedAt:null}),
    pedal: 0, brake: 0, gaze: 'forward', signal: 'off', outcome: 'driving', eventTick: null,
    walkerX: crossingRoad.startX(variant, authored?.pavementOffset), walkSpeed: authored?.walkerSpeed ?? walker.speed + sample * walker.speedSpread,
    waitingForCar: false, stoppedBeside: false, events: [],
  }
}

// Car centre is measured ahead of the walking line along the direction of travel.
export function crossingEncounter(ahead: number, carX: number, previousX: number, speed: number, useRapier = true, endX = -5.4, canWait = true) {
  const nextX = Math.max(endX, previousX - speed / HZ)
  const nearSide = carX + bodyClearance
  const blocksWalkingLine = ahead + halfLength >= -0.7 && ahead - halfLength <= 0.25
  const obstructsWalker = canWait && blocksWalkingLine && previousX > nearSide && nextX <= nearSide + 0.55
  const walkerX = obstructsWalker ? previousX : nextX
  // In the crossing's local frame the pedestrian walks along z = 0.
  const contact = useRapier
    ? rapierContact({ x: carX, z: -ahead, heading: 0 }, walkerX, 0, 'pedestrian')
    : Math.abs(ahead) <= halfLength + 0.25 && Math.abs(walkerX - carX) <= bodyClearance
  return { walkerX, obstructsWalker, contact }
}

// Sample the body-to-body separation as it starts to open. Contact takes precedence at the caller.
export function crossingClosePass(ahead: number, carX: number, previousX: number, walkerX: number, carSpeed: number): ClosePass | undefined {
  const { nearMissClearance, nearMissSpeedKmh } = crossings.triggers
  const speedKmh = carSpeed * 3.6
  if (speedKmh < nearMissSpeedKmh || Math.abs(ahead) > halfLength + pedestrianRadius + nearMissClearance + carSpeed / HZ) return
  const clearance = (offset: number, x: number) => Math.hypot(
    Math.max(0, Math.abs(x - carX) - 0.9), Math.max(0, Math.abs(offset) - halfLength)) - pedestrianRadius
  const gap = clearance(ahead - carSpeed / HZ, previousX)
  if (gap > 0 && gap <= nearMissClearance && clearance(ahead, walkerX) > gap) return { gap, speedKmh }
}

export function crossingGrip({season,surface,z}:CrossingState) {
  return season ? seasonalDeceleration(season,z) : surface && brakingSurfaces[surface].deceleration
}

export function stepCrossing(previous: CrossingState, input: Input, useRapier = true, detectClosePass = useRapier, gradeSpeed = true): CrossingState {
  if (previous.outcome !== 'driving') return previous
  const grip = crossingGrip(previous)
  const motion = followLane(previous, input, grip === undefined ? undefined : grip - 0.45)
  const tick = previous.tick + 1
  const frontZ = motion.z - halfLength
  let events = previous.events
  function record(rule: Rule, closePass?: ClosePass) {
    if (!events.some(event => event.rule === rule)) events = [...events, { tick, rule, ...(closePass && {closePass}) }]
  }

  const glass = previous.glass && advanceCondensation(previous.glass,input.demister)
  if (glass && viewObscured(glass) && motion.speed > 0) record('mist')
  const besideVan = frontZ >= vanFront && frontZ <= vanStopStart
  const variant = crossings.scenarios[previous.crossing]
  const screened = variant.stoppedVan
  const stoppedBeside = previous.stoppedBeside || (screened && motion.speed === 0 && besideVan)
  const approachStop = !screened && previous.approachStop === undefined && previous.speed > 0 && motion.speed === 0 &&
    frontZ >= crossingEdge && frontZ <= crossingEdge + approachRange
  if (screened && !stoppedBeside && previous.z - halfLength >= vanFront && frontZ < vanFront) record('pass')

  const ahead = crossingRoad.centerZ - motion.z
  let runStartedAt = previous.runStartedAt
  if (runStartedAt === null && 'childRun' in variant &&
      (frontZ - crossingEdge <= variant.childRun.approachMetres || tick >= HZ * variant.childRun.maxWaitSeconds)) {
    runStartedAt = tick
  }
  const speed = runStartedAt === null ? 0 : previous.walkSpeed
  const { walkerX, obstructsWalker, contact } = crossingEncounter(ahead, previous.x, previous.walkerX,
    speed, useRapier, crossingRoad.endX, runStartedAt === undefined)
  if (obstructsWalker) record('yield')
  if (contact) record('contact')
  else if (detectClosePass) {
    const pass = crossingClosePass(ahead, previous.x, previous.walkerX, walkerX, motion.speed)
    if (pass) record('nearMiss', pass)
  }
  if (gradeSpeed) {
    const excess=firstSpeedEvent(events,tick,motion.speed,crossingRoad.lane.street.limit)
    if (excess) events=[...events,excess]
  }
  const outcome = contact ? 'collision' : motion.z <= crossings.triggers.finishZ ? 'finished' : tick >= crossings.triggers.timeLimitSeconds * HZ ? 'timeout' : 'driving'
  return {
    ...previous, ...(approachStop && {approachStop:tick}), ...(runStartedAt !== undefined && {runStartedAt}), ...(glass && {glass}), ...motion, tick, walkerX, waitingForCar: obstructsWalker, stoppedBeside, events, eventTick: events[0]?.tick ?? null, outcome,
    gaze: gazeTarget(input), signal: input.signal ?? previous.signal,
  }
}
