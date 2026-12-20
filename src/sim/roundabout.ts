import type { FileVariant } from '../content/road-scenarios'
import { circulatingApproachM, type AuthoredRoundabout } from '../content/authored-scenario'
import { trackClosePass, type PassSample } from './close-pass'
import type { Recording } from './replay'
import { firstSpeedEvent, type SpeedEvent } from './posted-speed'
import { carHalfSize, roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { stepTwoLaneRoundabout, startTwoLaneDrive, type TwoLaneDrive } from './two-lane-roundabout'
import { circularPose, dualStartAngle, circulatingPose, innerBodyRadius, onRoundaboutRoad, roundaboutNetworkFor, roundabout, roundaboutRoute } from './roundabout-road'
import { bodyPoint, HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Pose, type Vehicle } from './vehicle'

export interface RoundaboutState extends DriveFrame, Vehicle, Indicators {
  dual?:TwoLaneDrive
  world: 'roundabout'
  scenarioId: string
  phase: 'approach' | 'ring' | 'past-first' | 'past-second' | 'exit'
  trafficCruise: number
  trafficDistance: number
  trafficSpeed: number
  braking: boolean
  pendingPass?: PassSample
  events: (({ tick: number, rule: keyof typeof roundabout.rules } | SpeedEvent) & {closePass?:PassSample['closePass']})[]
}
export function startRoundabout(seed = roundabout.seed, variant: FileVariant<typeof roundabout> = roundabout.scenarios.standard, draft?: AuthoredRoundabout): RoundaboutState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const [actor] = variant.traffic
  const trafficDistance = draft ? circulatingApproachM - draft.entryGapM : actor.distance + sample * actor.spawnSpread
  const trafficSpeed = draft ? draft.circulatingKmh / 3.6 : actor.speed
  const dual='layout' in variant ? {dual:startTwoLaneDrive(),...circularPose(variant.layout.innerLaneRadius,dualStartAngle),
    speed:variant.layout.startSpeed,steering:-Math.atan(2.65/variant.layout.innerLaneRadius),trafficDistance:-trafficDistance,phase:'ring' as const} : {}
  return {
    world: 'roundabout', scenarioId: variant.id, ...roundabout.spawn, heading: 0, tick: 0, gear: 'D', steering: 0, pedal: 0, brake: 0,
    speed:draft ? draft.carKmh / 3.6 : roundabout.spawn.speed,
    gaze: 'forward', signal: 'off', cancellationArmed: false, phase: 'approach', trafficDistance,
    trafficSpeed, trafficCruise: trafficSpeed, braking: false, events: [], eventTick: null, outcome: 'driving', ...dual,
  }
}

function touchesTraffic(car: Pose, actor: Pose, version: 1 | 2) {
  return roadUserContact(car, actor.x, actor.z, 'car', version, actor.heading)
}

// At the merge the entering car can cut across the lane before its centre reaches the ring.
function predictsMergeConflict(car: Vehicle, trafficDistance: number, trafficSpeed: number, version: 1 | 2) {
  const yawRate = car.speed * Math.tan(car.steering) / 2.65
  for (const seconds of [0.2, 0.4, 0.6, 0.8]) {
    const turn = seconds * yawRate
    const bearing = car.heading + turn / 2
    const future = {
      x: car.x + Math.sin(bearing) * car.speed * seconds,
      z: car.z - Math.cos(bearing) * car.speed * seconds,
      heading: car.heading + turn,
    }
    if (touchesTraffic(future, circulatingPose(trafficDistance + trafficSpeed * seconds), version)) return true
  }
  return false
}

export const roundaboutSpeedVersion = 74

export function roundaboutStreet(frame:Pose & {scenarioId:string}) {
  return roundaboutNetworkFor(frame.scenarioId).streetAt(bodyPoint(frame,0,-carHalfSize.y))
}

export function stepRoundabout(prev: RoundaboutState, input: Input, version: Recording['version'] = roundaboutSpeedVersion): RoundaboutState {
  if (prev.outcome !== 'driving') return prev
  const collisionVersion = version===1 ? 1 : 2
  const next = prev.dual ? stepTwoLaneRoundabout(prev,input,collisionVersion,version>=38)
    : stepSingleLaneRoundabout(prev,input,collisionVersion)
  if (version<38) return next
  const actor = circulatingPose(next.trafficDistance,next.scenarioId)
  const pass = next.outcome==='collision' ? {} : trackClosePass(prev.pendingPass,next,actor,'car',
    roundaboutNetworkFor(next.scenarioId).ring.name,next.tick,next.outcome!=='driving')
  if (pass.active) next.pendingPass = pass.active
  else delete next.pendingPass
  if (pass.completed) {
    const event = {tick:pass.completed.tick,rule:'nearMiss' as const,closePass:pass.completed.closePass}
    next.events = [...next.events,event].sort((a,b)=>a.tick-b.tick)
  }
  if (version>=roundaboutSpeedVersion) {
    const speed = firstSpeedEvent(next.events,next.tick,Math.abs(next.speed),roundaboutStreet(next).limit)
    if (speed) next.events = [...next.events,speed]
  }
  next.eventTick = next.events[0]?.tick ?? null
  return next
}

