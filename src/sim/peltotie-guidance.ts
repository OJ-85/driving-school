import {overtaking,passBody,passDistances,passWindow,recentPassCheck,type OvertakingState} from './overtaking'
import {HZ} from './vehicle'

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
  const cap=Math.min(limit-1.7,front/triggers.followingSeconds-1.9,s.lead.speed)
  const gas=speed<cap-(s.pedal>.1 || !s.speed ? 0 : .9)
  return {front,target,action:gas ? 'gas' : 'coast'} as const
}

// A signal expresses intent, not permission to move into the opposing lane.
export function passPreparation(s:OvertakingState) {
  if (s.solid) return 'follow'
  const {halfZ,cos}=passBody(s.heading)
  const {needed,available}=passWindow(s.z,halfZ,s)
  // passWindow measures from the fronts. When the centres draw level the
  // car is still alongside, even if it is no longer counted as approaching.
  const alongside=s.oncoming.some(car=>Math.abs(car.z-s.z)<=halfZ+2.2)
  if (alongside) return 'alongside'
  // The replay's minimum time assumes the car is already at the limit.
  // Add the distance lost while accelerating at 2.6 - 0.45 m/s², expressed
  // as extra time to catch the lead car, and leave time to steer back.
  const limit=map.limit/3.6
  const speed=s.speed*cos
  const gain=limit-s.lead.speed
  if (gain<=0 || speed<=0 || speed>limit) return 'wait'
  const lostTime=(limit-speed)**2/(2*2.15*gain)
  const duration=needed+1.7
  const distance=limit*duration+s.lead.speed*lostTime
  const {front}=passDistances(s.z,halfZ,s.lead.z)
  if (front<speed*triggers.followingSeconds || available<duration+lostTime || s.z-triggers.finishZ<distance) return 'wait'
  if (s.hazardsSince!=null) return 'hazards'
  // A glance must still count when the car begins moving across, not
  // just while the learner is preparing to use the indicator.
  const start=s.tick+HZ
  if (!recentPassCheck(start,s.leftMirror)) return 'mirror'
  if (!recentPassCheck(start,s.leftShoulder)) return 'shoulder'
  return s.signal==='left' ? 'outbound' : 'signal'
}
