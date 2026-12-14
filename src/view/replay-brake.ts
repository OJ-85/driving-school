import type {Input} from '../sim/vehicle'

// Input zero produces frame one. Pedal pressure in the simulation decays
// gradually after release, so it cannot identify separate presses.
export function brakePressed(inputs:readonly Input[],tick:number) {
  return !!inputs[tick-1]?.brake
}

export function startedBraking(inputs:readonly Input[],tick:number) {
  return brakePressed(inputs,tick) && !brakePressed(inputs,tick-1)
}
