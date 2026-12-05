import { trackClosePass, type PassSample } from './close-pass'
import type { NeighbourCar } from './free-traffic'
import type { Vehicle } from './vehicle'

export interface FreeCarPass extends PassSample {
  actor:'torikatu' | 'market' | 'library'
}

export function checkFreeCarPasses(previous:readonly FreeCarPass[],car:Vehicle,traffic:readonly NeighbourCar[],street:string,tick:number,ending=false) {
  const active:FreeCarPass[]=[], completed:FreeCarPass[]=[]
  for (const other of traffic) {
    const actor=other.district ?? 'torikatu'
    const prior=previous.find(pass=>pass.actor===actor)
    const result=trackClosePass(prior,car,other,'car',street,tick,ending)
    if (result.active) active.push({...result.active,actor})
    if (result.completed) completed.push({...result.completed,actor})
  }
  return {active,completed}
}
