import overtaking from '../content/overtaking.json'
import type { FileVariant } from '../content/road-scenarios'
import { roadUserContact } from './collisions'
import { advanceAttention, attentionGaze, startDistraction, type Distraction } from './distraction'
import { gazeTarget } from './observation'
import { HZ, axlePositions,bodyPoint,halfWheelTrack,indicators,moveVehicle,type DriveFrame,type Vehicle,type Indicators,type Input } from './vehicle'

export { overtaking }
export const secondCarId=overtaking.scenarios.choice.id
export const meetingBrakeSeconds=2.5
type Phase = 'home'|'outbound'|'passing'|'returning'
type Rule = keyof typeof overtaking.rules
interface Actor {z:number,speed:number,cruise:number,braking:boolean}
export interface OvertakingState extends DriveFrame,Vehicle,Indicators {
  world:'overtaking'
  scenarioId:string
  solid:boolean
  phase:Phase
  passed:boolean
  reachedLeft:boolean
  leftMirror:number|null
  leftShoulder:number|null
  backMirror:number|null
  overLimitTicks:number
  followingTicks:number
  distraction?: Distraction
  hardBrake?: { startTick:number, releaseTick:number, deceleration:number, finishZ:number }
  gapAtBrake?:number
  lead:Actor
  oncoming:Actor[]
  events:ReadonlyArray<{tick:number,rule:Rule}>
}
export function startOvertaking(seed:number,variant:FileVariant<typeof overtaking>):OvertakingState {
  let random=seed>>>0
  const [lead,...oncoming]=variant.traffic.map(a=>{
    random=(Math.imul(random,1664525)+1013904223)>>>0
    return {z:a.z-a.spread*random/2**32,speed:a.speed,cruise:a.speed,braking:false}
  })
  const stop = 'hardBrake' in variant ? variant.hardBrake : undefined
  const startTick = stop ? Math.round(stop.afterSeconds*HZ) : 0
  const distraction = 'distraction' in variant ? startDistraction(variant.distraction.kind,variant.distraction.afterSeconds) : undefined
  return { ...(distraction && {distraction}), ...(stop && {hardBrake:{startTick, releaseTick:startTick + Math.ceil(lead.speed/stop.deceleration*HZ) +
    Math.round(stop.holdSeconds*HZ), deceleration:stop.deceleration, finishZ:stop.finishZ}}),world:'overtaking',scenarioId:variant.id,...overtaking.spawn,heading:0,gear:'D',steering:0,pedal:0,brake:0,
    signal:'off',cancellationArmed:false,tick:0,gaze:'forward',phase:'home',solid:variant.solid,passed:false,reachedLeft:false,
    leftMirror:null,leftShoulder:null,backMirror:null,overLimitTicks:0,followingTicks:0,lead,oncoming,events:[],eventTick:null,outcome:'driving'}
}

// The learner selects the intended lane with the signal and operates the steering.
export function overtakingSteering(s:OvertakingState, aimLeft = s.signal === 'left' ||
  (s.signal !== 'right' && (s.phase === 'outbound' || s.phase === 'passing'))) {
  const target = overtaking.spawn.x*(aimLeft ? -1 : 1)
  const desired = Math.max(-0.15,Math.min(0.15,(target-s.x)*0.12))
  const predicted = s.heading+0.25*s.speed*Math.tan(s.steering)/2.65
  return predicted > desired+0.018 ? -1 : predicted < desired-0.018 ? 1 : 0
}

export function recentPassCheck(tick:number,at:number|null) {
  return at!==null && tick-at<=HZ*overtaking.triggers.checkSeconds
}

export function passBody(heading:number) {
  const cos=Math.cos(heading),sin=Math.sin(heading)
  return {cos,halfX:0.9*Math.abs(cos)+2.2*Math.abs(sin),halfZ:2.2*Math.abs(cos)+0.9*Math.abs(sin)}
}

// Distances along the road between the nearest ends of the vehicles.
// At lane entry the simulation has advanced the player but not the other cars.
export function passDistances(z:number,halfZ:number,leadZ:number) {
  return {front: z-leadZ-halfZ-2.2, rear:leadZ-z-halfZ-2.2}
}

