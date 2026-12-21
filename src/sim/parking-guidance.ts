import {parkingRoads} from '../content/road-scenarios'
import {parkingPosition,type ParkingState} from './parking'
import {fullLock,wheelbase} from './vehicle'

const radius=wheelbase/Math.tan(fullLock)
type Steering=-1|0|1
type BayAdvice={steer:Steering,action:'park'|'brake'|'adjust'|'reenter'|'approach'|'gas'|'coast'}

// For marked spaces only. The target pose determines the turn, independently
// of the route taken or the number of frames spent on the approach.
export function bayMotion(s:ParkingState,direct:boolean):BayAdvice {
  const {target,reverseEntry}=parkingRoads.get(s.scenarioId)!
  const {inside,aligned}=parkingPosition(s)
  const speed=Math.abs(s.speed)
  const dx=target.x-s.x,dz=target.z-s.z
  const along=dx*Math.sin(target.heading)-dz*Math.cos(target.heading)
  const distance=reverseEntry ? -along : along
  const entered=!reverseEntry || s.reversedIntoSpace
  // Allow for a response, residual throttle and braking at low speed.
  const stopDistance=speed*(.34+speed/14)+s.pedal*.25
  const brake={steer:0,action:'brake'} as const
  const approach=speed ? brake : {steer:0,action:'approach'} as const
  if (inside && !entered) return speed ? brake : {steer:0,action:'reenter'}
  if (inside && aligned && (!speed || distance<=stopDistance+.08 || s.brake>.03))
    return speed ? brake : {steer:0,action:'park'}
  if (speed>2.3 || (distance<=stopDistance && (aligned || distance<=.04)))
    return speed ? brake : {steer:0,action:'adjust'}

  // Wheel return takes longer with the keyboard ramp. Leave a small angular
  // margin so the wheels are unwinding as the car lines up with the bay.
  const release=(direct ? .25 : .48)*speed/radius+.025
  let steer:Steering=0
  if (reverseEntry) {
    // Two opposing circular arcs need this much longitudinal space to
    // make the lateral shift. Leave room for an off-centre finish.
    const run=Math.sqrt(Math.max(0,4*radius*dx-dx*dx))
    if (!s.beganTurn && distance<run-1) return approach
    // The second arc still moves us towards the kerb by the lateral sweep.
    // Unwind first, then countersteer with enough room for that arc.
    const sweep=radius*(1-Math.cos(s.heading))
    const remaining=dx-sweep
    const unwind=direct ? 1.03 : 1.18
    const counter=.1+speed*(direct ? .36 : .52)
    if (remaining>unwind && dx>1.68 && s.heading>-.99 && s.steering>-.04) steer=1
    else if (s.heading+release<-.01 && (remaining<counter || s.steering<-.06 || dx<.85)) steer=-1
  } else {
    // The tangent points are R tan(angle/2) from the intersection of
    // the approach line and the centre line of the angled or square bay.
    const angle=target.heading
    // Even full lock would take the car beyond the far bay marking.
    const miss=dx*Math.cos(angle)+dz*Math.sin(angle)+radius*(1-Math.cos(angle-s.heading))
    if (s.heading<angle && miss>target.width/2) return approach
    const toTurn=-dz-dx/Math.tan(angle)-radius*Math.tan(angle/2)
    if (toTurn<(direct ? .39 : .75) && angle-s.heading>release) steer=1
    else if (s.heading-angle>.16) steer=-1
  }
  // Pulse the accelerator, leaving a coasting interval between prompts.
  const gas=speed<.45 || (s.pedal>.1 && speed<.83)
  return {steer,action:gas ? 'gas' : 'coast'}
}
