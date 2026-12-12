import { kallioSharedPaths } from '../content/kallio-shared-paths'
import { plannedJunctionRadius, type RouteCrossing } from '../content/kallio-route-drive'
import { kallioWalker, kallioCrossings } from '../content/kallio-crossings'
import { rapierContact, riderFootprints } from './collisions'
import type { PassSample } from './close-pass'
import { startFreeCyclist } from './free-cyclist'
import { HZ, type Vehicle } from './vehicle'

const branch=kallioSharedPaths.find(path=>path.id===24304060)!
const crossing=kallioCrossings.find(site=>site.id===1525997449)!
// Ride on the right of the shared centreline, leaving space alongside the walking line.
const lane=branch.points.map(([x,z],i,points)=>{
  const a=points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)]
  const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz)
  return {x:x-dz/length,z:z+dx/length}
})
let length=0
const segments=lane.slice(1).map((b,i)=>{
  const a=lane[i], dx=b.x-a.x,dz=b.z-a.z, metres=Math.hypot(dx,dz)
  const start=length
  length+=metres
  return {...a,start,end:length,dx:dx/metres,dz:dz/metres,heading:Math.atan2(dx,-dz)}
})
const crossIndex=branch.points.findIndex(([x,z])=>x===crossing.point[0] && z===crossing.point[1])
const crossAt=segments[crossIndex-1].end
export const cyclistStopAt=crossAt-plannedJunctionRadius-riderFootprints.bicycle.y-0.6
export const cyclistPathEnd=length
export function kallioRiderPose(at:number) {
  const s=segments.find(s=>at<s.end) ?? segments[segments.length-1]
  const u=Math.max(0,Math.min(at,s.end)-s.start)
  return {x:s.x+s.dx*u,z:s.z+s.dz*u,heading:s.heading}
}

export interface KallioCyclist {
  at:number; speed:number; cruise:number; committed:boolean; stoppedCarTicks:number
  pass:PassSample|null
}
export function startKallioCyclist(seed:number):KallioCyclist {
  return {at:0,speed:0,cruise:startFreeCyclist(seed).cruise,committed:false,stoppedCarTicks:0,pass:null}
}
export function advanceKallioCyclist(prev:KallioCyclist,site:RouteCrossing,car:Vehicle,along:number,walkerX:number) {
  const remaining=site.at-along
  if (!prev.at && remaining>38) return prev
  // This rider waits for the pedestrian, then for a gap. A car that stops well back
  // for two more seconds also provides a gap. Once on the road, finish the crossing.
  const pedestrianClear=walkerX<=kallioWalker.endX
  const stoppedCarTicks=pedestrianClear && remaining>=8 && remaining<=38 && Math.abs(car.speed)<0.05 ? prev.stoppedCarTicks+1 : 0
  const x=car.x-crossing.point[0],z=car.z-crossing.point[1]
  const movingAway=(x*Math.sin(car.heading)-z*Math.cos(car.heading))*car.speed>=0
  const clearBehind=remaining< -6 && Math.hypot(x,z)>7 && movingAway
  const committed=prev.committed || prev.at>=cyclistStopAt-0.05 && pedestrianClear && (clearBehind || stoppedCarTicks>=2*HZ)
  const target=committed ? cyclistPathEnd : cyclistStopAt
  const gap=target-prev.at
  const v=Math.min(prev.cruise,prev.speed+1.8/HZ,Math.sqrt(4*gap),gap*HZ)
  const at=Math.min(target,prev.at+v/HZ)
  return {...prev,at,speed:at===target ? 0 : v,committed,stoppedCarTicks}
}
export function kallioCycleContact(car:Vehicle,pose:ReturnType<typeof kallioRiderPose>) {
  return Math.hypot(car.x-pose.x,car.z-pose.z)<4 && rapierContact(car,pose.x,pose.z,'bicycle',pose.heading)
}
