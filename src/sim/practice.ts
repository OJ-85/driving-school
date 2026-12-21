import { courseFile, course, drills, practiceTrack, reverseTrack, threePointTrack, type CourseVariant, type Drill } from '../content/course-scenarios'
import { advanceThreePoint, startThreePoint, type ThreePoint } from './three-point'
import { alignedAfterCorner, reverseGateProgress } from './reverse-corner'
import { roadScenarios } from '../content/road-scenarios'
import { advanceRain, startRain, type RainState } from './rain'
import { brakingSurfaces, type BrakingSurface, type EntrySpeed } from '../content/braking-surfaces'
import { courseContact, gateCones } from './course-collisions'
import { startAssists, standardAssists, moveWithAssists, type AssistRun } from './driver-assists'
import { shiftSequence } from './gear-change'
import { moveManual, startManual, type ManualLaunch } from './manual-launch'
import { advanceCorner, rutContact, type CornerRun } from './corner-course'
import {startExit,stepExit,type VehicleExit} from './vehicle-exit'
import { assignedChecks,inspectComponent,type TechnicalCheck } from './technical-inspection'
import { gazeTarget } from './observation'
import { HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Vehicle, type Input, type Pose } from './vehicle'

export { course, drills, gateCones }
export type { Drill, CourseVariant }
export const inspectionMirrors = ['mirror-left', 'mirror-center', 'mirror-right'] as const
export interface Cabin {
  door: boolean
  belt: boolean
  seat: 'seat-low' | 'seat-middle' | 'seat-high' | null
  technical?: TechnicalCheck[]
  mirrors: string[]
  mirrorResetTick?: number
}
export function uncheckedMirrors(cabin: Cabin) {
  return inspectionMirrors.filter(id => !cabin.mirrors.includes(id))
}
export function missingChecks(cabin: Cabin) {
  const missing: ('ovi' | 'istuin' | 'turvavyö' | 'peilit')[] = []
  if (!cabin.door) missing.push('ovi')
  if (!cabin.seat) missing.push('istuin')
  if (!cabin.belt) missing.push('turvavyö')
  if (uncheckedMirrors(cabin).length) missing.push('peilit')
  return missing
}
interface BrakingRun {
  surface: BrakingSurface
  entryKmh: EntrySpeed
  startTick: number | null
  startSpeed: number
  beforeBrake: number
  afterBrake: number
}
export interface PracticeState extends DriveFrame, Vehicle, Indicators {
  turn?: ThreePoint
  manual?: ManualLaunch
  assists?: AssistRun
  rain?: RainState
  cornerRun: CornerRun | null
  surface: BrakingSurface | null
  avoidanceStart: { tick: number, distance: number, speedKmh: number } | null
  braking: BrakingRun | null
  world: 'course'
  variant: CourseVariant
  drill: Drill
  exit?:VehicleExit
  cabin: Cabin
  gatesPassed: number
  sawMirror: boolean
  sawShoulder: boolean
  uncheckedReverseTick: number | null
  reverseStarted?: true
  phase: 'forward' | 'reverse'
  reverseEntry: boolean
  contact: 'edge' | 'cone' | null
}
export function startPractice(variant: CourseVariant = 'combined', entryKmh: EntrySpeed = 30,seed=courseFile.seed, raining = true): PracticeState {
  const { task: drill, start: spawn, surface, rutted, grade } = roadScenarios.courseById.get(drills[variant].id)!
  const manual = drill === 'manual' || drill === 'shifting'
  const rutStart = rutted ? {ruts: {...rutContact({...spawn,heading:0}), firstChange:null}} : {}
  const braking = drill === 'braking' && surface ? { surface, entryKmh, startTick: null, startSpeed: 0, beforeBrake: 0, afterBrake: 0 } : null
  return {
    ...(drill === 'threePoint' && {turn:startThreePoint()}),
    ...(variant === 'assistComparison' && {assists:startAssists(standardAssists)}),
    ...(manual && { manual: startManual(grade, spawn.z, drill === 'shifting') }),
    ...(grade > 0 && {parkingBrake:true}),
    ...(drill==='exit' && {exit:startExit(seed,0)}),
    world: 'course', drill, variant, surface, braking, ...(raining && drill === 'braking' && surface === 'wet' && {rain:startRain()}), x: spawn.x, z: spawn.z, heading: 0, speed: surface ? entryKmh / 3.6 : 0, tick: 0, gaze: 'forward',
    cornerRun: drill === 'corner' ? {entry:null, edge:null, ...rutStart} : null,
    gatesPassed: 0, avoidanceStart: null, sawMirror: false, sawShoulder: false, uncheckedReverseTick: null,
    cabin: { door: false, belt: false, seat: null, mirrors: [],
      ...((variant==='technical' || variant==='examInspection') && {technical:assignedChecks(seed,variant==='technical')}) },
    gear: manual ? 'N' : surface ? 'D' : 'P', steering: 0, pedal: 0, brake: 0, phase: drill === 'reverse' ? 'reverse' : 'forward', reverseEntry: false,
    contact: null, eventTick: null, outcome: 'driving', signal: 'off', cancellationArmed: false,
  }
}

