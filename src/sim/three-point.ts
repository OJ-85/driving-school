import {course} from '../content/course-scenarios'
import type {Gaze} from './observation'
import {wheelbase,type Signal,type Vehicle} from './vehicle'

export type TurnLeg = 'first' | 'back' | 'last'
export type TurnFault = 'mirror' | 'shoulder' | 'signal' | 'sequence' | 'finish'
export interface TurnEvent {leg:TurnLeg, tick:number, rule:TurnFault}
export interface ThreePoint {
  leg: TurnLeg
  started: boolean
  mirror: boolean
  shoulder: boolean
  events: TurnEvent[]
}

export function startThreePoint(leg:TurnLeg='first', events:TurnEvent[]=[]):ThreePoint {
  return {leg,started:false,mirror:false,shoulder:false,events}
}

const bay = course.threePoint.bay

// Only motion counts. Changing gear at rest cannot advance or skip a leg.
export function advanceThreePoint(previous:ThreePoint, car:Vehicle, tick:number, gaze:Gaze, signal:Signal, inside:boolean) {
  const {leg,started} = previous
  const turn = {...previous}
  const backing = leg === 'back'
  function record(rule:TurnFault) {
    turn.events = [...turn.events,{leg,tick,rule}]
  }
  function fail(rule:'sequence'|'finish') {
    record(rule)
    return {turn,outcome:'off-route' as const}
  }
  if (car.speed !== 0 && (car.speed < 0) !== backing) return fail('sequence')
  if (!started && car.speed===0) {
    const side = backing ? 'right' : 'left'
    turn.mirror ||= gaze === 'mirror-'+side
    turn.shoulder ||= gaze === 'shoulder-'+side
  } else if (!started) {
    turn.started = true
    if (!turn.mirror) record('mirror')
    if (!turn.shoulder) record('shoulder')
    if (leg === 'first' && signal !== 'left') record('signal')
  }
  // Stop across the centre on each side before starting the next movement.
  // A pause short of the target does not invalidate the attempt.
  if (started && car.speed === 0) {
    if (leg === 'first' && car.x < -0.4 && car.heading <= -1.1 && car.heading >= -1.65) {
      return {turn:startThreePoint('back',turn.events),outcome:'driving' as const}
    }
    if (backing && car.x > 0.4 && car.heading <= -1.68 && car.heading >= -2.25) {
      return {turn:startThreePoint('last',turn.events),outcome:'driving' as const}
    }
    if (leg === 'last' && car.z >= bay.z - bay.length / 2) {
      if (!inside || Math.abs(car.heading + Math.PI) > 0.20) return fail('finish')
      return {turn,outcome:'finished' as const}
    }
  }
  if ((leg === 'first' && car.heading < -1.65) || (backing && car.heading < -2.25)) return fail('sequence')
  if (car.z > bay.z + bay.length / 2) return fail('finish')
  return {turn,outcome:'driving' as const}
}

// Only the displayed cues use these estimates. Leave room for pedal lag and
// the driver's reaction. After a burst of gas, coast before asking for more.
export function threePointGuide(car:Vehicle, leg:TurnLeg) {
  const speed = Math.abs(car.speed)
  const travel = speed * speed / 15 + speed * 0.18
  const gas = speed < (car.pedal > 0.1 ? 1.15 : 0.65)
  if (leg !== 'last') {
    const backing = leg === 'back'
    const aim = backing ? 1.83 : 1.31
    const near = (backing ? car.x : -car.x) + travel > 0.45
    // Keep the stop cue while braking, even as the predicted travel falls.
    const brake = near && (-car.heading + travel / 4.64 >= aim || (car.brake > 0.05 && -car.heading >= aim-0.15))
    return {steer:backing ? 1 : -1, brake, gas:gas && !brake}
  }
  const desired = -Math.PI + Math.atan2(car.x - bay.x, Math.max(3, bay.z - car.z))
  // Allow for the driver's response as well as the steering returning to centre.
  const predicted = car.heading + 0.48 * speed * Math.tan(car.steering) / wheelbase
  const steer = predicted > desired + 0.045 ? -1 : predicted < desired - 0.045 ? 1 : 0
  const brake = car.z + travel >= bay.z || (car.brake > 0.05 && car.z >= bay.z - 1.5)
  return {steer, brake, gas:gas && !brake}
}
