import busStop from '../content/bus-stop.json'
import { busRoad, type FileVariant } from '../content/road-scenarios'
import { trackClosePass, type PassSample } from './close-pass'
import type { Recording } from './replay'
import { busHalfSize, carHalfSize, roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, followLane, type DriveFrame, type Input } from './vehicle'

export { busStop }
type Phase = 'arriving' | 'boarding' | 'indicating' | 'leaving' | 'route'
type Rule = keyof typeof busStop.rules
export interface BusStopState extends DriveFrame {
  world:'bus-stop'
  scenarioId:string
  pedal:number
  brake:number
  busX:number
  busZ:number
  busHeading:number
  busSpeed:number
  phase:Phase
  phaseTick:number
  dwellTicks:number
  approachingAtSignal:boolean
  waiting:boolean
  pendingPass?:PassSample
  events:ReadonlyArray<{tick:number,rule:Rule,closePass?:PassSample['closePass']}>
}

// Longitudinal distances for the signal decision and headway check.
// The replay measures the rotated bodies separately for close passes.
export function busRearGap(z:number,busZ:number) {
  return z-carHalfSize.y-(busZ+busHalfSize.y)
}
export function pastBus(z:number,busZ:number) {
  return z+carHalfSize.y < busZ-busHalfSize.y
}

// Smooth paths meet the lane and the bay with the bus facing along the kerb.
function busPose(z:number, phase:Phase) {
  const {stopZ, turnDistance} = busStop.map
  const arriving = phase === 'arriving'
  const progress = Math.max(0, Math.min(1, arriving ? 1-(z-stopZ)/turnDistance : (stopZ-z)/turnDistance))
  const blend = progress*progress*(3-2*progress)
  const offset = busRoad.bay.x-busRoad.lane.start.x
  const x = busRoad.lane.start.x + offset*(arriving ? blend : 1-blend)
  const heading = Math.atan((arriving ? 1 : -1)*offset*6*progress*(1-progress)/turnDistance)
  return {busX:x,busZ:z,busHeading:heading}
}

export function startBusStop(seed:number, variant:FileVariant<typeof busStop>): BusStopState {
  const [bus] = variant.traffic
  const phase = bus.speed > 0 ? 'arriving' : 'boarding'
  const sample = ((Math.imul(seed,1664525)+1013904223) >>> 0) / 2**32
  return {world:'bus-stop',scenarioId:variant.id,...busStop.spawn,z:variant.startZ,heading:0,signal:'off',gaze:'forward',
    tick:0,pedal:0,brake:0,phase,phaseTick:0,busSpeed:bus.speed,...busPose(bus.z,phase),
    dwellTicks:Math.round((bus.dwellSeconds+sample*0.6)*HZ),approachingAtSignal:false,waiting:false,
    events:[],eventTick:null,outcome:'driving'}
}

export function stepBusStop(prev:BusStopState,input:Input,version:Recording['version']=41): BusStopState {
  if (prev.outcome !== 'driving') return prev
  const tick = prev.tick+1, car = followLane(prev,input), {stopZ, turnDistance} = busStop.map
  let {phase, phaseTick, busSpeed, busZ, approachingAtSignal} = prev
  let waiting = false, events = prev.events
  function enter(next:Phase) { phase = next; phaseTick = tick }
  function record(rule:Rule) {
    if (!events.some(event => event.rule === rule)) events = [...events,{tick,rule}]
  }
  const gap = busRearGap(car.z,busZ)
  if (phase === 'arriving') {
    busSpeed = Math.min(busSpeed, Math.sqrt(2*1.35*Math.max(0,busZ-stopZ)))
    busZ = Math.max(stopZ,busZ-busSpeed/HZ)
    if (busZ === stopZ) { busSpeed = 0; enter('boarding') }
  } else if (phase === 'boarding' && tick-phaseTick >= prev.dwellTicks) {
    approachingAtSignal = gap > 0
    enter('indicating')
  } else if (phase === 'indicating') {
    // Defer entry if the learner is alongside or will reach the rear during the merge.
    waiting = !pastBus(car.z,busZ) && (gap <= 0 || (car.speed > 0.3 && gap < 2.8*car.speed))
    if (approachingAtSignal && gap <= 0) record('yield')
    if (tick-phaseTick >= HZ && !waiting) enter('leaving')
  } else if (phase === 'leaving' || phase === 'route') {
    busSpeed = Math.min(10,busSpeed+1.6/HZ)
    busZ -= busSpeed/HZ
    if (phase === 'leaving' && busZ <= stopZ-turnDistance) enter('route')
  }
  const pose = busPose(busZ,phase)
  const sameLane = Math.abs(pose.busX-prev.x) < busHalfSize.x+carHalfSize.x
  const clearance = busRearGap(car.z,busZ)
  if (sameLane && clearance > 0 && clearance < busStop.triggers.shortGapSeconds*car.speed && car.speed > busSpeed+0.5) record('distance')
  let outcome:BusStopState['outcome'] = 'driving'
  if (roadUserContact({...car,x:prev.x,heading:0},pose.busX,busZ,'bus',2,pose.busHeading)) {
    record('contact')
    outcome = 'collision'
  } else if (car.z <= busStop.triggers.finishZ) outcome = 'finished'
  else if (tick >= HZ*busStop.triggers.timeLimitSeconds) outcome = 'timeout'
  const next:BusStopState = {...prev,...car,...pose,busSpeed,phase,phaseTick,approachingAtSignal,waiting,
    tick,gaze:gazeTarget(input),events,eventTick:events[0]?.tick ?? null,outcome}
  if (version>=41) {
    const bus = {x:pose.busX,z:busZ,heading:pose.busHeading}
    const pass = trackClosePass(prev.pendingPass,next,bus,'bus',busStop.map.street,tick,outcome!=='driving')
    if (pass.active) next.pendingPass=pass.active
    else delete next.pendingPass
    if (pass.completed && outcome!=='collision') {
      const event = {tick:pass.completed.tick,rule:'nearMiss' as const,closePass:pass.completed.closePass}
      next.events=[...events,event].sort((a,b)=>a.tick-b.tick)
      next.eventTick=next.events[0].tick
    }
  }
  return next
}

export const busCues:Record<Phase,string> = {
  arriving:'Bussi näyttää oikeaa vilkkua ja hidastaa pysäkille. Säilytä turvaväli.',
  boarding:'Bussi on pysäkillä. Seuraa sen suuntamerkkiä.',
  indicating:'Bussi näyttää vasenta vilkkua. Anna tilaa lähdölle.',
  leaving:'Bussi siirtyy ajokaistalle. Jätä sen taakse tilaa.',
  route:'Bussi jatkaa Torikatua. Säilytä turvaväli.'
}
