import junctions from '../content/junctions.json'
import { collisionEngine, type ClosePass } from './collisions'
import type { NeighbourCar } from './free-traffic'
import type { Vehicle } from './vehicle'

export interface FreeCarPass {
  actor:'torikatu' | 'market' | 'library'
  tick:number
  street:string
  position:{x:number,z:number}
  closePass:ClosePass
}

// Keep the closest sampled frame until the cars separate. Contact cancels the pending pass.
export function checkFreeCarPasses(previous:readonly FreeCarPass[],car:Vehicle,traffic:readonly NeighbourCar[],street:string,tick:number,ending=false) {
  const active:FreeCarPass[]=[], completed:FreeCarPass[]=[]
  const {nearMissClearance,nearMissSpeedKmh}=junctions.triggers
  for (const other of traffic) {
    const actor=other.district ?? 'torikatu'
    const prior=previous.find(pass=>pass.actor===actor)
    // Two diagonally oriented car bodies can be close with centres over five metres apart.
    let gap=Infinity
    if (Math.hypot(car.x-other.x,car.z-other.z)<6) {
      const body=collisionEngine().car
      gap=body.contactShape({x:car.x,y:car.z},car.heading,body,{x:other.x,y:other.z},other.heading,nearMissClearance+0.25)?.distance ?? Infinity
    }
    if (gap<=0) continue
    if (gap<=nearMissClearance && (!prior || gap<prior.closePass.gap)) {
      active.push({actor,tick,street,position:{x:car.x,z:car.z},closePass:{gap,speedKmh:Math.abs(car.speed)*3.6}})
    } else if (prior) {
      // The wider exit threshold avoids counting small fluctuations as separate encounters.
      const separated=gap>nearMissClearance+0.25 || ending && gap>prior.closePass.gap+0.0001
      if (separated) {
        if (prior.closePass.speedKmh>=nearMissSpeedKmh) completed.push(prior)
      } else active.push(prior)
    }
  }
  return {active:ending ? [] : active,completed}
}