function fits(pose: Pose, zone: typeof course.stopBay) {
  const sin = Math.abs(Math.sin(pose.heading))
  const cos = Math.abs(Math.cos(pose.heading))
  return Math.abs(pose.x - zone.x) + 0.9 * cos + 2.2 * sin <= zone.width / 2
    && Math.abs(pose.z - zone.z) + 2.2 * cos + 0.9 * sin <= zone.length / 2
}

// Preserve the contact geometry and rounding of recordings made before Rapier.
function legacyContact(pose: Pose, cones: number[][]): PracticeState['contact'] {
  if (!fits(pose, { x: 0, z: 0, width: course.width, length: course.length })) return 'edge'
  const sin = Math.sin(pose.heading)
  const cos = Math.cos(pose.heading)
  for (const [x, z] of cones) {
    const dx = x - pose.x
    const dz = z - pose.z
    const overX = Math.max(0, Math.abs(dx * cos + dz * sin) - 0.9)
    const overZ = Math.max(0, Math.abs(-dx * sin + dz * cos) - 2.2)
    if (overX ** 2 + overZ ** 2 <= 0.24 ** 2) return 'cone'
  }
  return null
}

function inspect(previous: PracticeState, input: Input): PracticeState {
  const tick = previous.tick + 1
  const gaze = gazeTarget(input)
  const cabin = { ...previous.cabin }
  const action = input.cabin
  if (action === 'door' || action === 'belt') cabin[action] = true
  if (action === 'seat-low' || action === 'seat-middle' || action === 'seat-high') {
    if (action !== cabin.seat && cabin.mirrors.length) {
      cabin.mirrorResetTick = tick
      cabin.mirrors = []
    }
    cabin.seat = action
  }
  if (cabin.seat && inspectionMirrors.some(mirror => mirror === gaze) && !cabin.mirrors.includes(gaze)) {
    cabin.mirrors = [...cabin.mirrors, gaze]
  }
  if(cabin.technical) cabin.technical=inspectComponent(cabin.technical,action,tick)
  const done = action === 'finish' && (!cabin.technical || cabin.technical.every(c=>c.answer))
  const mistake=cabin.technical?.find(c=>c.answer && c.answer.hold!==c.fault)
  const unsafe=done && cabin.technical?.some(c=>c.fault && c.answer?.hold===false)
  return { ...previous, tick, gaze, cabin,
    outcome: unsafe ? 'danger' : done ? 'finished' : tick >= HZ * courseFile.triggers.timeLimitSeconds ? 'timeout' : 'driving',
    eventTick: mistake?.answer?.tick ?? (done && missingChecks(cabin).length ? tick : null),
  }
}

export function steeringTarget(s: PracticeState) {
  return course.steeringGates[s.gatesPassed] ?? course.steeringBay
}

export function alignedInSteeringBay(pose:Pose) {
  return Math.cos(pose.heading)>Math.cos(0.25) && fits(pose,course.steeringBay)
}

// Aim through the centre of each gate and straighten on the final approach to the bay.
export function steeringGuide(s: PracticeState): -1 | 0 | 1 {
  const target = steeringTarget(s)
  const desired = Math.atan2(target.x - s.x, Math.max(2.5, s.z - target.z))
  const predicted = s.heading + 0.26 * s.speed * Math.tan(s.steering) / 2.65
  return predicted < desired - 0.045 ? 1 : predicted > desired + 0.045 ? -1 : 0
}

export function reverseChecksExpired(before:PracticeState,after:PracticeState) {
  return (before.sawMirror || before.sawShoulder) && !after.sawMirror && !after.sawShoulder
}

