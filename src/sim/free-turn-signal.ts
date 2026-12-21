import { freeLanes } from '../content/free-driving'
import type { Lane } from '../content/road-network'
import { indicators, type Indicators, type Signal, type Vehicle } from './vehicle'
import { signalAtTurnStart, signalDuringTurn, type SignalFault } from './turn-signal'

export type { SignalFault } from './turn-signal'
export interface SignalTiming {
  side:Exclude<Signal,'off'>
  started:number
  changedAt?:number
}
interface Turn {
  approachLane: number
  side: Exclude<Signal,'off'>
  fault?: SignalFault
  timing?: SignalTiming
}
export interface TurnSignals {
  timed?:true
  since: number
  demonstrated: boolean
  turn?: Turn
}

const startAngle = 0.12
const alignedWithExit = Math.PI / 2 - 0.22

// Only an exit onto a different street counts. Ignore swerves and missed navigation cues.
export function confirmedTurn(approach:Lane,current:Lane,speed:number) {
  const cross=approach.dx*current.dz-approach.dz*current.dx
  if(current.from===approach.to && cross!==0 && speed>0) return cross<0 ? 'left' : 'right'
}

export function assessTurnSignal(previous:Indicators, tracker:TurnSignals, car:Vehicle, request:Signal | undefined,
  previousLane:number, currentLane:number, tick:number) {
  const approachLane=tracker.turn?.approachLane ?? previousLane
  const approach=freeLanes[approachLane], current=freeLanes[currentLane]
  const dx=Math.sin(car.heading), dz=-Math.cos(car.heading)
  const angle=Math.atan2(approach.dx*dz-approach.dz*dx,approach.dx*dx+approach.dz*dz)
  const nearJunction=Math.hypot(car.x-approach.to.x,car.z-approach.to.z)<16
  const bending=nearJunction && Math.abs(angle)>startAngle && car.speed>=0
  // A steering correction midway through a bend should not cancel the driver's signal.
  const aligned=Math.abs(angle)>=alignedWithExit
  const lights=indicators(previous,request,car.steering,!bending || aligned)
  const since=lights.signal===previous.signal ? tracker.since : tick
  let started:Turn['side'] | undefined, confirmed:Turn['side'] | undefined
  let turn=tracker.turn
  if (bending) {
    const side=angle<0 ? 'left' : 'right'
    if (turn?.side!==side) {
      started=side
      turn={approachLane,side,fault:signalAtTurnStart(lights.signal,side,tick-since)}
      if (tracker.timed) turn.timing={started:tick,side,...(lights.signal!=='off' && {changedAt:since})}
    } else {
      const fault=signalDuringTurn(turn.fault,lights.signal,side,aligned)
      // Remember the change that caused the finding, even if the driver corrects it before the exit.
      if (turn.fault!==fault) turn={...turn,fault,...(turn.timing && {timing:{...turn.timing,changedAt:since}})}
    }
  } else if (current===approach && (!nearJunction || Math.abs(angle)<startAngle/2)) {
    turn=undefined
  }
  let fault:SignalFault | undefined, demonstrated=tracker.demonstrated
  let timing:SignalTiming | undefined
  if (current!==approach && (aligned || !bending || !turn)) {
    const side=confirmedTurn(approach,current,car.speed)
    if (side) {
      confirmed=side
      fault=turn?.side===side ? turn.fault : 'missing'
      if (turn?.side===side) timing=turn.timing
      if (!fault) demonstrated=true
    }
    turn=undefined
  }
  return {lights,tracker:{...tracker,since,demonstrated,turn},fault,timing,approachLane,started,confirmed}
}
