import {course} from '../content/course-scenarios'
import {carHalfSize} from './collisions'
import {bodyPoint,HZ,moveVehicle,neutral,type Pose,type Vehicle} from './vehicle'

export const stopTargets={yellow:course.stopBay,blue:course.reverseBay,shift:course.shiftBay,corner:course.reverseCorner.bay}
type Target=keyof typeof stopTargets

// Near and far follow the intended approach, even when correcting a stop.
export function stopMargins(car:Pose,target:Target='yellow') {
  const bay=stopTargets[target]
  const c=Math.abs(Math.cos(car.heading)),s=Math.abs(Math.sin(car.heading))
  // The corner bay is approached along +x, the other bays along the z axis.
  const across=target==='corner'
  const halfX=carHalfSize.x*c+carHalfSize.y*s,halfZ=carHalfSize.y*c+carHalfSize.x*s
  const dx=car.x-bay.x,dz=car.z-bay.z
  const remaining=across ? -dx : target==='blue' ? -dz : dz
  const space=across ? bay.width/2-halfX : bay.length/2-halfZ
  const near=space-remaining,far=space+remaining
  const side=across ? bay.length/2-halfZ-Math.abs(dz) : bay.width/2-halfX-Math.abs(dx)
  return {near,far,side,inside:Math.min(near,far,side)>=0}
}

// Project the nearest point of the rotated car onto a line of the blue bay.
// For a parallel edge use its midpoint, so the line stays clear of the wheels.
export function parkingClearance(car:Pose) {
  const {near,far,side,inside}=stopMargins(car,'blue')
  if(!inside) return
  const gap=Math.min(near,far,side)
  const dx=gap===side ? (car.x<stopTargets.blue.x?-1:1) : 0
  const dz=dx ? 0 : gap===near ? -1 : 1
  const c=Math.cos(car.heading),s=Math.sin(car.heading)
  const from=bodyPoint(car,carHalfSize.x*Math.sign(dx*c+dz*s),carHalfSize.y*Math.sign(dz*c-dx*s))
  return {gap,from,to:{x:from.x+gap*dx,z:from.z+gap*dz}}
}

// Guidance only. Simulate releasing the accelerator and holding the brake,
// including residual throttle and brake lag. Do not advance the live car.
const braking={...neutral,brake:true}
export function stopPrompt(car:Vehicle,target:Target='yellow',manualGrade?:number) {
  if(!car.speed) return false
  const direction=Math.sign(car.speed)
  let predicted=car
  // The manual stop cue also asks for the clutch down, disconnecting residual throttle.
  const manual=manualGrade===undefined ? undefined : {coupling:0,grade:manualGrade}
  for(let i=0;i<2*HZ && predicted.speed!==0;i++)
    predicted=moveVehicle(predicted,braking,undefined,manual ? Infinity : undefined,undefined,undefined,manual)
  // At 9 m/s the yellow bay allows 2.8 m either side of centre. Aim 2.52 m
  // short so both immediate braking and a half-second response fit.
  const leadSeconds=target==='blue' || target==='corner' ? 0.18 : 0.28
  const axis=target==='corner' ? 'x' : 'z'
  return (predicted[axis]-stopTargets[target][axis])*direction<=Math.abs(car.speed)*leadSeconds ||
    (car.brake>0.05 && stopMargins(predicted,target).inside)
}
