import { parkingRoads, turnRoads, twoLaneRoundabout } from '../content/road-scenarios'
import cycleTurn from '../content/cycle-turn.json'
import leftTurn from '../content/left-turn.json'
import { traceSeconds } from './recorded-trace'
import { oncomingBadges } from './oncoming-badges'
import { dualId, roundabout, roundaboutRoute } from '../sim/roundabout-road'
import { course, courseFile } from '../content/course-scenarios'
import parking from '../content/parking.json'
import narrow from '../content/narrow-street.json'
import { kallioWalkerPoint } from '../content/kallio-crossings'
import { approachPoint, approachWidth, stopZone } from '../content/kallio-approach'
import { plannedRoadWidth, recordedKallioRoute, routePoint } from '../content/kallio-route-drive'
import { kallioRiderPose } from '../sim/kallio-cyclist'
import { examFile } from '../content/exam-scenarios'
import { roadPose, route } from '../sim/exam-road'
import type { Session } from '../sim/replay'

type World = Session['world']
type Point = { x: number, z: number }
type Bounds = {left:number,right:number,top:number,bottom:number}

// The envelope includes mirrors and bumper corners at every heading.
function withCar(bounds:Bounds,car:Point) {
  return {
    left:Math.min(bounds.left,car.x-2.6),right:Math.max(bounds.right,car.x+2.6),
    top:Math.min(bounds.top,car.z-2.6),bottom:Math.max(bounds.bottom,car.z+2.6),
  }
}

// Keep the full manoeuvre steady during a normal run. A deviation expands
// only the affected edge.
function fitManoeuvre(bounds:Bounds,car:Point,width:number,height:number,fov:number,labelHeight=width<=560 ? 134 : 88) {
  const {left,right,top,bottom}=withCar(bounds,car)
  // Match #junction-caption's two-line area. It moves below the location
  // label at 35 rem. Reserve it even when the guide is toggled off.
  const inset=Math.min(.58,labelHeight/height)
  const span=Math.max((bottom-top+2)/(1-inset),(right-left+2)*height/width)
  return {
    x:(left+right)/2,z:(top+bottom-inset*span)/2,
    // At roof height the entire footprint must still fit the viewport.
    height:1.8+span/(2*Math.tan(fov*Math.PI/360)),
  }
}

// Keep the scale fixed through extra laps and include the full outbound
// stretch. The destination marker lies between the ring and the finish.
const roundaboutBounds=new Map(Object.values(roundabout.scenarios).map(({id})=>{
  const dual=id===dualId
  const radius=(dual ? twoLaneRoundabout.map : roundabout.map).outerRadius+2
  const ring={left:-radius,right:radius,top:-radius,bottom:radius}
  const {target}=roundaboutRoute(id)
  const finish=dual ? twoLaneRoundabout.map.finishDistance : roundabout.triggers.finishDistance
  const exit=target.toWorld(-target.pathX,finish+1)
  return [id,withCar(dual ? ring : withCar(ring,roundabout.spawn),exit)]
}))

export function roundaboutFraming(state:Extract<Session,{world:'roundabout'}>,width:number,height:number,fov:number) {
  // The roundabout caption and the place name share a row even on phones.
  return fitManoeuvre(roundaboutBounds.get(state.scenarioId)!,state,width,height,fov,70)
}

const bays=[course.stopBay,course.reverseBay]
const courseBounds={
  left:Math.min(...course.cones.map(([x])=>x),...bays.map(b=>b.x-b.width/2)),
  right:Math.max(...course.cones.map(([x])=>x),...bays.map(b=>b.x+b.width/2)),
  top:Math.min(...course.cones.map(([,z])=>z),...bays.map(b=>b.z-b.length/2)),
  bottom:Math.max(...course.cones.map(([,z])=>z),...bays.map(b=>b.z+b.length/2)),
}
const approachBounds=withCar(courseBounds,courseFile.spawn)

export function courseBayFraming(state:Extract<Session,{world:'course'}>,width:number,height:number,fov:number) {
  if(state.drill==='avoidance') {
    const {z}=state
    // Include both gate openings laterally even when the learner drove wide.
    const {gates,gateWidth}=course.avoidance
    // Ease the return gate into view as the car approaches the obstacle row.
    const progress=Math.max(0,Math.min(1,1-(z-gates[0].z)/14))
    const target=gates[0].z+(gates[1].z-gates[0].z)*progress
    return fitManoeuvre({left:gates[1].x-gateWidth/2-2,right:gates[0].x+gateWidth/2+2,
      top:Math.min(z-14,target-2),bottom:z+7},state,width,height,fov)
  }
  if(state.cornerRun) {
    const {x,z}=state
    return fitManoeuvre({left:x-11,right:x+11,top:z-11,bottom:z+11},state,width,height,fov)
  }
  if(state.variant==='reverse') return fitManoeuvre(courseBounds,state,width,height,fov)
  if(state.drill!=='stop' && state.drill!=='combined') return
  return fitManoeuvre(approachBounds,state,width,height,fov)
}

