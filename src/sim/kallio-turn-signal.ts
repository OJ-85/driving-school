import { kallioTurnJunctions, plannedRoadWidth } from '../content/kallio-route-drive'
import { junctionManeuver } from '../content/kallio-routing'
import { indicators, type Indicators, type Signal, type Vehicle } from './vehicle'
import { signalAtTurnStart, signalDuringTurn, type SignalFault } from './turn-signal'

type Side=Exclude<Signal,'off'>
interface Approach {
  junction:number
  entry:number
  bend?:{side:Side; started:number; signalTick?:number; fault?:SignalFault}
}
export interface KallioSignals {since:number; correct:number; approach?:Approach}
export interface KallioSignalEvent {
  tick:number
  rule:'signal'
  junction:string
  street:string
  sv:string|null
  side:Side
  signalFault:SignalFault
  started:number
  signalLeadTicks?:number
}

// Observe the incoming and outgoing arms of the actual junction, independently of navigation.
function approaching(car:Vehicle):Approach|undefined {
  if (car.speed<=0) return
  for (const [index,junction] of kallioTurnJunctions.entries()) {
    const x=car.x-junction.x,z=car.z-junction.z
    if (x*x+z*z>15*15) continue
    // Capture the incoming arm before the driver reaches the centre of the junction.
    const entry=junction.entries.findIndex(a=>x*a.dx+z*a.dz < -4 && Math.abs(z*a.dx-x*a.dz)<=plannedRoadWidth/2 &&
      Math.cos(car.heading-a.heading)>0.92)
    if (entry>=0) return {junction:index,entry}
  }
}

export function kallioTurnSignal(car:Vehicle,previous:Indicators,tracker:KallioSignals,request:Signal|undefined,tick:number) {
  let approach=tracker.approach ?? approaching(car)
  let correct=tracker.correct, lights=indicators(previous,request,car.steering)
  let event:KallioSignalEvent|undefined
  let confirmed:{entry:string;exit:number;junction:string;side:Side;street:string;sv:string|null;started:number}|undefined
  if (approach) {
    const junction=kallioTurnJunctions[approach.junction],entry=junction.entries[approach.entry]
    const x=car.x-junction.x,z=car.z-junction.z
    const angle=Math.atan2(Math.sin(car.heading-entry.heading),Math.cos(car.heading-entry.heading))
    // Four metres into an exit arm, check both carriageway width and vehicle heading.
    const exit=car.speed>0 && junction.exits.find(a=>x*a.dx+z*a.dz>=4 && Math.abs(z*a.dx-x*a.dz)<=plannedRoadWidth/2 &&
      Math.cos(car.heading-a.heading)>=Math.cos(0.22))
    if (x*x+z*z>17*17 || car.speed<0) approach=undefined
    else {
      let bend=approach.bend
      if ((Math.abs(angle)>0.12 && car.speed>0) || (bend && Math.abs(angle)>=0.06)) {
        const side=angle<0 ? 'left' : 'right'
        lights=indicators(previous,request,car.steering,!!exit)
        const since=lights.signal===previous.signal ? tracker.since : tick
        if (bend?.side!==side) bend={side,started:tick,fault:signalAtTurnStart(lights.signal,side,tick-since)}
        else bend={...bend,fault:signalDuringTurn(bend.fault,lights.signal,side,!!exit)}
        if (lights.signal===side && bend.signalTick===undefined) bend={...bend,signalTick:since}
      } else if (bend && Math.abs(angle)<0.06) bend=undefined
      approach={...approach,bend}
      if (exit) {
        const side=junctionManeuver(entry.heading,exit.heading)
        if (exit.road.name && exit.road.name!==entry.road.name && bend?.side===side) {
          confirmed={entry:entry.key,exit:exit.road.id,junction:junction.id,side,street:exit.road.name,sv:exit.road.sv,started:bend.started}
          if (bend.fault) event={tick,rule:'signal',junction:junction.id,street:exit.road.name,sv:exit.road.sv,side,
            signalFault:bend.fault,started:bend.started,...(bend.fault==='late' && bend.signalTick!==undefined && {signalLeadTicks:bend.started-bend.signalTick})}
          else correct++
        }
        approach=undefined
      }
    }
  }
  return {lights,tracker:{since:lights.signal===previous.signal ? tracker.since : tick,correct,approach},event,confirmed}
}
