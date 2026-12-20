import type { CrossCar } from './junction-flow'
import { HZ } from './vehicle'

export const ambulanceBody = {x:1.04, y:2.85}

export function ambulanceEntering(actor: CrossCar, playerX:number) {
  return (actor.x-playerX)*actor.direction >= -(ambulanceBody.y+0.9)
}

export function ambulanceCleared(actor: CrossCar, playerX: number) {
  return (actor.x - playerX) * actor.direction > ambulanceBody.y + 0.9
}

export interface RearAmbulance {
  x:number
  z:number
  speed:number
  cruise:number
  braking:boolean
  passedAt:number | null
}

export function advanceRearAmbulance(actor:RearAmbulance, car:{x:number,z:number,speed:number,heading:number},
  halfX:number, halfZ:number, tick:number): RearAmbulance {
  const gap = actor.z-car.z-halfZ-ambulanceBody.y
  const sharesLane = Math.abs(car.x-actor.x) < halfX+ambulanceBody.x
  const forwardSpeed = car.speed*Math.cos(car.heading)
  // Follow at a safe distance until the learner has cleared the ambulance's lane.
  const target = sharesLane && actor.z >= car.z ? Math.max(0,Math.min(actor.cruise,forwardSpeed+(gap-3)*0.7)) : actor.cruise
  const speed = Math.max(actor.speed-6/HZ,Math.min(target,actor.speed+2/HZ))
  const z = actor.z-speed/HZ
  const passedAt = actor.passedAt ?? (z+ambulanceBody.y < car.z-halfZ ? tick : null)
  return {...actor,z,speed,braking:speed < actor.speed,passedAt}
}

export function emergencySignalPhase(tick: number) {
  return Math.floor(tick / (HZ / 2)) % 2
}