// The painted outlines of all three spaces have the same size and rotation.
// Include the approach so the closest gap can be compared before and after a turn.
const markedSpaces=new Map<string,Bounds>()
for(const variant of Object.values(parking.scenarios)) {
  const {target,parked,outerEdge}=parkingRoads.get(variant.id)!
  if(!parked.length) continue
  const c=Math.abs(Math.cos(target.heading)),s=Math.abs(Math.sin(target.heading))
  const dx=(target.width*c+target.length*s)/2
  const dz=(target.length*c+target.width*s)/2
  const spaces=[target,...parked]
  const bounds={
    left:Math.min(...spaces.map(p=>p.x))-dx,right:Math.max(...spaces.map(p=>p.x))+dx,
    top:Math.min(...spaces.map(p=>p.z))-dz,bottom:Math.max(...spaces.map(p=>p.z))+dz,
  }
  // Keep the framing stable even if the driver finishes against the kerb.
  const approach=withCar(bounds,{x:parking.spawn.x,z:variant.startZ})
  markedSpaces.set(variant.id,withCar(approach,{x:outerEdge-0.9,z:target.z}))
}

export function parkingBayFraming(state:Extract<Session,{world:'parking'}>,width:number,height:number,fov:number) {
  const bounds=markedSpaces.get(state.scenarioId)
  if(bounds) return fitManoeuvre(bounds,state,width,height,fov)
}

// The labels occupy the left edge. Keep even the outer edges of the
// vehicles clear of them and only shift the junction over when necessary.
function fitTurn({left,right,top,bottom}:Bounds,width:number,height:number,fov:number) {
  const labels=Math.min(width/2,240)
  const span=Math.max(bottom-top+2,(right-left+2)*height/(width-labels))
  const field=2*Math.tan(fov*Math.PI/360)
  const altitude=1.8+span/field
  const edge=left-1+(width/2-labels)*altitude*field/height
  return {x:Math.min((left+right)/2,edge),z:(top+bottom)/2,height:altitude}
}

// Keep the junction, both road users and the rider's entire preview visible
// until the rider clears the crossing.
const cycleRoad=turnRoads['cycle-turn']
const riderStart=Math.max(...Object.values(cycleTurn.scenarios).map(({traffic})=>traffic[0].z+traffic[0].spawnSpread))
export function cycleTurnFraming(state:Extract<Session,{world:'cycle-turn'}>,width:number,height:number,fov:number) {
  const bounds=withCar({
    left:cycleRoad.center.x-cycleRoad.entrySide-1,
    right:cycleTurn.triggers.finishX+4,
    top:cycleRoad.northEdge-Math.max(12,traceSeconds*state.cruise)-3,
    // A distant rider in a custom exercise should not shrink the entire junction.
    bottom:Math.max(cycleTurn.spawn.z,riderStart,Math.min(state.cyclistZ,riderStart+15))+3,
  },state)
  return fitTurn(bounds,width,height,fov)
}

// Follow the rear of the oncoming queue until both cars are near the
// junction. Keep a steady view through the turn as they pass the learner.
export function leftTurnFraming(state:Extract<Session,{world:'left-turn'}>,width:number,height:number,fov:number) {
  const road=turnRoads['left-turn']
  const bounds=withCar({
    left:leftTurn.triggers.finishX-4,
    right:road.center.x+road.entrySide+5,
    top:Math.min(road.center.z-road.exitSide-13,state.traffic[1].z-7),
    bottom:leftTurn.spawn.z+5,
  },state)
  // When distant cars queue tightly, the second number sits to the left
  // of the first one. Reserve its footprint too, even on a short phone.
  const view=fitTurn(bounds,width,height,fov)
  const unit=view.height*2*Math.tan(fov*Math.PI/360)/height
  const edge=Math.min(...oncomingBadges(state,unit).map(b=>b.x-b.radius))
  if(edge>=bounds.left) return view
  return fitTurn({...bounds,left:edge},width,height,fov)
}

// Hold the scale through the whole meeting, including the earliest possible
// approach. Once traffic passes the start, don't follow it down the street.
const approachZ=new Map<string,number>(Object.values(narrow.scenarios).map(({id,traffic})=>
  [id,traffic[0].z-traffic[0].spawnSpread]))

export function narrowStreetFraming(state:Extract<Session,{world:'narrow-street'}>,width:number,height:number,fov:number) {
  // Allow the last simulation step to cross the finish without a camera nudge.
  const top=Math.min(narrow.triggers.finishZ-1,approachZ.get(state.scenarioId) ?? state.oncomingZ,state.z)-4
  const bottom=Math.max(narrow.spawn.z,state.z)+4
  // The location and caption sit to the left of the road. Only move the
  // centreline over when they would cover a car or a roadside sign.
  const labels=Math.min(width/2,240)
  const edge=narrow.map.roadHalfWidth+narrow.map.pavementWidth+1
  const span=Math.max(bottom-top,2*edge*height/(width-labels))
  const field=2*Math.tan(fov*Math.PI/360)
  const altitude=3+span/field
  const metresPerPixel=altitude*field/height
  return {x:Math.min(0,(width/2-labels)*metresPerPixel-edge),z:(top+bottom)/2,height:altitude}
}

