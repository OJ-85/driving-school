import { motorway, motorwayBoardLimit, motorwayLaneX, onMotorway, winterMotorway } from '../content/motorway-road'
import type { FileVariant } from '../content/scenario-file'
import { roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, bodyPoint, indicators, moveVehicle, type DriveFrame, type Input, type Vehicle, type Indicators } from './vehicle'

const {map,triggers} = motorway
type Phase = 'entry'|'merging'|'main'|'leaving'|'exit'
type Rule = keyof typeof motorway.rules
interface Car { x:number,z:number,speed:number,cruise:number,direction:number,braking:boolean }
export interface MotorwayState extends DriveFrame, Vehicle, Indicators {
  world:'motorway'
  scenarioId:string
  mainLimit:number
  phase:Phase
  traffic:Car[]
  mirrorAt:number|null
  shoulderAt:number|null
  mergedAt:number|null
  exitAt:number|null
  speedTicks:number
  followingTicks:number
  events:{tick:number,rule:Rule}[]
}

export function startMotorway(seed:number,v:FileVariant<typeof motorway>):MotorwayState {
  let random=seed>>>0
  const traffic=v.traffic.map(a=>{
    random=(Math.imul(random,1664525)+1013904223)>>>0
    return {x:motorwayLaneX(a.lane),z:a.z+a.spread*random/2**32,speed:a.speed,cruise:a.speed,direction:a.lane==='opposing'?1:-1,braking:false}
  })
  return {world:'motorway',scenarioId:v.id,mainLimit:v.limit,phase:'entry',...motorway.spawn,traffic,gear:'D',heading:0,steering:0,pedal:0,brake:0,
    signal:'off',cancellationArmed:false,gaze:'forward',tick:0,outcome:'driving',eventTick:null,mirrorAt:null,shoulderAt:null,
    mergedAt:null,exitAt:null,speedTicks:0,followingTicks:0,events:[]}
}
export function motorwayLimit(s:Pick<MotorwayState,'z'|'x'|'mainLimit'|'scenarioId'>) {
  if (s.z <= map.rampSignZ && s.x > map.laneWidth) return map.rampLimit
  if (s.scenarioId === winterMotorway.id && s.z <= winterMotorway.variableSign.z) return winterMotorway.variableSign.limit
  return s.mainLimit
}

// The winter board changes before the car reaches the sign. Until then the old limit applies.
export function upcomingMotorwayLimit(s:MotorwayState) {
  const limit=motorwayBoardLimit(s)
  return limit!==null && limit!==s.mainLimit && s.z>winterMotorway.variableSign.z ? limit : null
}

export function motorwayLimitChanges(frames:readonly MotorwayState[]) {
  const changes:{tick:number,limit:number,ahead:boolean}[]=[]
  for(let i=1;i<frames.length;i++) {
    const frame=frames[i], previous=frames[i-1]
    const upcoming=upcomingMotorwayLimit(frame)
    if(upcoming!==null && upcoming!==upcomingMotorwayLimit(previous)) changes.push({tick:frame.tick,limit:upcoming,ahead:true})
    const limit=motorwayLimit(frame)
    if(limit!==motorwayLimit(previous)) changes.push({tick:frame.tick,limit,ahead:false})
  }
  return changes
}

export type MotorwayNeighbour={index:number,gap:number,speed:number,braking:boolean}

// Only the right through lane supplies the merging gap. Keep every car on
// its own recorded path when the nearest car passes the learner.
export function motorwayGap(frame:MotorwayState) {
  let front:MotorwayNeighbour|undefined,rear:MotorwayNeighbour|undefined,beside=false
  const lane=motorwayLaneX('right')
  const half=motorwayHalfLength(frame.heading)
  for(const [index,car] of frame.traffic.entries()) {
    if(car.x!==lane || car.direction!==-1) continue
    const gap=Math.abs(frame.z-car.z)-half-2.2
    const item={index,gap,speed:car.speed,braking:car.braking}
    if(gap<0) beside=true
    else if(car.z<frame.z) {
      if(!front || gap<front.gap) front=item
    } else if(!rear || gap<rear.gap) rear=item
  }
  return {front,rear,beside,half}
}

export function freshMotorwayCheck(tick:number,at:number|null) {
  return at!==null && tick-at<=triggers.checkSeconds*HZ
}

export function motorwayHalfLength(heading:number) {
  return 2.2*Math.abs(Math.cos(heading))+0.9*Math.abs(Math.sin(heading))
}

