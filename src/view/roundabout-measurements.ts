import {carHalfSize,roadUserContact} from '../sim/collisions'
import type {RoundaboutState} from '../sim/roundabout'
import {circulatingPose,roundabout} from '../sim/roundabout-road'
import {bodyPoint,type Pose} from '../sim/vehicle'

const halfWidth=carHalfSize.x,halfLength=carHalfSize.y

export function toYieldMarkings(frame:RoundaboutState) {
  if(frame.dual || frame.phase!=='approach') return
  const front=frame.z-halfLength*Math.abs(Math.cos(frame.heading))-halfWidth*Math.abs(Math.sin(frame.heading))
  const remaining=front-roundabout.map.yieldDistance
  if(remaining>=0) return remaining
}

// A nearest pair on two disjoint rectangles always includes a corner of one.
// Project both sets of corners to the opposite body. This also works for old
// recordings that play without loading the physics engine.
export function roundaboutGap(frame:RoundaboutState) {
  const other=circulatingPose(frame.trafficDistance,frame.scenarioId)
  // Limit the line to a nearby encounter so it doesn't run across the island.
  const range=10
  if(Math.hypot(frame.x-other.x,frame.z-other.z)>range+2*Math.hypot(halfLength,halfWidth)) return
  if(frame.outcome==='collision' || roadUserContact(frame,other.x,other.z,'car',1,other.heading))
    return {distance:0,path:''}

  let distance=Infinity,path=''
  function measure(from:Pose,to:Pose) {
    const c=Math.cos(to.heading),s=Math.sin(to.heading)
    for(const x of [-halfWidth,halfWidth]) for(const z of [-halfLength,halfLength]) {
      const corner=bodyPoint(from,x,z)
      const dx=corner.x-to.x,dz=corner.z-to.z
      const edge=bodyPoint(to,
        Math.max(-halfWidth,Math.min(halfWidth,dx*c+dz*s)),
        Math.max(-halfLength,Math.min(halfLength,dz*c-dx*s)))
      const gap=Math.hypot(edge.x-corner.x,edge.z-corner.z)
      if(gap<distance) {
        distance=gap
        path='M'+corner.x+' '+corner.z+' L'+edge.x+' '+edge.z
      }
    }
  }
  measure(frame,other)
  measure(other,frame)
  if(distance<=range) return {distance,path}
}