export function passWindow(z:number,halfZ:number,previous:OvertakingState,maxSpeed=overtaking.map.limit/3.6,returnTime=1) {
  const {triggers}=overtaking
  const toGain=Math.max(0,z-previous.lead.z+halfZ+2.2+previous.lead.speed*triggers.returnSeconds)
  const needed=toGain/Math.max(0.1,maxSpeed-previous.lead.speed)+returnTime
  let available=Infinity
  for(const car of previous.oncoming) {
    if(car.z<z) available=Math.min(available,(z-car.z-halfZ-2.2)/(maxSpeed+car.speed))
  }
  return {needed,available}
}

export function overlapsLeadLane(x:number,halfX:number) {
  return Math.abs(x-overtaking.spawn.x)<halfX+0.9
}

export function besideRestArea(z:number,halfZ:number) {
  const bay=overtaking.map.restArea
  return z+halfZ<=bay.southZ && z-halfZ>=bay.northZ
}

export function crossesRestEdge(previousX:number,car:Pick<Vehicle,'x'|'z'|'heading'>,body=passBody(car.heading)) {
  const {roadHalfWidth}=overtaking.map
  return previousX<=roadHalfWidth && car.x>roadHalfWidth && besideRestArea(car.z,body.halfZ)
}

export function inRestArea(car:Pick<Vehicle,'x'|'z'|'heading'>,body=passBody(car.heading)) {
  const {roadHalfWidth,restArea}=overtaking.map
  return besideRestArea(car.z,body.halfZ) && car.x-body.halfX>=roadHalfWidth && car.x+body.halfX<=roadHalfWidth+restArea.width
}