function stepSingleLaneRoundabout(prev:RoundaboutState,input:Input,version:1 | 2):RoundaboutState {
  const tick = prev.tick + 1
  const car = moveVehicle(prev, input)
  const radius = Math.hypot(car.x, car.z)
  const angle = Math.atan2(car.x, car.z)
  const {exitNumber,target} = roundaboutRoute(prev.scenarioId)
  const {dx,dz} = target.outgoing
  const along = car.x*dx + car.z*dz, right = car.z*dx - car.x*dz
  const alignment = Math.sin(car.heading)*dx - Math.cos(car.heading)*dz
  const signalFinished = along > roundabout.map.flareStart-1 && alignment > 0.96
  const lights = indicators(prev, input.signal, car.steering, signalFinished)
  let events = prev.events
  function record(rule: keyof typeof roundabout.rules) {
    if (!events.some(event => event.rule === rule)) events = [...events, { tick, rule }]
  }

  let phase = prev.phase
  if (phase === 'approach' && radius <= roundabout.map.outerRadius) phase = 'ring'
  if (exitNumber > 1 && phase === 'ring' && car.z < 0 && car.x > 0) {
    if (prev.signal === 'right' && lights.signal === 'right') record('early')
    phase = 'past-first'
  }
  if (exitNumber === 3 && phase === 'past-first' && car.x < 0 && car.z < 0) {
    if (prev.signal === 'right' && lights.signal === 'right') record('early')
    phase = 'past-second'
  }
  const lastPhase = exitNumber === 1 ? 'ring' : exitNumber === 2 ? 'past-first' : 'past-second'
  if (phase === lastPhase && along > roundabout.map.laneRadius && radius > roundabout.map.outerRadius) phase = 'exit'
  if (phase === 'exit' && !signalFinished && (lights.signal !== 'right' || (prev.phase !== 'exit' && prev.signal !== 'right'))) record('signal')

  const corners = [-0.9, 0.9].flatMap(x => [-2.2, 2.2].map(z => bodyPoint(car, x, z)))
  const occupiesLane = corners.some(p => Math.hypot(p.x,p.z) <= roundabout.map.laneRadius + 0.9)
  const tangentSpeed = car.speed * Math.sin(car.heading + angle)
  const gap = (angle + Math.PI) * roundabout.map.laneRadius - prev.trafficDistance - 4.4
  const closing = prev.trafficSpeed - tangentSpeed
  const needsBrake = closing > 0 && gap <= 1.4 + closing * 0.65 + closing ** 2 / 8
  const holdingGap = prev.braking && closing >= -0.1 && gap < 1.5 + prev.trafficSpeed
  const entering = car.z > 0 && angle < Math.PI/4 && radius < roundabout.map.outerRadius + (roundabout.map.flareStart - roundabout.map.flareEnd)
  const crossingAhead = entering && gap > -4.4 && predictsMergeConflict(car, prev.trafficDistance, prev.trafficSpeed, version)
  const braking = crossingAhead || (occupiesLane && car.z > 0 && gap > -1 && (holdingGap || needsBrake))
  const trafficSpeed = braking ? Math.max(0, prev.trafficSpeed - 4 / HZ) : Math.min(prev.trafficCruise, prev.trafficSpeed + 2 / HZ)
  const trafficDistance = prev.trafficDistance + trafficSpeed / HZ
  if (braking && (prev.phase === 'approach' || (phase === 'ring' && angle < Math.PI / 4))) record('yield')

  const contact = touchesTraffic(car, circulatingPose(trafficDistance), version)
  if (contact) record('contact')
  // The island can touch the middle of a side even when all four corners clear it.
  const cutsIsland = innerBodyRadius(car) < roundabout.map.islandRadius
  const outside = cutsIsland || corners.some(p => !onRoundaboutRoad(p)) ||
    corners.some(p => Math.abs(p.z) > roundabout.map.flareStart && p.x < 0) || corners.some(p => p.x*dx+p.z*dz > roundabout.map.flareStart && p.z*dx-p.x*dz < 0) || car.z > roundabout.spawn.z + 6
  const wrongWay = radius < roundabout.map.outerRadius && tangentSpeed < -0.8
  const wrongExit = phase !== 'approach' && (Math.abs(right) > roundabout.map.flareStart-1 || -along > roundabout.map.flareStart)
  if (outside) record('route')
  if (wrongWay) record('direction')
  if (wrongExit) record('exit')
  const finished = phase === 'exit' && along >= roundabout.triggers.finishDistance && right > 0 && alignment > 0.93 && car.speed > 0
  const outcome = contact ? 'collision' : outside || wrongWay || wrongExit ? 'off-route'
    : finished ? 'finished' : tick >= HZ * roundabout.triggers.timeLimitSeconds ? 'timeout' : 'driving'
  return { ...prev, ...car, ...lights, tick, phase, trafficSpeed, trafficDistance, braking,
    gaze: gazeTarget(input), events, eventTick: events[0]?.tick ?? null, outcome }
}
