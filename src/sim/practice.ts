import course from '../content/practice-course.json'
import { gazeTarget } from './observation'
import { HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Vehicle, type Input, type Pose } from './vehicle'

export { course }
export interface PracticeState extends DriveFrame, Vehicle, Indicators {
  world: 'course'
  phase: 'forward' | 'reverse'
  reverseEntry: boolean
  contact: 'edge' | 'cone' | null
}
export function startPractice(): PracticeState {
  return {
    world: 'course', ...course.spawn, heading: 0, speed: 0, tick: 0, gaze: 'forward',
    gear: 'P', steering: 0, pedal: 0, brake: 0, phase: 'forward', reverseEntry: false,
    contact: null, eventTick: null, outcome: 'driving', signal: 'off', cancellationArmed: false,
  }
}

function fits(pose: Pose, zone: typeof course.stopBay) {
  const sin = Math.abs(Math.sin(pose.heading))
  const cos = Math.abs(Math.cos(pose.heading))
  return Math.abs(pose.x - zone.x) + 0.9 * cos + 2.2 * sin <= zone.width / 2
    && Math.abs(pose.z - zone.z) + 2.2 * cos + 0.9 * sin <= zone.length / 2
}

function contact(pose: Pose): PracticeState['contact'] {
  if (!fits(pose, { x: 0, z: 0, width: course.width, length: course.length })) return 'edge'
  const sin = Math.sin(pose.heading)
  const cos = Math.cos(pose.heading)
  for (const [x, z] of course.cones) {
    const dx = x - pose.x
    const dz = z - pose.z
    const overX = Math.max(0, Math.abs(dx * cos + dz * sin) - 0.9)
    const overZ = Math.max(0, Math.abs(-dx * sin + dz * cos) - 2.2)
    if (overX ** 2 + overZ ** 2 <= 0.24 ** 2) return 'cone'
  }
  return null
}

export function stepPractice(previous: PracticeState, input: Input): PracticeState {
  if (previous.outcome !== 'driving') return previous
  const tick = previous.tick + 1
  const pose = moveVehicle(previous, input)
  const { gear, speed } = pose
  const hit = contact(pose)
  const stopped = speed === 0
  let phase = previous.phase
  if (phase === 'forward' && gear === 'D' && stopped && fits(pose, course.stopBay)) phase = 'reverse'
  const inReverseBay = phase === 'reverse' && fits(pose, course.reverseBay)
  const reverseEntry = inReverseBay && (previous.reverseEntry || (!fits(previous, course.reverseBay) && speed < 0 && gear === 'R'))
  let outcome: PracticeState['outcome'] = 'driving'
  if (hit) outcome = 'collision'
  else if (reverseEntry && stopped && gear === 'P') outcome = 'finished'
  else if (tick >= HZ * course.timeLimitSeconds) outcome = 'timeout'
  return {
    world: 'course', ...pose, ...indicators(previous, input.signal, pose.steering), tick, phase, reverseEntry, contact: hit,
    eventTick: hit ? tick : null, outcome, gaze: gazeTarget(input),
  }
}
