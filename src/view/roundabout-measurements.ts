import {carHalfSize} from '../sim/collisions'
import type {RoundaboutState} from '../sim/roundabout'
import {circulatingPose,roundabout} from '../sim/roundabout-road'
import {nearbyGap} from './nearby-gap'

const halfWidth=carHalfSize.x,halfLength=carHalfSize.y

export function toYieldMarkings(frame:RoundaboutState) {
  if(frame.dual || frame.phase!=='approach') return
  const front=frame.z-halfLength*Math.abs(Math.cos(frame.heading))-halfWidth*Math.abs(Math.sin(frame.heading))
  const remaining=front-roundabout.map.yieldDistance
  if(remaining>=0) return remaining
}

export function roundaboutGap(frame:RoundaboutState) {
  return nearbyGap(frame,circulatingPose(frame.trafficDistance,frame.scenarioId),'car',frame.outcome==='collision')
}
