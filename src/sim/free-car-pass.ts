import junctions from '../content/junctions.json'
import { collisionEngine, type ClosePass } from './collisions'
import type { NeighbourCar } from './free-traffic'
import type { Pose, Vehicle } from './vehicle'

export interface FreePass {
  tick:number
  street:string
  position:{x:number,z:number}
  closePass:ClosePass
}
export interface FreeCarPass extends FreePass {
  actor:'torikatu' | 'market' | 'library'
}

// Keep the closest sampled frame until the road users separate. Contact cancels the pending pass.
export function checkFreePass(previous:FreePass | null | undefined,car:Vehicle,other:Pose,kind:'car'|'bicycle',street:string,tick:number,ending:boolean):{active?:FreePass,completed?:FreePass} {
  const {nearMissClearance,nearMissSpeedKmh}=junctions.triggers
  let gap=Infinity
  if (Math.hypot(car.x-other.x,car.z-other.z)<6) {
    const shapes=collisionEngine()
    gap=shapes.car.contactShape({x:car.x,y:car.z},car.heading,shapes[kind],{x:other.x,y:other.z},other.heading,nearMissClearance+0.25)?.distance ?? Infinity
  }
  if (gap<=0) return {}
  if (gap<=nearMissClearance && (!previous || gap<previous.closePass.gap)) {
    if (ending) return {}
    return {active:{tick,street,position:{x:car.x,z:car.z},closePass:{gap,speedKmh:Math.abs(car.speed)*3.6}}}
  }
  if (!previous) return {}
  // A wider exit threshold avoids splitting one encounter when the clearance fluctuates.
  if (gap>nearMissClearance+0.25 || ending && gap>previous.closePass.gap+0.0001)
    return previous.closePass.speedKmh>=nearMissSpeedKmh ? {completed:previous} : {}
  return ending ? {} : {active:previous}
}

export function checkFreeCarPasses(previous:readonly FreeCarPass[],car:Vehicle,traffic:readonly NeighbourCar[],street:string,tick:number,ending=false) {
  const active:FreeCarPass[]=[], completed:FreeCarPass[]=[]
  for (const other of traffic) {
    const actor=other.district ?? 'torikatu'
    const prior=previous.find(pass=>pass.actor===actor)
    const result=checkFreePass(prior,car,other,'car',street,tick,ending)
    if (result.active) active.push({...result.active,actor})
    if (result.completed) completed.push({...result.completed,actor})
  }
  return {active,completed}
}