// Keep the crossing in view on portrait screens too. Fade the influence of
// distant actors so the camera never jumps when the nearest walker changes.
export function kallioFraming(state:Extract<Session,{world:'kallio'}>,aspect:number,fov:number) {
  let left=0,right=0,top=0,bottom=0
  function include(point:Point) {
    const dx=point.x-state.x,dz=point.z-state.z
    const weight=Math.max(0,Math.min(1,(50-Math.hypot(dx,dz))/22))
    left=Math.min(left,dx*weight)
    right=Math.max(right,dx*weight)
    top=Math.min(top,dz*weight)
    bottom=Math.max(bottom,dz*weight)
  }
  for(const {walker,site} of state.pedestrians ?? []) include(kallioWalkerPoint(walker.x,site))
  if(state.walker) include(kallioWalkerPoint(state.walker.x))
  if(state.cyclist) include(kallioRiderPose(state.cyclist.at))
  const route=state.route && recordedKallioRoute(state)
  const start=route?.bayStart ?? stopZone.start
  for(const at of [start,route?.bayEnd ?? stopZone.end]) {
    include(route?routePoint(route,at,plannedRoadWidth/4):approachPoint(at,approachWidth/4))
  }
  const span=Math.max(29,29/aspect,bottom-top+12,(right-left+12)/aspect)
  return {x:state.x+(left+right)/2,z:state.z+(top+bottom)/2,height:span/(2*Math.tan(fov*Math.PI/360))}
}

// Keep both bumpers and some road beyond them visible, including in portrait.
// Cap the span once traffic recedes so the learner's car stays legible.
export function stationFraming(state:Extract<Session,{world:'kamppi'}>,aspect:number,fov:number) {
  const cars=state.traffic
  if(!cars?.length) return
  const other=cars.reduce((a,b)=>Math.abs(a.at-state.along)<Math.abs(b.at-state.along)?a:b)
  const dx=other.x-state.x,dz=other.z-state.z
  const span=Math.min(1,38/Math.hypot(dx,dz))
  const x=state.x+dx*span/2,z=state.z+dz*span/2
  const extent=Math.max(18,Math.abs(dz)*span+11,(Math.abs(dx)*span+11)/aspect)
  return {x,z,height:extent/(2*Math.tan(fov*Math.PI/360))}
}
/** 'car' follows the learner's car; 'scene' frames the exercise's fixed junction or course. */
export type AboveFocus = 'car' | 'scene' | ((state: Session) => Point)

/**
 * Where the overhead replay camera looks, per world. The compiler requires an entry for every
 * world, so a new world (an imported city district) decides its overhead framing here.
 */
export const aboveFocus: { [W in World]: AboveFocus } = {
  kallio: 'car',
  kamppi: 'car',
  'city-drive': 'car',
  parking: state => {
    if(state.world!=='parking') return state
    const {target,crosswalk}=parkingRoads.get(state.scenarioId)!
    // Keep the whole car in shot even on the long approach and in the side street.
    const follow=(car:number,goal:number)=>car+Math.max(-6,Math.min(6,goal-car))
    // Centre the gap so that the replay caption does not cover the first stripe.
    const focusZ=crosswalk ? (state.z+crosswalk.nearZ)/2 : target.z
    return {x:follow(state.x,target.x),z:follow(state.z,focusZ)}
  },
  'night-road': state => ({ x: state.x, z: state.z - 14 }),
  // Keep the rails in frame from the first eligible check until the rear clears.
  railway: state => ({x:state.x,z:state.z-Math.min(14,Math.max(0,state.z/2))}),
  'lane-change': 'car', 'bus-stop': 'car', 'shared-street': 'car', roadworks: 'car',
  // Ease the crossing into the clear area below the mobile HUD by the
  // first pedestrian step. Follow the road tangent through bends.
  'exam-road': state => {
    if(state.world!=='exam-road' || state.parking) return state
    const range=examFile.triggers.walkStartDistance
    const ahead=route.crosswalks.find(at=>at>state.distance && at-state.distance<2*range)
    if(ahead===undefined) return state
    const gap=ahead-state.distance
    return roadPose(state.distance+.68*Math.min(gap,2*range-gap),examFile.spawn.x)
  },
  motorway: 'car', 'rural-entry': 'car', overtaking: 'car', 'free-drive': 'car', signposted: 'car', 'rural-tour': 'car',
  street: 'scene', course: 'scene', departure: 'scene', crossing: 'scene', 'cycle-turn': 'scene', 'left-turn': 'scene',
  // Follow the north exit beyond the ring so the car stays in shot on the longer two-lane route.
  roundabout: state => ({x:0,z:Math.min(3,state.z+25)}),
  'narrow-street': 'scene', school: 'scene',
}