// Combined drives in recordings 1 and 2 only graded the two bay manoeuvres.
export const combinedVersion = 65
// Earlier standalone reversing drills kept observations through forward movement.
export const reverseVersion = 67
export function stepPractice(previous: PracticeState, input: Input,
  version: 1 | 2 | typeof combinedVersion | typeof reverseVersion = previous.drill==='reverse' ? reverseVersion : combinedVersion): PracticeState {
  if (previous.outcome !== 'driving') return previous
  if(previous.exit){
    const tick=previous.tick+1, exit=stepExit(previous.exit,input,tick)
    const outcome=exit.events.some(e=>e.rule==='traffic')?'danger':exit.leftAt!==null?'finished':
      tick-exit.startTick>=HZ*courseFile.triggers.timeLimitSeconds?'timeout':'driving'
    return {...previous,exit,tick,gaze:gazeTarget(input),outcome,eventTick:previous.eventTick ?? exit.events[0]?.tick ?? null}
  }
  if (previous.drill === 'inspection') return inspect(previous, input)
  const tick = previous.tick + 1
  const run = previous.braking
  const avoidance = previous.drill === 'avoidance'
  const grip = previous.cornerRun?.ruts?.grip ?? (previous.surface ? brakingSurfaces[previous.surface].deceleration : undefined)
  if (previous.manual?.hill && input.parkingBrake === undefined) input = { ...input, parkingBrake: previous.parkingBrake }
  const manualPose = previous.manual && moveManual(previous, previous.manual, input, tick)
  const pose = manualPose ?? (previous.assists && grip !== undefined ? moveWithAssists(previous,input,previous.assists,grip) : moveVehicle(previous, input, grip === undefined ? undefined : grip - 0.45,
    run ? Math.max(9, run.entryKmh / 3.6) : undefined, avoidance || previous.cornerRun ? grip : undefined))
  if (previous.turn) {
    const contact = courseContact(pose,false,threePointTrack)
    const lights = indicators(previous,input.signal,pose.steering)
    const gaze = gazeTarget(input)
    const {turn,outcome} = contact ? {turn:previous.turn,outcome:'collision' as const}
      : advanceThreePoint(previous.turn,pose,tick,gaze,previous.signal,fits(pose,course.threePoint.bay))
    return {...previous,...pose,...lights,tick,gaze,turn,contact,
      outcome:outcome==='driving' && tick>=HZ*courseFile.triggers.timeLimitSeconds ? 'timeout' : outcome,
      eventTick:previous.eventTick ?? turn.events[0]?.tick ?? (contact ? tick : null)}
  }
  if (previous.cornerRun) {
    const result = advanceCorner(previous.cornerRun, previous, pose, tick, courseFile.triggers.timeLimitSeconds)
    return { ...previous, ...pose, ...result, ...indicators(previous, input.signal, pose.steering),
      tick, gaze: gazeTarget(input), eventTick: result.cornerRun.edge ? tick : null }
  }
  let braking = run
  if (run) {
    const distance = Math.hypot(pose.x - previous.x, pose.z - previous.z)
    const started = run.startTick === null && input.brake && previous.speed > 0
    const startTick = started ? tick : run.startTick
    braking = { ...run, startTick, startSpeed: started ? previous.speed : run.startSpeed,
      beforeBrake: run.beforeBrake + (startTick === null ? distance : 0),
      afterBrake: run.afterBrake + (startTick !== null ? distance : 0) }
  }
  const { gear, speed } = pose
  const steeringDrill = previous.drill === 'steering'
  const reverseCorner = previous.variant === 'reverseCorner'
  const track = reverseCorner ? reverseTrack : practiceTrack(run?.entryKmh, avoidance, previous.drill === 'shifting')
  const hit = version === 1 && !avoidance && previous.drill !== 'shifting' && !reverseCorner
    ? legacyContact(pose, steeringDrill ? gateCones : course.cones) : courseContact(pose, steeringDrill, track)
  let gatesPassed = previous.gatesPassed
  const gates = avoidance ? course.avoidance.gates : course.steeringGates
  const gateWidth = avoidance ? course.avoidance.gateWidth : course.gateWidth
  const avoidanceStart = previous.avoidanceStart ?? (avoidance && input.steer && previous.speed > 0
    ? { tick, distance: previous.z - gates[0].z - 2.2, speedKmh: previous.speed * 3.6 } : null)
  const gate = gates[gatesPassed]
  let missedGate = false
  if (reverseCorner) {
    const progress = reverseGateProgress(gatesPassed, previous, pose)
    missedGate = progress.missed
    if (!hit && !missedGate) gatesPassed = progress.passed
  } else if ((steeringDrill || avoidance) && gate && previous.z > gate.z && pose.z <= gate.z) {
    const halfBody = 0.9 * Math.abs(Math.cos(pose.heading)) + 2.2 * Math.abs(Math.sin(pose.heading))
    missedGate = gear !== 'D' || Math.abs(pose.x - gate.x) + halfBody > gateWidth / 2
    if (!missedGate) gatesPassed++
  }
  const gaze = gazeTarget(input)
  // Keep the evidence for the first backward movement, even after another stop.
  const combined = previous.drill === 'combined' && previous.phase === 'reverse' && version === combinedVersion
  const checkReverse = (previous.drill === 'reverse' || combined) && !previous.reverseStarted
  const beforeReverse = checkReverse && previous.speed === 0 && previous.uncheckedReverseTick === null
  const freshChecks = checkReverse && (combined || version === reverseVersion)
  const movedForward = freshChecks && speed > 0
  const sawMirror = !movedForward && (previous.sawMirror || (beforeReverse && gaze.startsWith('mirror-')))
  const sawShoulder = !movedForward && (previous.sawShoulder || (beforeReverse && gaze.startsWith('shoulder-')))
  const uncheckedReverse = checkReverse && speed < 0 && !(sawMirror && sawShoulder)
  const stopped = speed === 0
  let phase = previous.phase
  const forwardStop = gear === 'D' && stopped && fits(pose, course.stopBay)
  if (previous.drill === 'combined' && phase === 'forward' && forwardStop) phase = 'reverse'
  const bay = reverseCorner ? course.reverseCorner.bay : course.reverseBay
  const inReverseBay = phase === 'reverse' && fits(pose, bay)
  const reverseEntry = inReverseBay && (previous.reverseEntry || (!fits(previous, bay) && speed < 0 && gear === 'R'))
  const parkedAfterTurn = reverseCorner && gear === 'P' && (gatesPassed === 2 || inReverseBay)
  let outcome: PracticeState['outcome'] = 'driving'
  if (hit) outcome = 'collision'
  else if (missedGate || (parkedAfterTurn && (!reverseEntry || gatesPassed !== 2 || !alignedAfterCorner(pose)))) outcome = 'off-route'
  else if (avoidance && gatesPassed === gates.length && pose.z + 2.2 * Math.abs(Math.cos(pose.heading)) +
    0.9 * Math.abs(Math.sin(pose.heading)) < gates[gates.length - 1].z) outcome = 'finished'
  else if (braking && braking.startTick !== null && stopped) outcome = 'finished'
  else if (manualPose?.manual.shift && manualPose.manual.running && gear === 'N' && stopped && fits(pose, course.shiftBay))
    outcome = manualPose.manual.shift.engagedAt.length === shiftSequence.length ? 'finished' : 'off-route'
  else if (!manualPose?.manual.shift && manualPose?.manual.launched && manualPose.manual.running && (!manualPose.manual.hill || input.parkingBrake) && gear === 'N' && stopped && fits(pose, course.stopBay)) outcome = 'finished'
  else if (previous.drill === 'stop' && forwardStop) outcome = 'finished'
  else if (steeringDrill && gatesPassed === course.steeringGates.length && gear === 'D' && stopped &&
    alignedInSteeringBay(pose)) outcome = 'finished'
  else if (reverseEntry && stopped && gear === 'P') outcome = 'finished'
  else if (tick >= HZ * courseFile.triggers.timeLimitSeconds) outcome = 'timeout'
  return {
    ...previous, ...pose, ...(previous.manual?.hill && {parkingBrake:input.parkingBrake}), ...indicators(previous, input.signal, pose.steering), tick, phase, reverseEntry, contact: hit,
    sawMirror, sawShoulder, gatesPassed, gaze, outcome, braking, avoidanceStart,
    ...(freshChecks && speed < 0 && {reverseStarted:true as const}),
    ...(previous.rain && { rain: advanceRain(previous.rain, tick, input.wipers) }),
    uncheckedReverseTick: previous.uncheckedReverseTick ?? (uncheckedReverse ? tick : null),
    eventTick: previous.eventTick ?? manualPose?.manual.stalls[0] ?? manualPose?.manual.hill?.rollbackTick ?? (hit || outcome === 'off-route' || uncheckedReverse ? tick : null),
  }
}
