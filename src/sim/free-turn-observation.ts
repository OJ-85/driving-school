import { freeLanes } from '../content/free-driving'
import { isCheck, turnCheck, type Check, type Gaze, type TurnCheck, type TurnObservationFault } from './observation'
export type { TurnObservationFault } from './observation'
import type { assessTurnSignal } from './free-turn-signal'
import type { Vehicle } from './vehicle'

type Side='left'|'right'
interface Bend {
  side:Side
  tick:number
  position:{x:number,z:number}
  checks:readonly Check[]
  late?:Partial<Record<TurnCheck,number>>
}
export interface TurnObservation {
  timed?:true
  approach:number
  checks:readonly Check[]
  bend?:Bend
  demonstrated:boolean
}
export function observeFreeTurn(previous:TurnObservation,turn:ReturnType<typeof assessTurnSignal>,car:Vehicle,gaze:Gaze,
  currentLane:number,tick:number) {
  const approach=freeLanes[turn.approachLane]
  const nearby=Math.hypot(car.x-approach.to.x,car.z-approach.to.z)<=35
  let checks=previous.approach===turn.approachLane && nearby ? previous.checks : []
  let bend=previous.bend, demonstrated=previous.demonstrated
  const faults:TurnObservationFault[]=[]
  // Freeze the evidence before reading this frame's gaze. The exit confirms which way the learner actually turned.
  const side=turn.confirmed ?? turn.started
  if (side && (turn.started || bend?.side!==side)) bend={side,tick,position:{x:car.x,z:car.z},checks}
  // Keep the first late glance for feedback only. Never change the frozen checks or an earlier replay frame.
  if (previous.timed && bend && car.speed>=0 && isCheck(gaze)) {
    const {side,checks,late}=bend
    const kind=turnCheck(side,gaze)
    if (kind && late?.[kind]===undefined && !checks.some(c=>turnCheck(side,c)===kind))
      bend={...bend,late:{...late,[kind]:tick}}
  }
  if (turn.confirmed && bend) {
    const {side,tick,position,checks,late}=bend
    const observed=checks.map(gaze=>turnCheck(side,gaze))
    const street=freeLanes[currentLane].street.name
    for (const missed of ['mirror','shoulder'] as const) {
      if (observed.includes(missed)) continue
      const checkedAt=late?.[missed]
      faults.push({rule:'turnObservation',missed,side,tick,street,position,...(checkedAt!==undefined && {checkedAt})})
    }
    demonstrated ||= !faults.length
  }
  if (nearby && car.speed>=0 && isCheck(gaze) && !checks.includes(gaze)) checks=[...checks,gaze]
  return {state:{...previous,approach:turn.approachLane,checks,bend:turn.tracker.turn ? bend : undefined,demonstrated},faults}
}
