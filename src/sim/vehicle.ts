import type { Check, Gaze } from './observation'

export const HZ = 60
export type Gear = 'P' | 'R' | 'N' | 'D'
export interface Input {
  gas: boolean
  brake: boolean
  look: -1 | 0 | 1
  check?: Check
  steer?: -1 | 0 | 1
  selectGear?: Gear
}
export const neutral: Input = { gas: false, brake: false, look: 0 }

export interface Pose { x: number, z: number, heading: number }
export interface DriveFrame extends Pose {
  tick: number
  speed: number
  gaze: Gaze
  eventTick: number | null
  outcome: 'driving' | 'finished' | 'collision' | 'timeout'
}

// Heading increases clockwise from north (-z). Local x is right, positive z is aft.
export function bodyPoint(pose: Pose, x: number, z: number) {
  const c = Math.cos(pose.heading)
  const s = Math.sin(pose.heading)
  return { x: pose.x + x * c - z * s, z: pose.z + x * s + z * c }
}

export function pedals(previous: { pedal: number, brake: number }, input: Input) {
  return {
    pedal: previous.pedal + (Number(input.gas && !input.brake) - previous.pedal) * 0.065,
    brake: previous.brake + (Number(input.brake) - previous.brake) * 0.18,
  }
}
