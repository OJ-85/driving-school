import { stationPoint } from '../content/kamppi-station'
import { triggers } from '../content/lane-change.json'
import type { Gaze } from './observation'
import { HZ, type Signal, type Vehicle } from './vehicle'

export type ChangeFault='mirror'|'shoulder'|'signal'|'rear'|'front'
export interface StationChange {
  phase:'approach'|'changing'|'settled'
  mirror?:number
  shoulder?:number
}

export function changeReady(change:StationChange,tick:number,signal:Signal,since:number) {
  const oldest=tick-HZ*triggers.observationSeconds
  return {
    mirror:change.mirror!==undefined && change.mirror>=oldest,
    shoulder:change.shoulder!==undefined && change.shoulder>=oldest,
    signal:signal==='right' && tick-since>=HZ*triggers.signalLeadSeconds,
  }
}

// Use the local road heading so that following Kaivokatu's bends doesn't count as steering across.
export function advanceChange(prev:StationChange,car:Vehicle,at:number,right:number,gaze:Gaze,
  tick:number,signal:Signal,since:number,fault:(key:ChangeFault)=>void):StationChange {
  const angle=car.heading-stationPoint(at).heading
  const halfWidth=0.9*Math.abs(Math.cos(angle))+2.2*Math.abs(Math.sin(angle))
  const offset=right+1.75
  if (prev.phase==='settled') return right>=halfWidth ? prev : {phase:'changing'}
  if (prev.phase==='approach') {
    if (offset>=0.25 || (angle>=0.045 && car.speed>0)) {
      const ready=changeReady(prev,tick,signal,since)
      if (!ready.mirror) fault('mirror')
      if (!ready.shoulder) fault('shoulder')
      if (!ready.signal) fault('signal')
      return {...prev,phase:'changing'}
    }
    if (gaze==='mirror-right') return {...prev,mirror:tick}
    if (gaze==='shoulder-right') return {...prev,shoulder:tick}
    return prev
  }
  if (right>=halfWidth && Math.abs(angle)<0.10) return {...prev,phase:'settled'}
  if (signal!=='right') fault('signal')
  if (offset<0.12 && Math.abs(angle)<0.025) return {phase:'approach'}
  return prev
}
