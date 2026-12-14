import {bodyPoint,type Pose,type Input} from '../sim/vehicle'

// Input zero produces frame one. Pedal pressure in the simulation decays
// gradually after release, so it cannot identify separate presses.
export function brakePressed(inputs:readonly Input[],tick:number) {
  return !!inputs[tick-1]?.brake
}

export function brakeLine(frame:Pose & {tick:number},inputs:readonly Input[]) {
  if(!brakePressed(inputs,frame.tick)) return ''
  const left=bodyPoint(frame,-1.1,2.3),right=bodyPoint(frame,1.1,2.3)
  return `M${left.x} ${left.z} L${right.x} ${right.z}`
}

export function startedBraking(inputs:readonly Input[],tick:number) {
  return brakePressed(inputs,tick) && !brakePressed(inputs,tick-1)
}
