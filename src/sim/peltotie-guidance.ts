import {meetingBrakeSeconds,overtaking,passBody,passDistances,passWindow,recentPassCheck,type OvertakingState} from './overtaking'
import {HZ,wheelbase} from './vehicle'

const {map,triggers}=overtaking

// Use the same bumper separation and forward speed as the following grade.
export function followingMotion(s:OvertakingState) {
  const {halfZ,cos}=passBody(s.heading)
  const {front}=passDistances(s.z,halfZ,s.lead.z)
  const speed=Math.max(0,s.speed*cos)
  const target=speed*triggers.followingSeconds
  const closing=Math.max(0,speed-s.lead.speed)
  const spare=front-target
  // Leave room for a reaction and for the closing speed to fall under braking.
  const reserve=closing*(.7+closing/14)
  const limit=map.limit/3.6
  if (s.lead.braking || s.lead.speed===0 || front<2)
    return {front,target,action:s.speed===0 ? 'hold' : 'stop'} as const
  if (s.speed>limit || (closing>0 && spare<reserve+2))
    return {front,target,action:'slow'} as const
  // A held key continues to add speed while the pedal returns. Keep that
  // margin below both the speed limit and the exercise's time-gap target.
  // Keep some approach speed on the passing stretch while space permits.
  const cruise=!s.solid && s.signal!=='right' ? Math.max(overtaking.spawn.speed+.9,s.lead.speed) : s.lead.speed
  const cap=Math.min(limit-1.7,(front-reserve)/triggers.followingSeconds-1.9,cruise)
  const gas=speed<cap-(s.pedal>.1 || !s.speed ? 0 : .9)
  return {front,target,action:gas ? 'gas' : 'coast'} as const
}

// A signal expresses intent, not permission to move into the opposing lane.
export function passPreparation(s:OvertakingState) {
  if (s.solid || s.signal==='right') return 'follow'
  const {halfZ,cos}=passBody(s.heading)
  // passWindow measures from the fronts. When the centres draw level the
  // car is still alongside, even if it is no longer counted as approaching.
  const alongside=s.oncoming.some(car=>Math.abs(car.z-s.z)<=halfZ+2.2)
  if (alongside) return 'alongside'
  // The grade assumes an immediate jump to the limit. Plan at coached
  // cruise speed and allow for acceleration at 2.6 - 0.45 m/s².
  const limit=map.limit/3.6
  const cruise=limit-.8
  const {needed,available}=passWindow(s.z,halfZ,s,cruise,0)
  const speed=s.speed*cos
  const gain=cruise-s.lead.speed
  if (gain<=0 || speed<=0 || speed>limit) return 'wait'
  const lostTime=Math.max(0,cruise-speed)**2/(2*2.15*gain)
  // Allow two seconds to clear the opposing lane before the other
  // driver would brake, and one more to straighten before the finish.
  const catchUp=needed+lostTime
  const distance=cruise*(catchUp+3)-gain*lostTime
  const {front}=passDistances(s.z,halfZ,s.lead.z)
  const margin=front-speed*triggers.followingSeconds
  // The first second of acceleration raises the following target while
  // we are still in the lead car's path. Spend this reserve only once.
  const reserve=2.15*triggers.followingSeconds+Math.max(0,speed-s.lead.speed)+1.075
  const movingLeft=s.heading<0 && s.signal==='left'
  if (margin<(movingLeft ? 0 : reserve) || available<catchUp+2+meetingBrakeSeconds || s.z-triggers.finishZ<distance) return 'wait'
  if (s.hazardsSince!=null) return 'hazards'
  // A glance must still count when the car begins moving across, not
  // just while the learner is preparing to use the indicator.
  const start=s.tick+HZ
  if (!recentPassCheck(start,s.leftMirror)) return 'mirror'
  if (!recentPassCheck(start,s.leftShoulder)) return 'shoulder'
  return s.signal==='left' ? 'outbound' : 'signal'
}

export function passSteering(s:OvertakingState,left:boolean,direct:boolean) {
  // Aim for a lateral speed in m/s. Ease off before the lane centre and
  // allow for the remaining turn as the stick or keyboard returns to zero.
  // Leave a little more room by the centre line for corrections after the return.
  const sideways=s.heading*s.speed
  const droppingBack=s.signal==='right' && s.z>s.lead.z
  const centre=overtaking.spawn.x+(direct || droppingBack ? .14 : 0)
  const error=centre*(left ? -1 : 1)-s.x
  const desired=Math.max(-2.5,Math.min(2.5,direct ? 1.16*(error-.06*sideways) : error-.2*sideways))
  const predicted=sideways+(direct ? .18 : .42)*s.speed**2*Math.tan(s.steering)/wheelbase
  const band=direct ? .49 : .43
  return predicted>desired+band ? -1 : predicted<desired-band ? 1 : 0
}

export function passPedal(s:OvertakingState,direct:boolean) {
  const limit=map.limit/3.6
  if (s.speed>limit) return 'slow'
  // Leave room for the last part of the throttle ramp after release.
  const cap=limit-(direct ? .85 : .7+.54*s.pedal)
  return s.speed<cap-(s.pedal>.1 ? 0 : .3) ? 'gas' : 'coast'
}

export function passingMotion(s:OvertakingState,direct:boolean) {
  const {halfZ,cos}=passBody(s.heading)
  const {front,rear}=passDistances(s.z,halfZ,s.lead.z)
  const target=triggers.returnSeconds*s.lead.speed
  const closing=s.speed*cos-s.lead.speed
  const {needed,available}=passWindow(s.z,halfZ,s)
  const abort=front>=0 && (s.signal==='right' || available<needed || s.phase==='returning')
  const clear=abort ? front>=s.speed*cos*triggers.followingSeconds && closing<=0 : rear>=target
  const action=abort ? (closing>0 ? 'slow' : followingMotion(s).action) : passPedal(s,direct)
  function stage():'outbound'|'passing'|'drop'|'mirror'|'signal'|'hazards'|'returning'|'passed' {
    if (s.passed) return 'passed'
    if (s.phase==='returning') return 'returning'
    if (abort && !s.reachedLeft) return 'returning'
    if (abort && !clear) return 'drop'
    // Start the mirror and signal sequence up to two seconds ahead of
    // the required clearance. Only steer home once the actual gap is there.
    if (!abort && rear<target-Math.max(0,closing)*2)
      return s.phase==='outbound' ? 'outbound' : 'passing'
    if (s.hazardsSince!=null) return 'hazards'
    if (!recentPassCheck(s.tick+HZ,s.backMirror)) return 'mirror'
    return s.signal!=='right' ? 'signal' : clear ? 'returning' : 'passing'
  }
  return {stage:stage(),action,rear,target} as const
}
