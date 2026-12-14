import {course} from '../content/course-scenarios'
import {carHalfSize} from './collisions'
import {HZ,moveVehicle,neutral,type Pose,type Vehicle} from './vehicle'

export const stopTargets={yellow:course.stopBay,blue:course.reverseBay}
type Target=keyof typeof stopTargets

// Near and far follow the intended approach, even when correcting a stop.
export function stopMargins(car:Pose,target:Target='yellow') {
  const bay=stopTargets[target]
  const c=Math.abs(Math.cos(car.heading)),s=Math.abs(Math.sin(car.heading))
  const dz=(car.z-bay.z)*(target==='blue'?-1:1)
  const near=bay.length/2-(dz+carHalfSize.y*c+carHalfSize.x*s)
  const far=bay.length/2-(-dz+carHalfSize.y*c+carHalfSize.x*s)
  const side=bay.width/2-(Math.abs(car.x-bay.x)+carHalfSize.x*c+carHalfSize.y*s)
  return {near,far,side,inside:Math.min(near,far,side)>=0}
}

// Guidance only. Simulate releasing the accelerator and holding the brake,
// including residual throttle and brake lag. Do not advance the live car.
const braking={...neutral,brake:true}
export function stopPrompt(car:Vehicle,target:Target='yellow') {
  if(!car.speed) return false
  const direction=Math.sign(car.speed)
  let predicted=car
  for(let i=0;i<2*HZ && predicted.speed!==0;i++) predicted=moveVehicle(predicted,braking)
  // Give the player a little time to respond. Keep the cue through the stop
  // while the predicted position is still inside the target.
  return (predicted.z-stopTargets[target].z)*direction<=Math.abs(car.speed)*0.18 ||
    (car.brake>0.05 && stopMargins(predicted,target).inside)
}
