import {twoLaneRoundabout} from '../content/road-scenarios'
import {roadUserContact} from './collisions'
import {gazeTarget} from './observation'
import type {RoundaboutState} from './roundabout'
import {circulatingPose,innerBodyRadius,roundabout} from './roundabout-road'
import {bodyPoint,HZ,indicators,moveVehicle,type Input,type Vehicle} from './vehicle'

export interface TwoLaneDrive {
  changing:boolean
  mirrorAt:number|null
  shoulderAt:number|null
  changeAt:number|null
  outerAt:number|null
  exiting:boolean
}
export function startTwoLaneDrive():TwoLaneDrive {
  return {changing:false,mirrorAt:null,shoulderAt:null,changeAt:null,outerAt:null,exiting:false}
}

function recent(at:number|null,tick:number) {
  return at!==null && tick-at<=5*HZ
}

const carLength=4.4
function outerTraffic(car:Vehicle,s:RoundaboutState) {
  const {laneRadius}=twoLaneRoundabout.map
  const angle=Math.atan2(car.x,car.z)
  const actor=circulatingPose(s.trafficDistance,s.scenarioId)
  const delta=angle-Math.atan2(actor.x,actor.z)
  // Signed arc round the outer lane, including across the ±π seam.
  const separation=laneRadius*Math.atan2(Math.sin(delta),Math.cos(delta))
  const tangent=car.speed*Math.sin(car.heading+angle)
  const closing=s.trafficSpeed-tangent
  const gapNeeded=1+closing*.85+Math.max(0,closing)**2/8
  return {separation,tangent,closing,gapNeeded}
}

// Use the same signed arc and car lengths as the lane change check.
export function outerCarPosition(s:RoundaboutState) {
  const {separation}=outerTraffic(s,s)
  return Math.abs(separation)<=carLength ? 'beside' : separation>0 ? 'behind' : 'ahead'
}

export function outerLanePreparation(s:RoundaboutState) {
  const {map}=twoLaneRoundabout
  const {mirrorAt,shoulderAt}=s.dual!
  const {separation,tangent,closing,gapNeeded}=outerTraffic(s,s)
  // Leave time for steering to carry the front corner to the divider.
  // Only the actual crossing tick counts for assessment.
  const lead=2
  const crossing=s.tick+lead*HZ
  const mirror=recent(mirrorAt,crossing), shoulder=recent(shoulderAt,crossing)
  const gap=Math.abs(separation)-carLength
  // While we are still on the smaller circle we can catch a car ahead
  // faster than our speed along the outer lane would suggest.
  const gaining=tangent*map.laneRadius/Math.hypot(s.x,s.z)-s.trafficSpeed
  const conflict=gap<=0 ? 'beside' :
    separation>0 && gap<Math.max(2,gapNeeded+lead*closing) ? 'behind' :
    separation<0 && gap<2+lead*Math.max(0,gaining) ? 'ahead' : undefined
  // Keep the pace reminder while checking the gap. Accelerating back to
  // the limit on the smaller circle could immediately close it again.
  const maxGain=map.limit/3.6*map.laneRadius/map.innerLaneRadius-s.trafficSpeed
  const easeOff=gaining > -1.5 && (!!conflict || (separation<0 && gap<2+lead*Math.max(0,maxGain)))
  return {mirror,shoulder,conflict,easeOff,ready:mirror && shoulder && !conflict} as const
}

export function followingOuterCar(s:RoundaboutState) {
  const {separation,tangent}=outerTraffic(s,s)
  // Keep the gap open while settling into the outer lane or taking another lap.
  const pace=tangent*twoLaneRoundabout.map.laneRadius/Math.hypot(s.x,s.z)
  return separation<0 && -separation-carLength<s.speed*1.5 && pace>s.trafficSpeed-1.5
}