export function stepOvertaking(prev:OvertakingState,input:Input):OvertakingState {
  if (prev.outcome !== 'driving') return prev
  const {map,triggers} = overtaking, tick=prev.tick+1, laneX=overtaking.spawn.x
  const car=moveVehicle(prev,input,7.2,27,8)
  let distraction = prev.distraction && advanceAttention(prev.distraction,tick,input.attention,Math.hypot(car.x-prev.x,car.z-prev.z))
  const gaze = attentionGaze(distraction,gazeTarget(input))
  const bay = distraction?.kind === 'fatigue' ? map.restArea : undefined
  const body=passBody(car.heading)
  const {cos,halfX,halfZ}=body
  const straight=Math.abs(car.heading)<0.06
  const leftLane=car.x+halfX<0 && straight, homeLane=car.x-halfX>0 && straight
  const lights=indicators(prev,input.signal,car.steering,(prev.phase==='outbound' && leftLane) || (prev.phase==='returning' && homeLane))
  let {phase,reachedLeft,passed,leftMirror,leftShoulder,backMirror,events}=prev
  function record(rule:Rule) {
    if (!events.some(e=>e.rule===rule)) events=[...events,{tick,rule}]
  }
  if (distraction && distraction.kind !== 'fatigue' && distraction.engagedAt !== null && distraction.returnedAt === null && Math.abs(car.speed)>0)
    record(distraction.kind)
  const recent=(at:number|null)=>recentPassCheck(tick,at)
  if (phase==='home' && (!bay || car.x<laneX) && (car.heading < -0.045 || (car.x < laneX-0.35 && car.x<prev.x))) {
    phase='outbound'
    if (!recent(leftMirror) || !recent(leftShoulder)) record('outCheck')
    if (prev.signal!=='left') record('signal')
    backMirror=null
  } else if (phase==='home') {
    if (gaze==='mirror-left') leftMirror=tick
    if (gaze==='shoulder-left') leftShoulder=tick
  }
  const inOpposing = car.x-halfX < 0
  if (inOpposing && !reachedLeft) {
    reachedLeft=true
    // Compare time to meet with the shortest pass at the posted limit, including room to return.
    const {needed,available}=passWindow(car.z,halfZ,prev)
    if (available<needed) record('gap')
  }
  if (prev.solid && axlePositions.some(z=>bodyPoint(car,-halfWheelTrack,z).x <= 0.14)) record('solid')
  if (phase==='outbound' && leftLane) phase='passing'
  const turningBack = (phase==='passing' || phase==='outbound') && car.heading>0.045
  if (turningBack) {
    phase='returning'
    if (reachedLeft && !recent(prev.backMirror)) record('backCheck')
    if (reachedLeft && prev.signal!=='right') record('signal')
  } else if ((phase==='outbound' || phase==='passing') && (gaze==='mirror-right' || gaze==='mirror-center')) backMirror=tick
  if ((phase==='outbound' && !leftLane && lights.signal!=='left') ||
      (phase==='returning' && reachedLeft && !homeLane && lights.signal!=='right')) {
    // Switching the indicator while still ahead of the actual steering reversal is valid.
    if (!(phase==='outbound' && lights.signal==='right' && car.steering<0.05)) record('signal')
  }

  const nextActor=(actor:Actor,braking:boolean,direction:number,deceleration=4.8)=>{
    const speed=braking ? Math.max(0,actor.speed-deceleration/HZ) : Math.min(actor.cruise,actor.speed+1.6/HZ)
    return {...actor,z:actor.z+direction*speed/HZ,speed,braking}
  }
  const speedAlong=car.speed*cos, aftGap=passDistances(car.z,halfZ,prev.lead.z).rear
  const inLeadPath=overlapsLeadLane(car.x,halfX)
  const rearClosing=prev.lead.speed-speedAlong
  const leadBrakes=inLeadPath && aftGap>=0 && rearClosing>0 && aftGap<1+rearClosing*0.8+rearClosing**2/9.6
  const stop=prev.hardBrake
  const scripted=stop !== undefined && tick>=stop.startTick && tick<stop.releaseTick
  const lead=nextActor(prev.lead,leadBrakes || scripted,-1,scripted ? stop.deceleration : 4.8)
  if (inLeadPath && phase==='returning' && aftGap>=0 && aftGap < triggers.returnSeconds*lead.speed) record('returnGap')
  if (phase==='returning' && homeLane) {
    passed=reachedLeft && aftGap>0
    phase='home'
    leftMirror=leftShoulder=backMirror=null
    reachedLeft=false
  }
  if (lead.z<car.z) passed=false
  const oncoming=prev.oncoming.map(actor=>{
    const distance=car.z-actor.z-halfZ-2.2
    const braking=Math.abs(car.x+laneX)<halfX+0.9 && distance>=0 && distance<meetingBrakeSeconds*(actor.speed+Math.max(0,speedAlong))
    if (braking) record('meeting')
    return nextActor(actor,braking,1)
  }).filter(a=>a.z < map.southZ-2.2)
  const frontGap=passDistances(car.z,halfZ,lead.z).front
  const followingTicks=inLeadPath && frontGap>=0 && frontGap < Math.max(0,speedAlong)*triggers.followingSeconds ? prev.followingTicks+1 : 0
  if (followingTicks>=HZ/2) record('following')
  const overLimitTicks=car.speed*3.6>map.limit ? prev.overLimitTicks+1 : 0
  if (overLimitTicks>=HZ) record('speed')
  const besideBay = bay && besideRestArea(car.z,halfZ)
  const insideBay = bay && inRestArea(car,body)
  if (bay && crossesRestEdge(prev.x,car,body) && prev.signal!=='right') record('restSignal')
  if (insideBay && distraction && distraction.enteredAt === null) distraction = {...distraction,enteredAt:tick}
  let outcome:OvertakingState['outcome']='driving'
  if (roadUserContact(car,laneX,lead.z,'car',2) || oncoming.some(a=>roadUserContact(car,-laneX,a.z,'car',2,Math.PI))) {
    record('contact'); outcome='collision'
  } else if (car.x-halfX < -map.roadHalfWidth || car.x+halfX > map.roadHalfWidth+(besideBay ? bay.width : 0) || car.z+halfZ >= map.southZ) {
    record('edge'); outcome='off-route'
  } else if (insideBay && car.speed===0 && car.gear==='P') outcome='finished'
  else if (bay && car.z+halfZ<bay.northZ) { record('fatigue'); outcome='danger' }
  else if (car.z<=(stop?.finishZ ?? triggers.finishZ)) {
    const behind=frontGap>=0 && (prev.solid || prev.scenarioId===secondCarId)
    outcome=homeLane && (behind || (!prev.solid && passed)) ? 'finished' : 'off-route'
  }
  else if (tick>=HZ*triggers.timeLimitSeconds) outcome='timeout'
  return {...prev,...car,...lights,tick,gaze,phase,reachedLeft,passed,leftMirror,leftShoulder,backMirror,followingTicks,overLimitTicks,
    ...(tick===stop?.startTick && inLeadPath && frontGap>=0 && {gapAtBrake:frontGap}),
    ...(distraction && {distraction}),lead,oncoming,events,eventTick:events[0]?.tick ?? null,outcome}
}
