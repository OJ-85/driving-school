import { freeRoad, freeStops } from '../content/free-driving'
import { yieldsTo, type Lane } from '../content/road-network'
import { HZ, type Pose, type Vehicle } from './vehicle'
import { roadUserContact } from './collisions'

const circuit = ['east','square','west','southwest','south','market']
const lanes = circuit.map((node,i) => freeRoad.outgoing.get(node)!.get(circuit[(i+1)%circuit.length])!)
const radius = 7
const cruise = 7.5
const braking = 5.5
// Trim each lane at its bend and join the two right-hand lane centres with a quarter circle.
const corners = lanes.map((lane,i) => {
  const next=lanes[(i+1)%lanes.length]
  const turning=lane.dx*next.dx+lane.dz*next.dz===0
  const corner=turning ? {x:lane.end.x+next.start.x-next.from.x,z:lane.end.z+next.start.z-next.from.z} : lane.end
  const trim=turning ? radius : 0
  return {entry:{x:corner.x-lane.dx*trim,z:corner.z-lane.dz*trim},exit:{x:corner.x+next.dx*trim,z:corner.z+next.dz*trim},turning}
})
let circuitLength=0
const sections=lanes.map((lane,i)=>{
  const start=corners[(i+corners.length-1)%corners.length].exit, corner=corners[i]
  const straight=Math.hypot(corner.entry.x-start.x,corner.entry.z-start.z)
  const at=circuitLength
  circuitLength+=straight+(corner.turning ? Math.PI*radius/2 : 0)
  const next=lanes[(i+1)%lanes.length]
  const turningLeft=lane.dx*next.dz-lane.dz*next.dx<0
  return {lane,next,start,corner,straight,at,end:circuitLength,turningLeft}
})

function routeAt(distance:number) {
  const at=distance%circuitLength
  const section=sections.find(section=>at<section.end)!
  const {lane,next,start,corner,straight}=section
  const travelled=at-section.at
  const signalling=section.turningLeft && travelled>=straight-22
  if (travelled<=straight) return {section,signalling,x:start.x+travelled*lane.dx,z:start.z+travelled*lane.dz,heading:Math.atan2(lane.dx,-lane.dz)}
  const angle=(travelled-straight)/radius, sin=Math.sin(angle), cos=Math.cos(angle)
  return {section,signalling,x:corner.entry.x+radius*(lane.dx*sin+next.dx*(1-cos)),z:corner.entry.z+radius*(lane.dz*sin+next.dz*(1-cos)),
    heading:Math.atan2(lane.dx*cos+next.dx*sin,-lane.dz*cos-next.dz*sin)}
}

export interface NeighbourCar extends Pose {
  distance:number
  speed:number
  signalling:boolean
  braking:boolean
  forced:boolean
  stopTicks?:number
  brakingForStop?:boolean
}
export function startNeighbourCar(seed:number):NeighbourCar {
  const distance=18+(seed>>>0)%17
  const {x,z,heading,signalling}=routeAt(distance)
  return {x,z,heading,signalling,distance,speed:cruise,braking:false,forced:false}
}

function remaining(at:Pose,lane:Lane) {
  return (lane.to.x-at.x)*lane.dx+(lane.to.z-at.z)*lane.dz
}

function givesWay(lane:Lane,other:Lane,signed:boolean) {
  if (signed && freeStops.has(other)) return false
  return yieldsTo(lane,other,signed && freeStops.has(lane) ? 'B6' : 'equal')
}

export function advanceNeighbourCar(prev:NeighbourCar,player:Vehicle,approach:Lane,signed=false):NeighbourCar {
  const {section:{lane,turningLeft}}=routeAt(prev.distance)
  const junction=remaining(prev,lane), playerGap=remaining(player,approach)
  let forced=false
  const stop=signed ? freeStops.get(lane) : undefined
  let stopTicks=stop ? prev.stopTicks ?? 0 : 0
  // Aim the front bumper slightly short of the painted line.
  const haltDistance=stop ? stop.setback+2.2+0.25 : 7.4
  const spaceToHalt=Math.max(0,junction-haltDistance)
  const stopSpeed=stop && stopTicks<HZ/2 ? Math.min(cruise,Math.sqrt(2*braking*spaceToHalt),spaceToHalt*HZ) : cruise
  let desired=stopSpeed
  const nearby=Math.hypot(prev.x-player.x,prev.z-player.z)<45
  if (nearby) {
    const dx=Math.sin(prev.heading), dz=-Math.cos(prev.heading)
    const forward=(player.x-prev.x)*dx+(player.z-prev.z)*dz
    const across=(player.z-prev.z)*dx-(player.x-prev.x)*dz
    const alignment=dx*Math.sin(player.heading)-dz*Math.cos(player.heading)
    if (alignment>0.8 && forward>0 && Math.abs(across)<1.9) {
      // Reserve a standing gap and slow earlier if closing on a moving lead vehicle.
      const space=Math.max(0,forward-4.4-1.6)
      desired=Math.min(desired,Math.sqrt(Math.max(0,player.speed)**2+2*braking*space),space*HZ)
    }
    const sameJunction=lane.to.id===approach.to.id && junction>0 && playerGap>=-6
    const oncoming=lane.dx*approach.dx+lane.dz*approach.dz < -0.9
    forced=prev.forced && sameJunction && playerGap<7.2
    const owesPriority=sameJunction && (givesWay(lane,approach,signed) || turningLeft && oncoming)
    if (owesPriority && player.speed>0.4) {
      const enter=(playerGap-7.2)/player.speed, clear=(playerGap+7.2)/player.speed
      if (enter<(junction+7.2)/Math.max(prev.speed,2)+0.8 && clear>(junction-7.2)/cruise-0.8) {
        desired=Math.min(desired,Math.sqrt(2*braking*spaceToHalt),spaceToHalt*HZ)
      }
    }
    // Even a car with priority tries to avoid a driver occupying its path.
    const reactionTime=prev.speed/braking+0.5
    for (let t=0.15;t<=reactionTime;t+=0.15) {
      const ahead=routeAt(prev.distance+Math.max(prev.speed,1)*t)
      const other={x:player.x+Math.sin(player.heading)*player.speed*t,z:player.z-Math.cos(player.heading)*player.speed*t,heading:player.heading}
      if (!roadUserContact(other,ahead.x,ahead.z,'car',1,ahead.heading)) continue
      desired=0
      forced ||= sameJunction && playerGap<7.2 && givesWay(approach,lane,signed)
      break
    }
  }
  const speed=Math.max(prev.speed-braking/HZ,Math.min(desired,prev.speed+2/HZ))
  if (stop && speed===0 && junction>=stop.setback+2.2 && spaceToHalt<=1.75) stopTicks=Math.min(HZ/2,stopTicks+1)
  const distance=(prev.distance+speed/HZ)%circuitLength
  const {x,z,heading,signalling}=routeAt(distance)
  return {distance,x,z,heading,signalling,speed,braking:desired<cruise-0.05,forced,...(stop && {stopTicks,brakingForStop:stopSpeed<cruise-0.05 && desired===stopSpeed})}
}
