import junctions from '../content/junctions.json'
import { collisionEngine, type ClosePass } from './collisions'
import type { Pose } from './vehicle'

export interface PassSample {
  tick:number
  street:string
  position:{x:number,z:number}
  closePass:ClosePass
}
// Keep the closest sampled frame until the road users separate. Contact cancels the pending pass.
export function trackClosePass(previous:PassSample | null | undefined,car:Pose & {speed:number},other:Pose,kind:'bus'|'car'|'bicycle'|'scooter'|'ambulance',street:string,tick:number,ending:boolean,otherSpeed?:number):{active?:PassSample,completed?:PassSample} {
  const {nearMissClearance,nearMissSpeedKmh}=junctions.triggers
  let gap=Infinity
  // Include the diagonal of each body and the exit threshold before testing their outlines.
  const searchRadius = kind==='bus' ? 10 : kind==='ambulance' ? 6.5 : 6
  if (Math.hypot(car.x-other.x,car.z-other.z)<searchRadius) {
    const shapes=collisionEngine()
    gap=shapes.car.contactShape({x:car.x,y:car.z},car.heading,shapes[kind],{x:other.x,y:other.z},other.heading,nearMissClearance+0.25)?.distance ?? Infinity
  }
  if (gap<=0) return {}
  if (gap<=nearMissClearance && (!previous || gap<previous.closePass.gap)) {
    if (ending) return {}
    const closePass:ClosePass={gap,speedKmh:Math.abs(car.speed)*3.6}
    if (otherSpeed!==undefined) closePass.otherSpeedKmh=Math.abs(otherSpeed)*3.6
    return {active:{tick,street,position:{x:car.x,z:car.z},closePass}}
  }
  if (!previous) return {}
  // A wider exit threshold avoids splitting one encounter when the clearance fluctuates.
  if (gap>nearMissClearance+0.25 || ending && gap>previous.closePass.gap+0.0001)
    return Math.max(previous.closePass.speedKmh,previous.closePass.otherSpeedKmh ?? 0)>=nearMissSpeedKmh ? {completed:previous} : {}
  return ending ? {} : {active:previous}
}
