import course from '../content/practice-course.json'
import { gazeTarget } from './observation'
import { HZ, pedals, type DriveFrame, type Gear, type Input, type Pose } from './vehicle'

export { course }
export interface PracticeState extends DriveFrame {
  world: 'course'
  gear: Gear
  steering: number
  pedal: number
  brake: number
  phase: 'forward' | 'reverse'
  reverseEntry: boolean
  contact: 'edge' | 'cone' | null
}
export function startPractice(): PracticeState {
  return {
    world: 'course', ...course.spawn, heading: 0, speed: 0, tick: 0, gaze: 'forward',
    gear: 'P', steering: 0, pedal: 0, brake: 0, phase: 'forward', reverseEntry: false,
    contact: null, eventTick: null, outcome: 'driving',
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
  const { pedal, brake } = pedals(previous, input)
  let gear = previous.gear
  const canShift = input.brake && previous.speed === 0
  if (input.selectGear && (canShift || (input.selectGear === 'N' && gear !== 'P'))) gear = input.selectGear
  const steering = previous.steering + ((input.steer ?? 0) * 0.52 - previous.steering) * 0.065
  const thrust = gear === 'D' ? 2.6 : gear === 'R' ? -1.6 : 0
  const accelerated = previous.speed + thrust * pedal / HZ
  const slowing = (0.45 + brake * 7.2) / HZ
  const speed = gear === 'P' ? 0 : Math.max(-3, Math.min(9, Math.sign(accelerated) * Math.max(0, Math.abs(accelerated) - slowing)))
  // Kinematic bicycle with a 2.65 m wheelbase, integrated at the mid-step heading.
  const turn = speed * Math.tan(steering) / (2.65 * HZ)
  const bearing = previous.heading + turn / 2
  const pose = {
    x: previous.x + speed * Math.sin(bearing) / HZ,
    z: previous.z - speed * Math.cos(bearing) / HZ,
    heading: previous.heading + turn,
  }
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
    world: 'course', ...pose, tick, speed, steering, pedal, brake, gear, phase, reverseEntry, contact: hit,
    eventTick: hit ? tick : null, outcome, gaze: gazeTarget(input),
  }
}
