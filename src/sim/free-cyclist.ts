import { freeCycleCrossing as path } from '../content/free-driving'
import cycleLesson from '../content/cycle-turn.json'
import crossingLesson from '../content/crossings.json'
import { rapierContact, riderFootprints } from './collisions'
import { HZ, type Vehicle } from './vehicle'

export interface FreeCyclist {
  x:number
  speed:number
  cruise:number
  started:boolean
  braking:boolean
  heldUp:boolean
  waitingSide:number
  yielded:boolean
}
export function startFreeCyclist(seed:number):FreeCyclist {
  const {speed,speedSpread}=cycleLesson.scenarios.standard.traffic[0]
  const sample=((Math.imul(seed,1664525)+1013904223)>>>0)/2**32
  return {x:path.startX,speed:0,cruise:speed+sample*speedSpread,started:false,braking:false,heldUp:false,waitingSide:0,yielded:false}
}

export function advanceFreeCyclist(prev:FreeCyclist,car:Vehicle) {
  const offset=car.z-path.z, side=Math.sign(offset)
  const onStreet=Math.abs(car.x)<=path.halfRoad
  const forward=Math.cos(car.heading)*car.speed
  const started=prev.started || onStreet && Math.abs(offset)<=22 && side*forward>0
  const sin=Math.abs(Math.sin(car.heading)), cos=Math.abs(Math.cos(car.heading))
  const halfX=0.9*cos+2.2*sin, halfZ=0.9*sin+2.2*cos
  const bike=riderFootprints.bicycle
  const occupiesPath=Math.abs(offset)<=halfZ+bike.x
  const gap=car.x-halfX-(prev.x+bike.y)
  const clearTime=Math.abs(forward)>0.01 ? (Math.sign(forward)*offset+halfZ+bike.x)/Math.abs(forward) : Infinity
  const braking=started && occupiesPath && gap>=0 && (prev.braking ||
    gap<=prev.speed**2/8+1 && gap/Math.max(0.1,prev.speed)<=clearTime+0.25)
  const remaining=path.endX-prev.x
  let speed=started ? Math.min(prev.cruise,prev.speed+1.8/HZ,Math.sqrt(4*remaining),remaining*HZ) : 0
  if (braking) speed=Math.min(Math.max(0,prev.speed-4/HZ),Math.max(0,gap-0.18)*HZ)
  const x=Math.min(path.endX,prev.x+speed/HZ)
  if (x===path.endX) speed=0
  const contact=Math.abs(x-car.x)<3.5 && Math.abs(offset)<3 && rapierContact(car,x,path.z,'bicycle',Math.PI/2)
  let waitingSide=prev.waitingSide
  const cyclistClear=x-bike.y>car.x+halfX
  if (!onStreet || Math.abs(offset)>22 || occupiesPath && !cyclistClear) waitingSide=0
  else if (started && Math.abs(offset)>halfZ+path.halfPath && Math.abs(offset)<15 &&
    Math.abs(car.speed)*3.6<crossingLesson.triggers.nearMissSpeedKmh && side*Math.cos(car.heading)>0.7 && !cyclistClear) waitingSide=side
  const heldUp=prev.heldUp || braking
  const yielded=prev.yielded || !heldUp && waitingSide!==0 && onStreet && waitingSide*offset<-(path.halfPath+halfZ) && cyclistClear
  return {rider:{x,speed,cruise:prev.cruise,started,braking,heldUp,waitingSide,yielded},contact}
}
