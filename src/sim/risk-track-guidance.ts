import {brakingSurfaces} from '../content/braking-surfaces'
import {course} from '../content/course-scenarios'
import {lateralBudget} from '../controls/steering'
import {carHalfSize} from './collisions'
import {coneRadius} from './course-collisions'
import type {PracticeState} from './practice'
import {wheelbase} from './vehicle'

const {avoidance,corner}=course
const clamp=(value:number,bound:number)=>Math.max(-bound,Math.min(bound,value))

// Predict the turn remaining as the key or stick returns to centre. Grip
// limits how much the heading can change, even at full steering lock.
function guide(s:PracticeState,grip:number,direct:boolean,angle:number,offset:number,curve=0) {
  const sideways=s.speed*Math.sin((s.assists?.travelHeading ?? s.heading)-angle)
  const lag=direct ? .19 : .46
  const lateral=clamp(s.speed**2*Math.tan(s.steering)/wheelbase,Math.min(grip,lateralBudget))
  const desired=clamp(offset-.2*sideways,2)+curve*(direct ? .36 : lag)
  const predicted=sideways+lag*lateral
  const band=direct ? .35 : .32
  // Ease off in a right bend. Ask for countersteer only if the car has
  // already moved towards the inside edge, to avoid alternating inputs.
  if (curve>0 && predicted>=desired-band && offset>-.65) return 0
  return predicted>desired+band ? -1 : predicted<desired-band ? 1 : 0
}

export function clearedBypass(s:PracticeState) {
  const rear=s.z+carHalfSize.y*Math.abs(Math.cos(s.heading))+carHalfSize.x*Math.abs(Math.sin(s.heading))
  return s.gatesPassed>0 && rear<avoidance.gates[0].z-coneRadius
}

export function avoidanceMotion(s:PracticeState,direct:boolean) {
  const grip=brakingSurfaces[s.surface!].deceleration
  const target=avoidance.gates[clearedBypass(s)?1:0]
  // Slow on the approach, leaving the grip available for steering at the gates.
  const slow=!s.avoidanceStart && s.speed>Math.min(8.5,6.2+grip*.35)
  const pedal=slow ? 'slow' : s.speed<3.2 ? 'gas' : 'coast'
  const steer=slow ? 0 : guide(s,grip,direct,0,target.x-s.x)
  return {steer,pedal}
}

export function bendPace(s:PracticeState) {
  // Leave a margin for entering the icy grooves from a snow shoulder.
  const surface=s.cornerRun?.ruts ? 'ice' : s.surface!
  return Math.min(6.5,Math.sqrt(brakingSurfaces[surface].deceleration*corner.radius)*.85)
}

export function bendMotion(s:PracticeState,direct:boolean) {
  const run=s.cornerRun!
  const grip=run.ruts?.grip ?? brakingSurfaces[s.surface!].deceleration
  const pace=bendPace(s)
  // Coasting loses 0.45 m/s². Release the brake when rolling alone
  // should get us down to the target speed at the start of the arc.
  const approach=Math.max(0,s.z)
  const slow=!run.entry && s.speed**2>pace**2+2*.45*approach
  const pedal=slow ? 'slow' : s.speed<pace*.74 ? 'gas' : 'coast'
  const angle=s.z>=0 ? 0 : s.x>=0 ? Math.PI/2 : Math.atan2(-s.z,-s.x)
  const offset=-s.x*Math.cos(angle)-s.z*Math.sin(angle)-corner.radius
  const inCurve=s.z<s.speed*(direct ? .3 : .5) && s.x<-s.speed*(direct ? .1 : .22)
  const steer=guide(s,grip,direct,angle,offset,inCurve ? s.speed**2/corner.radius : 0)
  return {steer,pedal}
}
