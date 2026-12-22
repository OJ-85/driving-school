import type { Check, Gaze, HeadPose } from './observation'
import type { FreeDestination } from '../content/free-driving'

export const HZ = 60
export const wheelbase = 2.65
export const fullLock = 0.52
export const halfWheelTrack = 0.86
export const axlePositions = [-1.32, 1.35] as const
export type Gear = 'P' | 'R' | 'N' | 'D'
export type Signal = 'off' | 'left' | 'right'
export type CabinAction = 'door' | 'belt' | 'seat-low' | 'seat-middle' | 'seat-high' | 'inspect-component' | 'approve-component' | 'hold-component' | 'parking-brake' | 'stop-engine' | 'open-driver-door' | 'leave-vehicle' | 'finish'
export interface FogLights {
  frontFog?: boolean
  rearFog?: boolean
}
export interface Input extends FogLights {
  navigate?: FreeDestination
  manualGear?: 2 | 3
  clutch?: number | 'lift'
  restart?: boolean
  parkingBrake?: boolean
  parkingDisc?: number | 'none'
  horn?: boolean
  hazardLights?: boolean
  demister?: boolean
  wipers?: boolean
  highBeam?: boolean
  attention?: 'engage' | 'defer' | 'return'
  spotHazard?: boolean
  cabin?: CabinAction
  gas: boolean | number
  brake: boolean | number
  look: -1 | 0 | 1
  check?: Check
  head?: HeadPose
  steer?: number
  /** Set when steering and pedals come from a stick, wheel or trigger, which need no keyboard smoothing. */
  analog?: true
  selectGear?: Gear
  signal?: Signal
}
export const neutral: Input = { gas: false, brake: false, look: 0 }

export interface Pose { x: number, z: number, heading: number }
export interface DriveFrame extends Pose, FogLights {
  firstFogUseInClearWeather?: {tick:number, lights:'front'|'rear'|'both'}
  parkingBrake?: boolean
  horn?: boolean
  hazardsSince?: number | null
  tick: number
  signal: Signal
  speed: number
  gaze: Gaze
  eventTick: number | null
  outcome: 'driving' | 'finished' | 'collision' | 'danger' | 'timeout' | 'off-route'
}
// Both lamp pairs, dashboard arrows and the relay follow the same 60 Hz clock.
export function indicatorBeat(frame: Pick<DriveFrame,'tick' | 'signal' | 'hazardsSince'>) {
  if (frame.hazardsSince == null && frame.signal === 'off') return -1
  return Math.floor((frame.tick - (frame.hazardsSince ?? 0)) / 20)
}
// The parking brake holds the car with the accelerator down. Its moving braking
// force is limited to part of the available grip, with the service pedal taking priority.
function brakeDemand(footBrake: number, parkingBrake = false) {
  return parkingBrake ? Math.max(footBrake, 0.45) : footBrake
}
export const laneSpeedCap = 12
const rollingResistance = .45
const laneBraking = 7.2
// Steady pedal position for the comparison driver, after the pedal lag settles.
export function exampleBrakeDemand(deceleration:number,grip?:number) {
  const capacity=grip===undefined ? laneBraking : grip-rollingResistance
  return Math.min(1,Math.max(0,(deceleration-rollingResistance)/capacity))
}
// Lane-following lessons share the same longitudinal dynamics and pedal lag.
export function followLane(previous: { z: number, speed: number, pedal: number, brake: number }, input: Input, brakeDeceleration = laneBraking) {
  const { pedal, brake } = pedals(previous, input)
  const dt = 1 / HZ
  const thrust = input.parkingBrake ? 0 : 2.6 * pedal
  const speed = Math.max(0, Math.min(laneSpeedCap, previous.speed + (thrust - brakeDeceleration * brakeDemand(brake, input.parkingBrake) - rollingResistance) * dt))
  return { pedal, brake, speed, z: previous.z - speed * dt }
}

export interface Vehicle extends Pose {
  speed: number
  gear: Gear
  steering: number
  pedal: number
  brake: number
}

// Manoeuvre prompts only. After a burst of gas, coast before asking for more.
export function slowManoeuvreGas(car:Vehicle) {
  return Math.abs(car.speed) < (car.pedal > 0.1 ? 1.15 : 0.65)
}

export function steerToLane(s: Vehicle, targetX: number) {
  const desired = Math.max(-0.22, Math.min(0.22,(targetX-s.x)*0.22))
  const predicted = s.heading + 0.30*s.speed*Math.tan(s.steering)/wheelbase
  return predicted > desired+0.02 ? -1 : predicted < desired-0.02 ? 1 : 0
}

