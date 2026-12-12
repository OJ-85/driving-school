import { freeCrossing } from '../content/free-driving'
import crossingFile from '../content/crossings.json'
import { pedestrianRadius, rapierContact, type ClosePass } from './collisions'
import { HZ, type Pose } from './vehicle'

export interface FreeWalker {
  x:number
  speed:number
  started:boolean
  blocked:boolean
  yieldApproach:number
  yielded:boolean
}
export function startFreeWalker(seed:number,startX=freeCrossing.startX):FreeWalker {
  const {speed,speedSpread}=crossingFile.scenarios.walking.traffic[0]
  const sample=((Math.imul(seed,1664525)+1013904223)>>>0)/2**32
  return {x:startX,speed:speed+sample*speedSpread,started:false,blocked:false,yieldApproach:0,yielded:false}
}

// Distance from the pedestrian's body to the oriented car body.
function clearance(car:Pose,x:number,z:number) {
  const dx=x-car.x, dz=z-car.z, c=Math.cos(car.heading), s=Math.sin(car.heading)
  const lateral=Math.max(0,Math.abs(dx*c+dz*s)-0.9)
  const longitudinal=Math.max(0,Math.abs(dz*c-dx*s)-2.2)
  return Math.hypot(lateral,longitudinal)-pedestrianRadius
}

const defaultCrossing={...freeCrossing,triggerDistance:30,yieldDistance:16}
type MovingCar=Pose & {speed:number}
export function advanceFreeWalker(prev:FreeWalker,previousCar:MovingCar,car:MovingCar,crossing=defaultCrossing) {
  const offset=car.z-crossing.z
  const onStreet=Math.abs(car.x)<=crossing.halfWidth
  const approaching=onStreet && offset*Math.cos(car.heading)*car.speed>0
  const started=prev.started || approaching && Math.abs(offset)<=crossing.triggerDistance
  const next=started ? Math.max(crossing.endX,prev.x-prev.speed/HZ) : prev.x
  const nearby=Math.abs(offset)<4
  // Leave half a metre before the side of a vehicle that occupies the walking line.
  const blocked=nearby && next<prev.x && clearance(car,next,crossing.z)<0.55 && clearance(car,next,crossing.z)<clearance(car,prev.x,crossing.z)
  const x=blocked ? prev.x : next
  const contact=nearby && rapierContact(car,x,crossing.z,'pedestrian')
  let pass:ClosePass | undefined
  const speedKmh=Math.abs(previousCar.speed)*3.6
  if (nearby && !contact && speedKmh>=crossingFile.triggers.nearMissSpeedKmh) {
    const gap=clearance(previousCar,prev.x,crossing.z)
    if (gap>0 && gap<=crossingFile.triggers.nearMissClearance && clearance(car,x,crossing.z)>gap) pass={gap,speedKmh}
  }
  // A slow approach or a stop earns credit after both road users clear the conflict point.
  const side=Math.sign(offset)
  let yieldApproach=prev.yieldApproach
  if (!onStreet || Math.abs(offset)>30) yieldApproach=0
  else if (started && Math.abs(car.speed)*3.6<crossingFile.triggers.nearMissSpeedKmh && Math.abs(offset)>=4 && Math.abs(offset)<=crossing.yieldDistance &&
    side*Math.cos(car.heading)>0.7 && (prev.x-car.x)>-1.15) yieldApproach=side
  const leftCrossing=yieldApproach!==0 && yieldApproach*(previousCar.z-crossing.z)>=-4 && yieldApproach*offset < -4
  const yielded=prev.yielded || leftCrossing && onStreet && x<car.x-1.15
  return {walker:{x,speed:prev.speed,started,blocked,yieldApproach,yielded},contact,pass}
}
