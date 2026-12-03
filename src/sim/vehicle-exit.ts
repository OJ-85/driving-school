import type {Session} from './replay'
import config from '../content/vehicle-exit.json'
import {gazeTarget} from './observation'
import {HZ,type Input} from './vehicle'

export {config as exitConfig}
type ExitRule=keyof typeof config.rules
export interface VehicleExit {
  startTick:number
  cyclistStart:number
  parkingBrake:boolean
  engineOff:boolean
  mirrorTick:number|null
  shoulderTick:number|null
  openedAt:number|null
  leftAt:number|null
  events:{tick:number,rule:ExitRule}[]
}

export function startExit(seed:number,startTick:number,parkingBrake=false):VehicleExit {
  const bike=config.cyclist
  return {startTick,cyclistStart:bike.startBehind+((seed>>>0)%101)/100*bike.spread,
    parkingBrake,engineOff:false,mirrorTick:null,shoulderTick:null,openedAt:null,leftAt:null,events:[]}
}
// Distance behind the driver's door along the bicycle's path.
export function exitCyclistZ(exit:VehicleExit,tick:number) {
  return exit.cyclistStart-(tick-exit.startTick)*config.cyclist.speed/HZ
}
export function exitFrame(s:Session) {
  const car=s.world==='exam-road'?s.parking:s.world==='course'?s:undefined
  if(car?.exit) return {exit:car.exit,z:exitCyclistZ(car.exit,car.tick)}
}
export function parkingBrakeApplied(frame: Session) {
  const exit = frame.world === 'course' ? frame.exit : frame.world === 'exam-road' ? frame.parking?.exit : undefined
  return exit?.parkingBrake ?? !!frame.parkingBrake
}
export function stepExit(previous:VehicleExit,input:Input,tick:number) {
  const exit={...previous}
  const gaze=gazeTarget(input)
  if(gaze==='mirror-left') exit.mirrorTick=tick
  if(gaze==='shoulder-left') exit.shoulderTick=tick
  const action=input.cabin
  if (action === 'parking-brake') exit.parkingBrake = true
  else if (input.parkingBrake !== undefined) exit.parkingBrake = input.parkingBrake
  if(action==='stop-engine') exit.engineOff=true
  function record(rule:ExitRule) {
    if(!exit.events.some(e=>e.rule===rule)) exit.events=[...exit.events,{tick,rule}]
  }
  if(action==='open-driver-door' && exit.openedAt===null) {
    exit.openedAt=tick
    const fresh=(t:number|null)=>t!==null && tick-t<=config.lookSeconds*HZ
    if(!fresh(exit.mirrorTick) || !fresh(exit.shoulderTick)) record('look')
  }
  const z=exitCyclistZ(exit,tick), bike=config.cyclist
  const conflict=exit.openedAt!==null && z>=bike.clearAt && z<=bike.speed*bike.reactionSeconds
  if(conflict) record('traffic')
  else if(action==='leave-vehicle' && exit.openedAt!==null) {
    exit.leftAt=tick
    if(!exit.parkingBrake || !exit.engineOff) record('secure')
  }
  return exit
}
