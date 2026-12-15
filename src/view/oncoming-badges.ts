import {turnRoads} from '../content/road-scenarios'
import type {LeftTurnState} from '../sim/left-turn'

const road=turnRoads['left-turn']

// Keep the numbers legible in a wide view. Move a marker sideways if it
// would cover the learner's car or the other marker in a short queue.
export function oncomingBadges(frame:LeftTurnState,metresPerPixel:number) {
  const radius=Math.min(15*metresPerPixel,Math.max(1.55,9*metresPerPixel))
  const badges:{x:number,z:number,radius:number}[]=[]
  for(const {z} of frame.traffic) {
    let x=road.laneX-1.55-radius
    const clear=(otherX:number,otherZ:number,size:number)=>{
      const separation=radius+size+2*metresPerPixel
      const dz=z-otherZ
      if(Math.abs(dz)<separation && Math.abs(x-otherX)<separation) {
        x=Math.min(x,otherX-Math.sqrt(separation**2-dz**2))
      }
    }
    clear(frame.x,frame.z,2.6)
    if(badges.length) clear(badges[0].x,badges[0].z,radius)
    badges.push({x,z,radius})
  }
  return badges
}
