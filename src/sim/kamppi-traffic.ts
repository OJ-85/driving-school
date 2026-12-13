import { stationFinish, stationFork, stationLane, stationLights, stationMap, stationPoint, stationPosition } from '../content/kamppi-station'
import { committedOnAmber, junctionLights, speedAtSignal } from './traffic-lights'
import type { PassSample } from './close-pass'
import { HZ, type Pose, type Vehicle } from './vehicle'
import { crossingPhase, type StationPedestrian } from './kamppi-crossings'

// Training offsets, not a live Helsinki signal plan.
export function stationPhase(index:number,tick:number,pedestrians?:readonly StationPedestrian[]) {
  const actor=pedestrians?.find(a=>a.site.light===index)
  if (actor) return crossingPhase(actor,tick).vehicle
  return junctionLights(tick,[2,20,14][index]).player
}

export interface QueueCar extends Pose {
  pass?:PassSample
  at:number
  speed:number
  braking:boolean
  signalling:boolean
  committed:boolean
  nextLight:number
}

// Clear the learner's finish gates by continuing down the mapped Postikatu exit.
const exitAt=stationFinish+15
let exitEnd=exitAt
const exit=stationMap.postikatu.slice(1).map(([x,z],i)=>{
  const [x0,z0]=stationMap.postikatu[i],start=exitEnd
  exitEnd+=Math.hypot(x-x0,z-z0)
  return {x0,z0,x,z,start,end:exitEnd}
})
function centreAt(at:number) {
  if (at<=exitAt) return stationPoint(at)
  const s=exit.find(seg=>at<=seg.end) ?? exit[exit.length-1]
  const t=(at-s.start)/(s.end-s.start)
  return {x:s.x0+t*(s.x-s.x0),z:s.z0+t*(s.z-s.z0)}
}

// Orient both axles along the lane through bends and the transition to one lane.
export function queuePose(at:number) {
  const centre=centreAt(at),a=centreAt(at-1.6),b=centreAt(at+1.6)
  const heading=Math.atan2(b.x-a.x,a.z-b.z),offset=stationLane(at)
  return {x:centre.x+offset*Math.cos(heading),z:centre.z+offset*Math.sin(heading),heading}
}

export function startQueue():QueueCar[] {
  return [48,35].map((at,i)=>({...queuePose(at),at,speed:5-i,braking:false,signalling:false,committed:false,nextLight:0}))
}

export function startPassingCar():QueueCar[] {
  const at=8
  return [{...queuePose(at),at,speed:6.8,braking:false,signalling:false,committed:false,nextLight:0}]
}

// Cars stay in order. A learner merging back in front becomes the nearer obstacle.
export function advanceQueue(cars:readonly QueueCar[],player:Vehicle,tick:number,onCutIn?:()=>void) {
  const p=stationPosition(player)
  const result:QueueCar[]=[]
  for (const car of cars) {
    let {at,nextLight}=car
    const light=stationLights[nextLight],front=at+2.2
    const phase=light && stationPhase(nextLight,tick)
    const committed=!!light && committedOnAmber(phase,stationPhase(nextLight,tick-1),car.committed,light.at-front,car.speed)
    const line=light && phase!=='green' && !committed ? light.at : exitEnd
    let room=Math.max(0,line-front-1)
    const cruising=at>stationFinish-6 ? 4 : at>stationFork-6 && at<191 ? 5 : 6.8
    let target=Math.min(cruising,speedAtSignal(7,room,2.8))
    const lead=result.at(-1)
    const merging=p.at>at && Math.abs(p.right-stationLane(p.at))<1.9 && (!lead || p.at<lead.at)
    const ahead=merging ? {at:p.at,speed:Math.max(0,player.speed)} : lead
    const freeTarget=target
    if (ahead) {
      const gap=Math.max(0,ahead.at-at-4.4-2)
      room=Math.min(room,gap)
      const follow=Math.max((gap+0.4*ahead.speed)/1.8,speedAtSignal(1.5,gap,2.8))
      target=Math.min(target,follow,Math.sqrt(ahead.speed**2+2*2.8*gap))
      if (car.speed===0 && gap<0.6) target=0
    }
    if (room<0.05) target=0
    const speed=Math.min(room*HZ,Math.max(car.speed-4.5/HZ,Math.min(car.speed+1.9/HZ,target)))
    if (merging && speed<car.speed && target<freeTarget && freeTarget>=car.speed) onCutIn?.()
    at+=speed/HZ
    if (light && at+2.2>=light.at) nextLight++
    result.push({...queuePose(at),at,speed,braking:speed<car.speed || speed===0,
      signalling:at>=stationFork-22 && at<stationFork+15,nextLight,committed:nextLight===car.nextLight && committed})
  }
  return result
}

export function nearestAhead(cars:readonly QueueCar[],player:Pose) {
  const p=stationPosition(player)
  if (Math.abs(p.right-stationLane(p.at))>=1.8) return
  for (let i=cars.length-1;i>=0;i--) if (cars[i].at>p.at) return cars[i]
}
