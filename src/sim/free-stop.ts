import { freeStops } from '../content/free-driving'
import type { Lane } from '../content/road-network'
import { bodyPoint, type Pose, type Vehicle } from './vehicle'

export interface FreeStopState {
  stopped:boolean
  demonstrated:boolean
}

export function frontGap(pose:Pose,lane:Lane,setback:number) {
  const front=bodyPoint(pose,0,-2.2)
  return (lane.to.x-front.x)*lane.dx+(lane.to.z-front.z)*lane.dz-setback
}

// Use the same two-metre bumper tolerance and full stop as the dedicated STOP exercise.
export function checkFreeStop(previous:FreeStopState,before:Vehicle,car:Vehicle,lane:Lane,changedLane:boolean) {
  const sign=freeStops.get(lane)
  let stopped=previous.stopped, demonstrated=previous.demonstrated, missed=false
  if (sign) {
    const gap=frontGap(car,lane,sign.setback)
    if (gap>2) stopped=false
    else if (gap>=0 && car.speed===0) stopped=true
    if (gap<0 && frontGap(before,lane,sign.setback)>=0) {
      missed=!stopped
      demonstrated ||= stopped
      stopped=false
    }
  }
  return {state:{stopped:!changedLane && stopped,demonstrated},missed}
}