export function stepMotorway(prev:MotorwayState,input:Input):MotorwayState {
  if(prev.outcome!=='driving') return prev
  const car=moveVehicle(prev,input,7.2,34,8), gaze=gazeTarget(input), tick=prev.tick+1
  const corners=[-0.9,0.9].flatMap(x=>[-2.2,2.2].map(z=>bodyPoint(car,x,z)))
  const minX=Math.min(...corners.map(p=>p.x)),maxX=Math.max(...corners.map(p=>p.x))
  const halfZ=motorwayHalfLength(car.heading)
  const w=map.laneWidth
  let {phase,mergedAt,exitAt,mirrorAt,shoulderAt,events}=prev
  function record(rule:Rule) {
    if(!events.some(e=>e.rule===rule)) events=[...events,{tick,rule}]
  }
  const merging=phase==='entry' || phase==='merging'
  const side=merging?'left':'right'
  const beginMerge=phase==='entry' && minX<w
  const beginExit=phase==='main' && maxX>w && car.z<map.exitStartZ
  if(beginMerge || beginExit) {
    if(!freshMotorwayCheck(tick,mirrorAt) || !freshMotorwayCheck(tick,shoulderAt)) record(beginMerge?'mergeLook':'exitLook')
    if(prev.signal!==side) record(beginMerge?'mergeSignal':'exitSignal')
    phase=beginMerge?'merging':'leaving'
  }
  if(phase==='merging' || phase==='leaving') {
    if ((input.signal ?? prev.signal)!==side) record(merging?'mergeSignal':'exitSignal')
    if(phase==='merging' && maxX<w) {phase='main';mergedAt=tick;mirrorAt=shoulderAt=null}
    if(phase==='leaving' && minX>w) {phase='exit';exitAt=tick}
    if(phase==='merging' && minX>=w) phase='entry'
    if(phase==='leaving' && maxX<=w) phase='main'
  } else {
    if(gaze==='mirror-'+side) mirrorAt=tick
    if(gaze==='shoulder-'+side) shoulderAt=tick
  }
  const lights=indicators(prev,input.signal,car.steering,phase==='main' && prev.signal==='left' || phase==='exit' && prev.signal==='right')
  const speedAlong=car.speed*Math.cos(car.heading)
  let following=false
  const winterLimit = prev.scenarioId===winterMotorway.id && prev.z<=winterMotorway.variableSign.changesAtZ
    ? winterMotorway.variableSign : undefined
  const traffic=prev.traffic.map(actor=>{
    const occupied=actor.direction===-1 && minX<actor.x+0.9 && maxX>actor.x-0.9
    const rearGap=actor.z-car.z-halfZ-2.2, closing=actor.speed-speedAlong
    const brakesForPlayer=occupied && rearGap>=0 && rearGap<1.5+Math.max(0,closing)*1.0+Math.max(0,closing)**2/9 && closing>0
    if(brakesForPlayer && (phase==='merging' || mergedAt!==null && tick-mergedAt<2*HZ)) record('yield')
    const brakesForTraffic=actor.direction===-1 && prev.traffic.some(a=>a.x===actor.x && a.z<actor.z && a.speed<actor.speed &&
      actor.z-a.z-4.4 < 2+(actor.speed-a.speed)*1.2+(actor.speed-a.speed)**2/9)
    const braking=brakesForPlayer || brakesForTraffic
    let cruise=actor.cruise
    if (winterLimit && actor.direction===-1) {
      const metresToSign=Math.max(0,actor.z-winterLimit.z)
      const posted=winterLimit.limit/3.6
      // Approach the sign with a comfortable 2 m/s² deceleration.
      cruise=Math.min(cruise,Math.sqrt(posted*posted + 4*metresToSign))
    }
    const speed=braking ? Math.max(0,actor.speed-4.8/HZ) : Math.max(actor.speed-2/HZ,Math.min(cruise,actor.speed+1.6/HZ))
    const z=actor.z+actor.direction*speed/HZ
    const frontGap=car.z-z-halfZ-2.2
    following ||= occupied && frontGap>=0 && frontGap<speedAlong*triggers.followingSeconds
    return {...actor,z,speed,braking:braking || speed<actor.speed}
  })
  const followingTicks=following ? prev.followingTicks+1 : 0
  const speedTicks=car.speed*3.6>motorwayLimit({...car,mainLimit:prev.mainLimit,scenarioId:prev.scenarioId}) ? prev.speedTicks+1 : 0
  if(followingTicks>=HZ/2) record('gap')
  if(speedTicks>=HZ) record('speed')
  let outcome:DriveFrame['outcome']='driving'
  if(traffic.some(a=>roadUserContact(car,a.x,a.z,'car',2,a.direction===1?Math.PI:0))) {record('contact');outcome='collision'}
  else if(car.speed<0) {record('reverse');outcome='danger'}
  else if(car.z<=map.splitZ && (phase!=='exit' || minX<w)) {record('missedExit');outcome='off-route'}
  else if(corners.some(p=>!onMotorway(p.x,p.z))) {record('route');outcome='off-route'}
  else if(car.z<=triggers.finishZ && phase==='exit') outcome='finished'
  else if(tick>=HZ*triggers.timeLimitSeconds) outcome='timeout'
  return {...prev,...car,...lights,tick,gaze,traffic,phase,mergedAt,exitAt,mirrorAt,shoulderAt,speedTicks,followingTicks,
    events,eventTick:events[0]?.tick ?? null,outcome}
}
