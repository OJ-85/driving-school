import {carHalfSize,riderFootprints,roadUserContact} from '../sim/collisions'
import {bodyPoint,type Pose} from '../sim/vehicle'

type Size=typeof carHalfSize
const radius=(size:Size)=>Math.hypot(size.x,size.y)

// A nearest pair on two disjoint rectangles always includes a corner of one.
// Project both sets of corners to the opposite body. This also works for old
// recordings that play without loading the physics engine.
export function nearbyGap(car:Pose & {outcome:string},other:Pose,kind:'car'|keyof typeof riderFootprints) {
  const size=kind==='car' ? carHalfSize : riderFootprints[kind]
  const range=10
  if(Math.hypot(car.x-other.x,car.z-other.z)>range+radius(carHalfSize)+radius(size)) return
  if(car.outcome==='collision' || roadUserContact(car,other.x,other.z,kind,1,other.heading))
    return {distance:0,path:''}

  let distance=Infinity,path=''
  function measure(from:Pose,a:Size,to:Pose,b:Size) {
    const c=Math.cos(to.heading),s=Math.sin(to.heading)
    for(const x of [-a.x,a.x]) for(const z of [-a.y,a.y]) {
      const corner=bodyPoint(from,x,z)
      const dx=corner.x-to.x,dz=corner.z-to.z
      const edge=bodyPoint(to,
        Math.max(-b.x,Math.min(b.x,dx*c+dz*s)),
        Math.max(-b.y,Math.min(b.y,dz*c-dx*s)))
      const gap=Math.hypot(edge.x-corner.x,edge.z-corner.z)
      if(gap<distance) {
        distance=gap
        path='M'+corner.x+' '+corner.z+' L'+edge.x+' '+edge.z
      }
    }
  }
  measure(car,carHalfSize,other,size)
  measure(other,size,car,carHalfSize)
  if(distance<=range) return {distance,path}
}
