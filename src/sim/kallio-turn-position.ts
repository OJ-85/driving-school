import { approachPosition, kallioTurnJunctions, plannedJunctionRadius, plannedRoadWidth } from '../content/kallio-route-drive'
import type { kallioTurnSignal } from './kallio-turn-signal'
import type { Vehicle } from './vehicle'

interface Sample {entry:string; tick:number; right:number; remaining:number; overlapsCentre:boolean}
export interface KallioTurnPosition {correct:number; sample?:Sample}
export interface TurnPositionEvent extends Sample {
  rule:'turnPosition'
  junction:string
  street:string
  sv:string|null
  side:'left'|'right'
}

// Use the last part of the actual incoming street, including any bends in its centreline.
// The exit confirms the manoeuvre later, but the replay should show the approach.
export const positioningDistance=12
const margin=0.2
export function checkTurnPosition(previous:KallioTurnPosition,turn:ReturnType<typeof kallioTurnSignal>,car:Vehicle,tick:number) {
  const {approach}=turn.tracker
  const {correct,sample}=previous
  const exit=turn.confirmed
  if (exit && sample?.entry===exit.entry) {
    const offset=sample.right-plannedRoadWidth/4
    // Allow the same 20 cm margin as the dedicated left-turn exercise.
    const misplaced=sample.overlapsCentre || (exit.side==='right' ? offset < -margin : offset>margin)
    if (!misplaced) return {state:{correct:correct+1}}
    const event:TurnPositionEvent={...sample,rule:'turnPosition',side:exit.side,junction:exit.junction,street:exit.street,sv:exit.sv}
    return {state:{correct},event}
  }
  if (!approach) return {state:{correct}}
  const entry=kallioTurnJunctions[approach.junction].entries[approach.entry]
  if (sample?.entry===entry.key) return {state:previous}
  const position=car.speed>0 && entry.road.direction===0 && approachPosition(car)
  if (!position || position.key!==entry.key || position.remaining>positioningDistance ||
      position.remaining<=plannedJunctionRadius || position.right<0) return {state:{correct}}
  const angle=car.heading-position.heading
  const halfWidth=0.9*Math.abs(Math.cos(angle))+2.2*Math.abs(Math.sin(angle))
  const overlapsCentre=position.right-halfWidth < -margin
  return {state:{correct,sample:{entry:position.key,right:position.right,remaining:position.remaining,tick,overlapsCentre}}}
}
