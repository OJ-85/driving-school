import { freeLanes } from '../content/free-driving'
import { HZ, indicators, type Indicators, type Signal, type Vehicle } from './vehicle'

export type SignalFault = 'missing' | 'late' | 'wrong' | 'cancelled'
interface Turn {
  approachLane: number
  side: Exclude<Signal,'off'>
  fault?: SignalFault
}
export interface TurnSignals {
  since: number
  demonstrated: boolean
  turn?: Turn
}

// Half a second of advance notice is a simulator scoring threshold.
const advanceTicks = HZ / 2
const startAngle = 0.12
const alignedWithExit = Math.PI / 2 - 0.22

function initialFault(signal:Signal, side:Turn['side'], lead:number):SignalFault | undefined {
  if (signal==='off') return 'missing'
  if (signal!==side) return 'wrong'
  if (lead<advanceTicks) return 'late'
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
      turn={approachLane,side,fault:initialFault(lights.signal,side,tick-since)}
    } else if (turn.fault==='missing' && lights.signal!=='off') {
      turn={...turn,fault:lights.signal===side ? 'late' : 'wrong'}
    } else if (!turn.fault && lights.signal!==side && !aligned) {
      turn={...turn,fault:lights.signal==='off' ? 'cancelled' : 'wrong'}
    }
  } else if (current===approach && (!nearJunction || Math.abs(angle)<startAngle/2)) {
    turn=undefined
  }
  let fault:SignalFault | undefined, demonstrated=tracker.demonstrated
  if (current!==approach && (aligned || !bending || !turn)) {
    const cross=approach.dx*current.dz-approach.dz*current.dx
    // Score only a confirmed exit onto a different street. A swerve or missed navigation cue is not a turn.
    if (current.from===approach.to && cross!==0 && car.speed>0) {
      const side=cross<0 ? 'left' : 'right'
      confirmed=side
      fault=turn?.side===side ? turn.fault : 'missing'
      if (!fault) demonstrated=true
    }
    turn=undefined
  }
  return {lights,tracker:{since,demonstrated,turn},fault,approachLane,started,confirmed}
}
