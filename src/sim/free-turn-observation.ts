import { freeLanes } from '../content/free-driving'
import { isCheck, type Check, type Gaze } from './observation'
import type { assessTurnSignal } from './free-turn-signal'
import type { Vehicle } from './vehicle'

type Side='left'|'right'
type CheckKind='mirror'|'shoulder'
interface Bend {
  side:Side
  tick:number
  position:{x:number,z:number}
  checks:readonly Check[]
}
export interface TurnObservation {
  approach:number
  checks:readonly Check[]
  bend?:Bend
  demonstrated:boolean
}
export interface TurnObservationFault {
  rule:'turnObservation'
  side:Side
  missed:CheckKind
  tick:number
  street:string
  position:{x:number,z:number}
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
  if (turn.confirmed && bend) {
    const {side,tick,position,checks}=bend
    const mirror=checks.includes(side==='left' ? 'mirror-left' : 'mirror-right') || side==='left' && checks.includes('mirror-center')
    const shoulder=checks.includes(side==='left' ? 'shoulder-left' : 'shoulder-right')
    const street=freeLanes[currentLane].street.name
    if (!mirror) faults.push({rule:'turnObservation',missed:'mirror',side,tick,street,position})
    if (!shoulder) faults.push({rule:'turnObservation',missed:'shoulder',side,tick,street,position})
    demonstrated ||= mirror && shoulder
  }
  if (nearby && car.speed>=0 && isCheck(gaze) && !checks.includes(gaze)) checks=[...checks,gaze]
  return {state:{approach:turn.approachLane,checks,bend:turn.tracker.turn ? bend : undefined,demonstrated},faults}
}
