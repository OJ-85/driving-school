import { stationFork, stationLane, stationLights, stationPoint, stationStart, stationZebras } from '../content/kamppi-station'
import { pedestrianRadius, type ClosePass } from './collisions'
import { advanceFreeWalker, type FreeWalker } from './free-crossing'
import { junctionLights } from './traffic-lights'
import { HZ, type Vehicle } from './vehicle'

// Each marked crossing ahead of the start is paired with its upstream stop line.
export const stationSites=stationZebras.filter(at=>at>stationStart).sort((a,b)=>a-b).map(at=>{
  const light=stationLights.filter(line=>line.at<at).length-1
  const halfWidth=1.75+stationLane(at)
  const fromLeft=at<stationFork
  return {at,light,halfWidth,fromLeft,centre:stationPoint(at),startX:halfWidth+0.8,endX:-halfWidth-0.8,
    z:0,triggerDistance:0,yieldDistance:30,approach:fromLeft ? 36 : 26,
    speed:fromLeft ? 0.57 : 1.15,delay:fromLeft ? 2.5*HZ : 2*HZ}
})
type Site=typeof stationSites[number]
export interface StationPedestrian {
  site:Site
  walker:FreeWalker
  calledAt?:number
}
export type StationWalkEvent={rule:'blocked'|'pedestrianContact'|'nearMiss',light:number,closePass?:ClosePass}
export function startStationWalkers():StationPedestrian[] {
  return stationSites.map(site=>({site,walker:{x:site.startX,speed:site.speed,started:false,blocked:false,yieldApproach:0,yielded:false}}))
}

// The training signal responds to an approaching vehicle. The last pedestrian can still
// be on the stripes when their entry phase ends and the vehicle light turns green.
export function crossingPhase(actor:StationPedestrian,tick:number) {
  if (actor.calledAt===undefined || tick<actor.calledAt) return {walk:false,vehicle:'red' as const}
  const phase=junctionLights(tick-actor.calledAt,4)
  return {walk:phase.cross==='green',vehicle:phase.player}
}
export function walkingOnRoad({site,walker}:StationPedestrian) {
  return walker.started && Math.abs(walker.x)<site.halfWidth+pedestrianRadius
}
export function stationWalkerPoint(site:Site,x:number) {
  return stationPoint(site.at,site.fromLeft ? -x : x)
}

// The shared walking model moves from positive to negative X. Reflect the car's pose
// for a left-hand start so its oriented collision box stays aligned with the stripes.
function local(car:Vehicle,site:Site) {
  const {x,z,heading}=site.centre,dx=car.x-x,dz=car.z-z,side=site.fromLeft ? -1 : 1
  return {x:side*(dx*Math.cos(heading)+dz*Math.sin(heading)),z:dz*Math.cos(heading)-dx*Math.sin(heading),
    heading:side*(car.heading-heading),speed:car.speed}
}

export function advanceStationWalker(actor:StationPedestrian,tick:number,front:number,prev:Vehicle,car:Vehicle) {
  const {site,walker}=actor
  const calledAt=actor.calledAt ?? (front>=stationLights[site.light].at-site.approach ? tick : undefined)
  const started=walker.started || (calledAt!==undefined && tick-calledAt>=site.delay && crossingPhase({...actor,calledAt},tick).walk)
  if (!started) return {actor:calledAt===actor.calledAt ? actor : {...actor,calledAt}}
  const step=advanceFreeWalker({...walker,started},local(prev,site),local(car,site),site)
  return {actor:{site,calledAt,walker:step.walker},pass:step.pass,contact:step.contact}
}
