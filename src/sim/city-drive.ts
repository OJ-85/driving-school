import { cityRoute } from '../content/city-drives'
import { inTurn, laneAt, laneWidth, nearJunction, onStreet, placeOnRoute, roadWidth, routePlace, type CityRoute } from '../content/city-route'
import type { ClosePass } from './collisions'
import { advanceFreeWalker, startFreeWalker, type FreeWalker } from './free-crossing'
import { gazeTarget, turnCheck, type TurnCheck } from './observation'
import { committedOnAmber, type Light } from './traffic-lights'
import { signalAtTurnStart, type SignalFault } from './turn-signal'
import { bodyPoint, HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

// Drives along the routes of the imported Helsinki areas. One stepper serves every route: the lanes, lights,
// crossings and turns come from data/osm/drives.

type Side='left'|'right'
export type CityDriveEvent={tick:number,along:number} & (
  {rule:'redLight'|'amberLight',light:number} | {rule:'speed',speedKmh:number,limit:number} |
  {rule:'signal',fault:SignalFault,turn:number} | {rule:'turnObservation',missed:TurnCheck,turn:number} |
  {rule:'lane',turn:number} | {rule:'opposing'|'reserved'|'kerb'|'miss'} |
  {rule:'blocked'|'pedestrianContact'|'nearMiss',crossing:number,closePass?:ClosePass})

export interface CityDriveState extends DriveFrame, Vehicle, Indicators {
  world:'city-drive'
  scenarioId:string
  along:number
  right:number
  fastTicks:number
  opposingTicks:number
  reservedTicks:number
  signalSince:number
  nextLight:number
  crossedLight?:number
  committed:boolean
  nextTurn:number
  /** Where along the route each check was last made. */
  checked:Partial<Record<`${Side}-${TurnCheck}`,number>>
  walkers:readonly {crossing:number,walker:FreeWalker}[]
  events:readonly CityDriveEvent[]
}

/** A check counts for a turn that starts within this many metres. */
export const checkReach=50
/** The lane is judged this far before a turn. */
const laneDecision=6
const laneTolerance=1.3
const lostDistance=12

// A training plan, not the real one: each light has its own place in a 36 second cycle.
export function cityPhase(index:number,tick:number):Light {
  const phase=(tick/HZ+index*13+20)%36
  return phase<18 ? 'green' : phase<21 ? 'amber' : phase<35 ? 'red' : 'red-amber'
}

export function crossingOf(route:CityRoute,id:number) {
  return route.crossings.find(c=>c.id===id)!
}
function walking(half:number) {
  return {z:0,halfWidth:half,startX:half+0.8,endX:-half-0.8,triggerDistance:26,yieldDistance:30}
}
/** Pedestrians step out on the side nearer to the driven lane. */
export const walkerSide=(route:CityRoute,id:number)=>routePlace(route,crossingOf(route,id).at).offset<-0.5 ? -1 : 1
/** Where a pedestrian stands who still has `x` metres to walk to the middle of the crossing. */
export function cityWalkerPoint(route:CityRoute,id:number,x:number) {
  const c=crossingOf(route,id),side=walkerSide(route,id)
  return {x:c.x+side*x*Math.cos(c.heading),z:c.z+side*x*Math.sin(c.heading),heading:c.heading}
}
export function onCrossing(route:CityRoute,{crossing,walker}:CityDriveState['walkers'][number]) {
  return walker.started && Math.abs(walker.x)<crossingOf(route,crossing).half+0.3
}

export function startCityDrive(scenarioId:string,seed:number):CityDriveState {
  const route=cityRoute(scenarioId),{x,z,heading}=routePlace(route,route.start)
  return {x,z,heading,world:'city-drive',scenarioId,along:route.start,right:0,tick:0,gear:'D',speed:0,steering:0,pedal:0,brake:0,
    gaze:'forward',signal:'off',cancellationArmed:false,outcome:'driving',events:[],eventTick:null,fastTicks:0,opposingTicks:0,reservedTicks:0,
    signalSince:0,nextLight:0,committed:false,nextTurn:0,checked:{},
    walkers:route.walkers.map((crossing,i)=>({crossing,walker:startFreeWalker(seed+i*7,walking(crossingOf(route,crossing).half).startX)}))}
}

/** How far the front bumper has come along the route. */
export const cityFront=(car:{along:number})=>car.along+2.2

export function stepCityDrive(prev:CityDriveState,input:Input):CityDriveState {
  if (prev.outcome!=='driving') return prev
  const route=cityRoute(prev.scenarioId)
  const car=moveVehicle(prev,input,7.2,16),tick=prev.tick+1
  const place=placeOnRoute(route,car,prev.along),{at:along,right}=place
  const lamps=indicators(prev,input.signal,car.steering)
  const signalSince=prev.signal===lamps.signal ? prev.signalSince : tick
  const gaze=gazeTarget(input)
  let {nextLight,committed,nextTurn,events,eventTick,checked}=prev
  let outcome:DriveFrame['outcome']='driving'
  function record(event:CityDriveEvent) {
    events=[...events,event]
    eventTick??=tick
  }
  for (const side of ['left','right'] as const) {
    const check=turnCheck(side,gaze)
    if (check) checked={...checked,[`${side}-${check}` as const]:along}
  }

  const lane=laneAt(route,along)
  const fastTicks=Math.abs(car.speed)*3.6>lane.limit ? prev.fastTicks+1 : 0
  if (fastTicks===HZ) record({tick,along,rule:'speed',speedKmh:Math.abs(car.speed)*3.6,limit:lane.limit})

  // Lanes run from the left edge of the carriageway. The oncoming ones come first.
  const fromLeft=roadWidth(lane)/2+routePlace(route,along).offset+right
  const opposing=lane.back>0 && !lane.shared && fromLeft<lane.back*laneWidth-0.3 && !inTurn(route,along,12) && !nearJunction(route,along,8)
  const opposingTicks=opposing && car.speed>0 ? prev.opposingTicks+1 : opposing ? prev.opposingTicks : 0
  if (opposingTicks===HZ && prev.opposingTicks<HZ) record({tick,along,rule:'opposing'})
  const index=fromLeft/laneWidth-lane.back
  const reserved=lane.reserved && !inTurn(route,along,12) && (lane.reserved==='left' ? index>=0 && index<0.95 : index>lane.lanes-0.95)
  const reservedTicks=reserved ? prev.reservedTicks+(car.speed>0 ? 1 : 0) : 0
  if (reservedTicks===HZ && prev.reservedTicks<HZ) record({tick,along,rule:'reserved'})

  const front=cityFront({along}),before=cityFront(prev)
  let crossedLight:number|undefined
  if (nextLight && front<route.lights[nextLight-1].at) {
    nextLight--
    committed=false
  }
  const light=route.lights[nextLight]
  if (light) {
    const phase=cityPhase(nextLight,tick)
    committed=committedOnAmber(phase,cityPhase(nextLight,prev.tick),committed,light.at-before,prev.speed) && car.speed>0
    if (front>=light.at) {
      if (phase==='red' || phase==='red-amber') record({tick,along,rule:'redLight',light:light.id})
      if (phase==='amber' && !committed) record({tick,along,rule:'amberLight',light:light.id})
      crossedLight=nextLight++
      committed=false
    }
  }

  const turn=route.turns[nextTurn]
  if (turn) {
    const decision=turn.start-laneDecision
    if (front>=decision && before<decision && Math.abs(right)>laneTolerance) record({tick,along,rule:'lane',turn:nextTurn})
    if (front>=turn.start) {
      const fault=signalAtTurnStart(lamps.signal,turn.side,tick-signalSince)
      if (fault) record({tick,along,rule:'signal',fault,turn:nextTurn})
      for (const missed of ['mirror','shoulder'] as const) {
        const made=checked[`${turn.side}-${missed}`]
        if (made===undefined || along-made>checkReach) record({tick,along,rule:'turnObservation',missed,turn:nextTurn})
      }
      nextTurn++
    }
  }

  const walkers=prev.walkers.map(actor=>{
    const {crossing}=actor,site=crossingOf(route,crossing)
    if (Math.abs(site.at-along)>60) return actor
    // The shared walking model moves from positive to negative X, so a walker from the left is mirrored.
    const {x,z,heading}=site,side=walkerSide(route,crossing)
    const local=(v:Vehicle)=>{
      const dx=v.x-x,dz=v.z-z
      return {x:side*(dx*Math.cos(heading)+dz*Math.sin(heading)),z:dz*Math.cos(heading)-dx*Math.sin(heading),
        heading:side*(v.heading-heading),speed:v.speed}
    }
    const step=advanceFreeWalker(actor.walker,local(prev),local(car),walking(site.half))
    const seen=(rule:string)=>events.some(e=>e.rule===rule && 'crossing' in e && e.crossing===crossing)
    if (step.walker.blocked && !seen('blocked')) record({tick,along,rule:'blocked',crossing})
    if (step.pass && !seen('nearMiss')) record({tick,along,rule:'nearMiss',crossing,closePass:step.pass})
    if (step.contact) {
      record({tick,along,rule:'pedestrianContact',crossing})
      outcome='collision'
    }
    return {crossing,walker:step.walker}
  })

  const outside=[-2.2,2.2].some(z=>[-0.9,0.9].some(x=>!onStreet(route,bodyPoint(car,x,z),along)))
  if (outcome==='driving' && outside) {
    record({tick,along,rule:'kerb'})
    outcome='collision'
  } else if (outcome==='driving' && (place.distance>lostDistance || along<route.start-12)) {
    record({tick,along,rule:'miss'})
    outcome='off-route'
  } else if (outcome==='driving' && along>=route.finish && Math.cos(car.heading-place.heading)>0.9) outcome='finished'

  return {...prev,...car,...lamps,tick,along,right,gaze,fastTicks,opposingTicks,reservedTicks,signalSince,nextLight,crossedLight,committed,nextTurn,
    checked,walkers,events,eventTick,outcome}
}
