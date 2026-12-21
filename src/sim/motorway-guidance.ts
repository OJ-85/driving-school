import {motorway,rampShift} from '../content/motorway-road'
import {freshMotorwayCheck,motorwayGap,motorwayLimit,upcomingMotorwayLimit,type MotorwayState} from './motorway'
import {HZ,wheelbase} from './vehicle'

const {map,triggers}=motorway

// Use bumper gaps in the receiving lane. Allow for a closing car during
// the lateral move and for the remaining speed difference under braking.
export function mergeSpace(s:MotorwayState) {
  const {front,rear,beside}=motorwayGap(s)
  const speed=Math.max(0,s.speed*Math.cos(s.heading))
  const gain=front ? Math.max(0,speed-front.speed) : 0
  const closing=rear ? Math.max(0,rear.speed-speed) : 0
  const frontTarget=triggers.followingSeconds*speed+gain*(.7+gain/14)+4
  // Keep at least a second of rear clearance even at equal speeds.
  const rearTarget=Math.max(5,rear?.speed ?? 0)+closing*(3+closing/9)
  const blocked=beside ? 'beside' : rear && rear.gap<rearTarget ? 'rear' :
    front && front.gap<frontTarget ? 'front' : undefined
  return {front,rear,frontTarget,rearTarget,blocked}
}

function motorwayPedal(s:MotorwayState,space:ReturnType<typeof mergeSpace>) {
  const ramp=s.phase==='exit'
  const limit=(ramp ? map.rampLimit : upcomingMotorwayLimit(s) ?? motorwayLimit(s))/3.6
  // Keep a margin for the held accelerator and pedal return. While waiting
  // for the first gap, let the faster through traffic pass.
  let target=limit-1.6
  if (s.phase==='entry' && space.blocked) target=Math.min(target,13)
  else if (!ramp && space.front) {
    const {front,frontTarget}=space
    const spare=front.gap-frontTarget
    target=Math.min(target,front.speed+spare/6,(front.gap-4)/triggers.followingSeconds)
    if (spare<0 && s.speed>front.speed) return 'slow'
  }
  if (s.speed>limit-.6 || s.speed>target+2) return 'slow'
  if (!ramp && s.z<=map.exitStartZ && s.speed>15) return 'coast'
  return s.speed<target-(s.pedal>.1 ? 0 : .9) ? 'gas' : 'coast'
}

function preparation(s:MotorwayState,space:ReturnType<typeof mergeSpace>) {
  const entry=s.phase==='entry'
  if (s.phase==='merging' || s.phase==='leaving') return 'crossing'
  if (s.phase==='exit') return 'ramp'
  if (!entry && s.z>map.exitBoardZ) return 'main'
  // The acceleration lane starts narrowing before its painted line ends.
  const until=entry ? s.z-map.entryTaperZ : s.z-map.splitZ
  const started=entry ? s.heading<-.02 : s.heading>.02
  if (!started && until<Math.max(30,s.speed*3)) return 'missed'
  if (entry && space.blocked) return space.blocked
  if (entry && s.speed<10) return 'build'
  const toOpening=entry ? 0 : Math.max(0,s.z-map.exitFullZ)
  if (toOpening>s.speed*3.5) return 'approach'
  if (s.hazardsSince!=null) return 'hazards'
  // Checks must still count when the leading corner crosses the line.
  const crossing=s.tick+Math.ceil(HZ*(1.5+toOpening/Math.max(1,s.speed)))
  if (!freshMotorwayCheck(crossing,s.mirrorAt)) return 'mirror'
  if (!freshMotorwayCheck(crossing,s.shoulderAt)) return 'shoulder'
  if (s.signal!==(entry?'left':'right')) return 'signal'
  return toOpening>0 ? 'wait' : 'change'
}

function steer(s:MotorwayState,auxiliary:boolean,direct:boolean) {
  // Predict lateral motion as the steering returns to centre. Look far
  // enough along the ramp to enter its diagonal section smoothly.
  const ahead=direct ? .85 : 1.15
  const preview=s.z-s.speed*(ahead+(direct ? .12 : 0))
  const target=map.laneWidth*(auxiliary ? 1.5 : .5)+(auxiliary ? rampShift(preview) : 0)
  const sideways=s.speed*Math.sin(s.heading)
  const desired=Math.max(-2.2,Math.min(s.phase==='exit' ? 3 : 2.2,(target-s.x)/ahead))
  const predicted=sideways+(direct ? .18 : .42)*s.speed**2*Math.tan(s.steering)/wheelbase
  const band=direct ? .45 : .38
  return predicted>desired+band ? -1 : predicted<desired-band ? 1 : 0
}

export function motorwayMotion(s:MotorwayState,direct:boolean) {
  const space=mergeSpace(s)
  const stage=preparation(s,space)
  const auxiliary=s.phase==='entry' ? stage!=='change' : s.phase==='leaving' || s.phase==='exit' || stage==='change'
  const pedal=stage==='missed' && s.phase==='entry' ? 'slow' : motorwayPedal(s,space)
  return {stage,space,steer:steer(s,auxiliary,direct),pedal}
}