export function moveVehicle(previous: Vehicle, input: Input, brakeDeceleration = 7.2, maxForwardSpeed = 9, grip?: number, rollingResistance = 0.45, manual?: {coupling: number, grade: number}): Vehicle {
  const { pedal, brake } = pedals(previous, input)
  let gear = previous.gear
  const canShift = input.brake && previous.speed === 0
  if (input.selectGear && (canShift || (input.selectGear === 'N' && gear !== 'P'))) gear = input.selectGear
  const steering = previous.steering + ((input.steer ?? 0) * fullLock - previous.steering) * (input.analog ? 0.35 : 0.065)
  const thrust = gear === 'D' ? 2.6 : gear === 'R' ? -1.6 : 0
  // A slipping clutch transmits a fraction of first gear's idle and accelerator torque.
  const transmitted = manual ? manual.coupling * (0.28 + 0.72 * pedal) : pedal
  const downhill = manual?.grade ? 9.81 * Math.sin(Math.atan(manual.grade)) * Math.cos(previous.heading) : 0
  const accelerated = previous.speed + (input.parkingBrake ? 0 : thrust * transmitted / HZ) - downhill / HZ
  const slowing = (rollingResistance + brakeDemand(brake, input.parkingBrake) * brakeDeceleration) / HZ
  const heldOnSlope = downhill !== 0 && Math.abs(accelerated) <= slowing
  let speed = gear === 'P' || heldOnSlope ? 0 : Math.max(-3, Math.min(maxForwardSpeed, Math.sign(accelerated) * Math.max(0, Math.abs(accelerated) - slowing)))
  // Kinematic bicycle with a 2.65 m wheelbase, integrated at the mid-step heading.
  let turn = speed * Math.tan(steering) / (wheelbase * HZ)
  if (grip !== undefined) {
    // Limit acceleration first, then use the remaining friction for the turn (a = v × yaw rate).
    const longitudinal = Math.max(-grip, Math.min(grip, (speed - previous.speed) * HZ))
    if (Math.abs(speed - previous.speed) * HZ > grip) speed = previous.speed + longitudinal / HZ
    const lateral = Math.sqrt(Math.max(0, grip * grip - longitudinal * longitudinal))
    const turnLimit = speed === 0 ? 0 : lateral / (Math.abs(speed) * HZ)
    turn = Math.max(-turnLimit, Math.min(turnLimit, speed * Math.tan(steering) / (wheelbase * HZ)))
  }
  const bearing = previous.heading + turn / 2
  return {
    x: previous.x + speed * Math.sin(bearing) / HZ,
    z: previous.z - speed * Math.cos(bearing) / HZ,
    heading: previous.heading + turn, pedal, brake, speed, gear, steering,
  }
}

export interface Indicators { signal: Signal, cancellationArmed: boolean }
export function indicators(previous: Indicators, request: Signal | undefined, steering: number, canCancel = true): Indicators {
  const signal = request ?? previous.signal
  const signedSteer = steering * (signal === 'left' ? -1 : 1)
  const armed = signal !== 'off' && (signedSteer > 0.22 || (signal === previous.signal && previous.cancellationArmed))
  if (armed && canCancel && signedSteer < 0.06) return { signal: 'off', cancellationArmed: false }
  return { signal, cancellationArmed: armed }
}

// Heading increases clockwise from north (-z). Local x is right, positive z is aft.
export function bodyPoint(pose: Pose, x: number, z: number) {
  const c = Math.cos(pose.heading)
  const s = Math.sin(pose.heading)
  return { x: pose.x + x * c - z * s, z: pose.z + x * s + z * c }
}

export function driverEye(pose: Pose) {
  return bodyPoint(pose, -0.34, -0.45)
}

// Separating axes for the player body and another road user facing along the z axis.
export function overlapsRoadUser(pose: Pose, x: number, z: number, halfWidth: number, halfLength: number) {
  const c = Math.cos(pose.heading), s = Math.sin(pose.heading)
  const dx = x - pose.x, dz = z - pose.z
  const ac = Math.abs(c), as = Math.abs(s)
  return Math.abs(dx) < halfWidth + 0.9 * ac + 2.2 * as &&
    Math.abs(dz) < halfLength + 0.9 * as + 2.2 * ac &&
    Math.abs(dx * c + dz * s) < 0.9 + halfWidth * ac + halfLength * as &&
    Math.abs(-dx * s + dz * c) < 2.2 + halfWidth * as + halfLength * ac
}

// Keyboard pedals are on/off, so they ease in. Analog pedals already carry the driver's
// own movement and only get a short lag that hides frame-to-frame jitter.
export function pedals(previous: { pedal: number, brake: number }, input: Input) {
  return {
    pedal: previous.pedal + ((input.brake ? 0 : Number(input.gas)) - previous.pedal) * (input.analog ? 0.35 : 0.065),
    brake: previous.brake + (Number(input.brake) - previous.brake) * (input.analog ? 0.5 : 0.18),
  }
}