export function stepTwoLaneRoundabout(s:RoundaboutState,input:Input,version:1|2,measureBody:boolean):RoundaboutState {
  const {map,divider,network}=twoLaneRoundabout
  const car=moveVehicle(s,input,7.2,map.limit/3.6,8), tick=s.tick+1
  const gaze=gazeTarget(input), dual={...s.dual!}
  const angle=Math.atan2(car.x,car.z), radius=Math.hypot(car.x,car.z)
  const corners=[-.9,.9].flatMap(x=>[-2.2,2.2].map(z=>bodyPoint(car,x,z)))
  const radii=corners.map(p=>Math.hypot(p.x,p.z))
  const innerEdge=measureBody ? innerBodyRadius(car) : Math.min(...radii), outerEdge=Math.max(...radii)
  let events=s.events
  function record(rule:keyof typeof roundabout.rules) {
    if(!events.some(e=>e.rule===rule)) events=[...events,{rule,tick}]
  }
  if(!dual.changing && dual.outerAt===null) {
    if(gaze==='mirror-right') dual.mirrorAt=tick
    if(gaze==='shoulder-right') dual.shoulderAt=tick
    if(outerEdge>divider) {
      dual.changing=true
      dual.changeAt=tick
      if(s.signal!=='right') record('outerSignal')
      if(!recent(s.dual!.mirrorAt,tick) || !recent(s.dual!.shoulderAt,tick)) record('outerCheck')
    }
  }
  const {separation,tangent,closing,gapNeeded}=outerTraffic(car,s)
  const gap=separation-carLength
  const sharesLane=dual.changing || dual.outerAt!==null
  const braking=sharesLane && !dual.exiting && gap>=-2 && closing>0 && gap<gapNeeded
  if(braking && dual.changing) record('outerGap')
  const trafficSpeed=braking ? Math.max(0,s.trafficSpeed-4/HZ) : Math.min(s.trafficCruise,s.trafficSpeed+2/HZ)
  const trafficDistance=s.trafficDistance+trafficSpeed/HZ
  const other=circulatingPose(trafficDistance,s.scenarioId)
  const leaving=car.z<0 && -car.z>Math.abs(car.x) && radius>map.outerRadius
  const aligned=Math.sin(car.heading+angle)>.97
  const settled=dual.changing && aligned && innerEdge>divider && outerEdge<=map.outerRadius
  if(settled) {
    dual.outerAt=tick
    dual.changing=false
  }
  if(dual.outerAt!==null && outerEdge<divider) {
    dual.outerAt=null
    dual.mirrorAt=dual.shoulderAt=null
  } else if(dual.changing && outerEdge<divider-.1) {
    dual.changing=false
    dual.mirrorAt=dual.shoulderAt=null
  }
  if(leaving && !dual.exiting) {
    dual.exiting=true
    if(s.dual!.outerAt===null) record('outerExit')
    if(s.signal!=='right') record('signal')
  }
  const lights=indicators(s,input.signal,car.steering,false)
  // End the lane-change signal once established so the driver can signal the intended exit separately.
  if(settled && lights.signal==='right') { lights.signal='off'; lights.cancellationArmed=false }
  let outcome:RoundaboutState['outcome']='driving'
  if(roadUserContact(car,other.x,other.z,'car',version,other.heading)) {record('contact');outcome='collision'}
  else if(innerEdge<map.islandRadius || corners.some((p,i)=>radii[i]>map.outerRadius && !network.arms.some(arm=>arm.contains(p.x,p.z)))) {
    record('route');outcome='off-route'
  } else if(radius>map.flareStart && !(car.z<0 && -car.z>Math.abs(car.x) && car.x>0)) {record('exit');outcome='off-route'}
  else if(radius<=map.outerRadius && tangent<-.8) {record('direction');outcome='off-route'}
  else if(-car.z>=map.finishDistance && dual.exiting && car.x>.9 && Math.cos(car.heading)>.93) outcome='finished'
  else if(tick>=roundabout.triggers.timeLimitSeconds*HZ) outcome='timeout'
  return {...s,...car,...lights,dual,tick,gaze,trafficSpeed,trafficDistance,braking,events,outcome,
    phase:dual.exiting?'exit':'ring',eventTick:events[0]?.tick??null}
}
