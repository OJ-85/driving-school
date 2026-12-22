import laneChange from '../content/lane-change.json'
import { laneChangeRoad, type FileVariant } from '../content/road-scenarios'
import { carHalfSize, pavementContact as intersectsStrips, roadUserContact } from './collisions'
import { advanceRearAmbulance, type RearAmbulance } from './emergency-vehicle'
import { gazeTarget } from './observation'
import { trackClosePass, type PassSample } from './close-pass'
import type { Recording } from './replay'
import { HZ, indicators, moveVehicle, steerToLane, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export {laneChange}
type Side = 'left' | 'right'
type Rule = keyof typeof laneChange.rules
type PassRule = 'nearMiss' | 'followerNearMiss' | 'ambulanceNearMiss'
export interface LaneChangeState extends DriveFrame, Vehicle, Indicators {
  world:'lane-change'
  scenarioId:string
  target:Side
  zipper?:{ followerZ:number, followerSpeed:number, cruise:number }
  rearAmbulance?:RearAmbulance
  busLane?:true
  phase:'approach' | 'changing' | 'settled'
  signalSince:number | null
  mirrorTick:number | null
  shoulderTick:number | null
  trafficX:number
  trafficZ:number
  trafficSpeed:number
  trafficCruise:number
  trafficBraking:boolean
  pendingPasses?:Partial<Record<PassRule,PassSample>>
  events:ReadonlyArray<{tick:number,rule:Rule,closePass?:PassSample['closePass']}>
}
const hitsKerb = intersectsStrips(laneChangeRoad.pavements)
const hitsTaperKerb = intersectsStrips(laneChangeRoad.zipper.pavements)
export const zipperTaper = laneChange.scenarios.zipper.taper
export const busLaneSection = laneChange.scenarios.busLane.busLane
const {startZ,endZ} = busLaneSection
const inReservedLane = intersectsStrips([{x:laneChange.map.laneWidth/2,z:(startZ+endZ)/2,
  width:laneChange.map.laneWidth,length:startZ-endZ,heading:0}])

export function laneChangeFinish(s: Pick<LaneChangeState,'rearAmbulance'|'busLane'>) {
  if (s.rearAmbulance) return laneChange.scenarios.rearAmbulance.rearAmbulance.finishZ
  return s.busLane ? busLaneSection.finishZ : laneChange.triggers.finishZ
}

export function busLaneStage(s:LaneChangeState) {
  const halfZ = 2.2*Math.abs(Math.cos(s.heading)) + 0.9*Math.abs(Math.sin(s.heading))
  if (s.z-halfZ > startZ) return 'before'
  return s.z+halfZ < endZ ? 'after' : 'active'
}
export function startLaneChange(seed: number, variant: FileVariant<typeof laneChange>): LaneChangeState {
  const target = variant.targetLane === 'left' ? 'left' : 'right'
  const trafficX = laneChangeRoad.lanes[target].start.x
  const [actor] = variant.traffic
  const sample = ((Math.imul(seed,1664525) + 1013904223) >>> 0) / 2**32
  const follower = variant.traffic[1]
  return {world:'lane-change',scenarioId:variant.id,...laneChange.spawn,x:-trafficX,heading:0,gear:'D',steering:0,pedal:0,brake:0,
    tick:0,target,phase:'approach',gaze:'forward',signal:'off',cancellationArmed:false,signalSince:null,mirrorTick:null,shoulderTick:null,
    trafficX,trafficZ:actor.z+sample*actor.spawnSpread,trafficSpeed:actor.speed,trafficCruise:actor.speed,trafficBraking:false,
    events:[],eventTick:null,outcome:'driving',
    ...('rearAmbulance' in variant && {rearAmbulance:{x:-trafficX,z:variant.rearAmbulance.z,speed:variant.rearAmbulance.speed,
      cruise:variant.rearAmbulance.speed,braking:false,passedAt:null}}),
    ...('taper' in variant && {zipper:{followerZ:follower.z+sample*follower.spawnSpread,followerSpeed:follower.speed,cruise:follower.speed}}),...('busLane' in variant && {busLane:true as const})}
}

export function changeSteering(s: LaneChangeState) {
  return steerToLane(s,s.trafficX)
}

// The live cue, grade and replay share the timing of each attempt.
export function lanePreparation({tick,mirrorTick,shoulderTick,signalSince}:Pick<LaneChangeState,'tick'|'mirrorTick'|'shoulderTick'|'signalSince'>) {
  const oldest=tick-HZ*laneChange.triggers.observationSeconds
  return {
    mirror:mirrorTick!==null && mirrorTick>=oldest,
    shoulder:shoulderTick!==null && shoulderTick>=oldest,
    signal:signalSince!==null && tick-signalSince>=HZ*laneChange.triggers.signalLeadSeconds,
  }
}

function needsRearBraking(gap:number, speed:number, closing:number) {
  return gap >= 0 && closing >= 0 && gap < 1.5 + 0.8*speed + closing**2/10
}

// Project both vehicles onto the street axis, including the changing
// heading of the learner's car. The gap is negative during overlap.
export function laneSpacing(s:LaneChangeState,z=s.trafficZ,halfLength=carHalfSize.y) {
  const extent = carHalfSize.y*Math.abs(Math.cos(s.heading)) + carHalfSize.x*Math.abs(Math.sin(s.heading)) + halfLength
  const delta = z-s.z
  const gap = Math.abs(delta)-extent
  const position = gap<=0 ? 'alongside' : delta<0 ? 'ahead' : 'behind'
  return {position,gap,extent} as const
}

// Keep the initial coaching prompt until the adjacent car has moved
// ahead and the zipper merge is near the taper.
export function laneApproach(s:LaneChangeState) {
  const close=s.z-s.trafficZ < 5+s.speed*laneChange.triggers.shortGapSeconds
  if (s.rearAmbulance && close) return 'ambulance'
  if (s.zipper && (s.z>zipperTaper.startZ+8 || close)) return 'zipper'
}

// Project the current spacing onto the target lane, without moving either
// car. Absence of a warning is not a prediction of the driver's next move.
export function laneChangeConflict(s:LaneChangeState) {
  const {position,gap,extent} = laneSpacing(s)
  if (position==='alongside') return 'alongside'
  if (position==='behind' && needsRearBraking(gap,s.trafficSpeed,s.trafficSpeed-s.speed*Math.cos(s.heading))) return 'closing'
  if (position==='ahead' && gap < s.speed*laneChange.triggers.shortGapSeconds) return 'ahead'
  if (s.zipper && s.zipper.followerZ-s.z-extent < s.zipper.followerSpeed*laneChange.triggers.shortGapSeconds)
    return 'follower'
}

export function stepLaneChange(prev: LaneChangeState, input: Input, version:Recording['version']=40): LaneChangeState {
  if (prev.outcome !== 'driving') return prev
  const tick = prev.tick+1, car = moveVehicle(prev,input), gaze = gazeTarget(input)
  const cos = Math.cos(car.heading), sin = Math.sin(car.heading)
  const halfX = 0.9*Math.abs(cos) + 2.2*Math.abs(sin), halfZ = 2.2*Math.abs(cos) + 0.9*Math.abs(sin)
  const direction = prev.target === 'left' ? -1 : 1
  const offset = (car.x + prev.trafficX)*direction
  const inTarget = car.x*direction >= halfX && Math.abs(car.heading) < 0.10
  let phase = prev.phase
  const starting = phase === 'approach' && (offset >= 0.25 || (direction*car.heading >= 0.045 && car.speed > 0))
  const checking = phase === 'approach' && !starting
  let mirrorTick = checking && gaze === 'mirror-'+prev.target ? tick : prev.mirrorTick
  let shoulderTick = checking && gaze === 'shoulder-'+prev.target ? tick : prev.shoulderTick
  const lights = indicators(prev,input.signal,car.steering,inTarget)
  const signalSince = lights.signal === prev.target ? prev.signalSince ?? tick : null
  let events = prev.events
  function record(rule: Rule) {
    if (!events.some(e => e.rule === rule)) events = [...events,{tick,rule}]
  }
  if (starting) {
    phase = 'changing'
    const ready=lanePreparation({tick,mirrorTick,shoulderTick,signalSince})
    if (!ready.mirror) record('mirror')
    if (!ready.shoulder) record('shoulder')
    if (!ready.signal) record('signal')
  }
  if (phase === 'changing') {
    if (!inTarget && lights.signal !== prev.target) record('signal')
    if (inTarget) phase = 'settled'
    else if (!starting && offset < 0.12 && Math.abs(car.heading) < 0.025) {
      phase = 'approach'
      mirrorTick = shoulderTick = null
    }
  }

  const adjacent = Math.abs(car.x-prev.trafficX) < halfX+0.9
  const rearGap = prev.trafficZ - car.z - halfZ - 2.2
  const closing = prev.trafficSpeed - car.speed*cos
  const trafficBraking = adjacent && needsRearBraking(rearGap,prev.trafficSpeed,closing)
  const trafficSpeed = trafficBraking ? Math.max(0, prev.trafficSpeed-5/HZ) : Math.min(prev.trafficCruise,prev.trafficSpeed+2/HZ)
  const trafficZ = prev.trafficZ - trafficSpeed/HZ
  const frontGap = car.z - trafficZ - halfZ - 2.2
  if (prev.phase !== 'settled' && adjacent) {
    if (trafficBraking) record('rear')
    if (frontGap >= 0 && frontGap < car.speed*laneChange.triggers.shortGapSeconds) record('front')
  }
  let zipper = prev.zipper
  if (zipper) {
    // The following driver leaves a slot even while the learner is still in the right lane.
    const gap = zipper.followerZ-car.z-halfZ-2.2
    const leadGap = zipper.followerZ-trafficZ-4.4
    const desiredGap = 3+1.2*zipper.followerSpeed
    const desiredSpeed = Math.max(0, Math.min(zipper.cruise,
      car.speed*cos+(gap-desiredGap)*0.6,trafficSpeed+(leadGap-desiredGap)*0.6))
    const followerSpeed = Math.min(zipper.followerSpeed+2/HZ,Math.max(zipper.followerSpeed-3/HZ,desiredSpeed))
    zipper = {...zipper,followerSpeed,followerZ:zipper.followerZ-followerSpeed/HZ}
    if (adjacent && car.z < trafficZ) record('order')
    if (adjacent && prev.phase !== 'settled' && gap >= 0 && gap < laneChange.triggers.shortGapSeconds*followerSpeed) record('slot')
    if (adjacent && frontGap >= 0 && frontGap < car.speed*laneChange.triggers.shortGapSeconds) record('front')
  }
  const ambulance = prev.rearAmbulance && advanceRearAmbulance(prev.rearAmbulance,car,halfX,halfZ,tick)
  if (ambulance?.braking) record('ambulanceBraked')
  let outcome: LaneChangeState['outcome'] = 'driving'
  if (prev.busLane && inReservedLane(car)) record('reserved')
  if (ambulance && roadUserContact(car,ambulance.x,ambulance.z,'ambulance',2)) { record('ambulanceContact'); outcome = 'collision' }
  else if (roadUserContact(car,prev.trafficX,trafficZ,'car',2) ||
      (zipper && roadUserContact(car,prev.trafficX,zipper.followerZ,'car',2))) { record('contact'); outcome = 'collision' }
  else if ((zipper ? hitsTaperKerb : hitsKerb)(car)) { record('kerb'); outcome = 'collision' }
  else if (car.z+halfZ >= laneChange.map.southZ || (!prev.busLane && phase === 'settled' && car.x*direction < 0)) {
    record('missed'); outcome = 'off-route'
  } else if (car.z <= laneChangeFinish(prev)) {
    if (ambulance && ambulance.passedAt === null) { record('noPass'); outcome = 'off-route' }
    else if (prev.busLane && events.some(event => event.rule === 'reserved')) outcome = 'off-route'
    else if (inTarget || (prev.busLane && phase === 'settled' && car.x >= halfX && Math.abs(car.heading) < 0.10)) outcome = 'finished'
    else { record('missed'); outcome = 'off-route' }
  } else if (tick >= laneChange.triggers.timeLimitSeconds*HZ) outcome = 'timeout'
  const next:LaneChangeState = {...prev,...car,...lights,tick,gaze,phase,signalSince,mirrorTick,shoulderTick,trafficZ,trafficSpeed,trafficBraking,
    ...(ambulance && {rearAmbulance:ambulance}),...(zipper && {zipper}),outcome,events,eventTick:events[0]?.tick ?? null}
  if (version>=40) measurePassingClearance(next)
  return next
}

function measurePassingClearance(state:LaneChangeState) {
  const active:Partial<Record<PassRule,PassSample>> = {}
  function measure(rule:PassRule,x:number,z:number) {
    const kind = rule==='ambulanceNearMiss' ? 'ambulance' : 'car'
    const pass = trackClosePass(state.pendingPasses?.[rule],state,{x,z,heading:0},kind,laneChange.map.street,state.tick,state.outcome!=='driving')
    if (pass.active) active[rule]=pass.active
    if (pass.completed) {
      const event={tick:pass.completed.tick,rule,closePass:pass.completed.closePass}
      state.events=[...state.events,event].sort((a,b)=>a.tick-b.tick)
      state.eventTick=state.events[0].tick
    }
  }
  measure('nearMiss',state.trafficX,state.trafficZ)
  if (state.zipper) measure('followerNearMiss',state.trafficX,state.zipper.followerZ)
  if (state.rearAmbulance) measure('ambulanceNearMiss',state.rearAmbulance.x,state.rearAmbulance.z)
  if (Object.keys(active).length) state.pendingPasses=active
  else delete state.pendingPasses
}
