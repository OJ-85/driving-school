import { mappedSpeedLimit, plannedRoadWidth, routePoint, type PlannedRoute } from '../content/kallio-route-drive'
import type { PassSample } from './close-pass'
import { HZ, type Pose, type Vehicle } from './vehicle'

export interface KallioOncoming extends Pose {
  at:number
  speed:number
  cruise:number
  braking:boolean
  pass:PassSample|null
}

function pose(route:PlannedRoute,at:number) {
  const {x,z,heading}=routePoint(route,at,-plannedRoadWidth/4)
  return {x,z,heading:heading-Math.PI,at}
}

export function startKallioOncoming(route:PlannedRoute,seed:number):KallioOncoming {
  const sample=((Math.imul(seed,1664525)+1013904223)>>>0)/2**32
  const cruise=Math.min(mappedSpeedLimit(route.segments[0].road)/3.6,6+2*sample)
  return {...pose(route,78+14*sample),speed:cruise,cruise,braking:false,pass:null}
}

export function advanceKallioOncoming(prev:KallioOncoming,route:PlannedRoute,car:Vehicle) {
  const {dx,dz,heading}=route.segments[0]
  const x=prev.x-car.x,z=prev.z-car.z
  // Project the learner's whole car onto the approaching driver's axes, including
  // the front corner that swings into the lane before the centre crosses over.
  const c=Math.abs(Math.cos(car.heading-heading)),s=Math.abs(Math.sin(car.heading-heading))
  const ahead=x*dx+z*dz
  const gap=ahead-2.2-(2.2*c+0.9*s)
  const side=Math.abs(x*dz-z*dx)-0.9-(0.9*c+2.2*s)
  const closing=Math.max(0,car.speed*Math.cos(car.heading-heading))
  const decel=5.5
  const stopDistance=prev.speed**2/(2*decel)+closing*prev.speed/decel
  const braking=ahead>0 && side<0.2 && (prev.braking || gap<=stopDistance+2)
  const speed=braking ? Math.max(0,prev.speed-decel/HZ) : Math.min(prev.cruise,prev.speed+2/HZ)
  const at=prev.at-speed/HZ
  if (at< -2.2) return
  return {...prev,...pose(route,at),speed,braking}
}
