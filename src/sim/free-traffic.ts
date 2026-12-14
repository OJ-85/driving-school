import { freeRoad, freeStops } from '../content/free-driving'
import { yieldsTo, type Lane } from '../content/road-network'
import { HZ, type Pose, type Vehicle } from './vehicle'
import { roadUserContact } from './collisions'

const radius = 7
const cruise = 7.5
const braking = 5.5

function buildCircuit(nodes:string[]) {
  const lanes=nodes.map((node,i)=>freeRoad.outgoing.get(node)!.get(nodes[(i+1)%nodes.length])!)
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
  // Cars join the last east-west street before returning to Torikatu.
  return {routeAt,length:circuitLength,entry:sections[4].at}
}

const marketCircuit=buildCircuit(['east','square','west','southwest','south','market'])
const libraryCircuit=buildCircuit(['west','square','east','park','north','library'])
type District = 'market' | 'library'
function circuitFor(car:{district?:District}) {
  return car.district==='library' ? libraryCircuit : marketCircuit
}

export interface NeighbourCar extends Pose {
  district?:District
  distance:number
  speed:number
  signalling:boolean
  braking:boolean
  forced:boolean
  stopTicks?:number
  brakingForTraffic?:boolean
  brakingForStop?:boolean
}

export function neighbourPoseAhead(car: NeighbourCar, seconds: number): Pose {
  return circuitFor(car).routeAt(car.distance + seconds * car.speed)
}

export function startNeighbourCar(seed:number):NeighbourCar {
  const distance=18+(seed>>>0)%17
  const {x,z,heading,signalling}=marketCircuit.routeAt(distance)
  return {x,z,heading,signalling,distance,speed:cruise,braking:false,forced:false}
}

function remaining(at:Pose,lane:Lane) {
  return (lane.to.x-at.x)*lane.dx+(lane.to.z-at.z)*lane.dz
}

function givesWay(lane:Lane,other:Lane,signed:boolean) {
  if (signed && freeStops.has(other)) return false
  return yieldsTo(lane,other,signed && freeStops.has(lane) ? 'B6' : 'equal')
}

// Read the recorded car's actual circuit segment, including the approach to a
// bend. The replay uses the same priority decision as the traffic simulation.
export function priorityApproach(player:Pose,approach:Lane,other:NeighbourCar,signed:boolean) {
  const gap=remaining(player,approach)
  if(gap<0 || gap>30) return
  const {section:{lane}}=circuitFor(other).routeAt(other.distance)
  if(!givesWay(approach,lane,signed)) return
  const distance=remaining(other,lane)
  if(distance<=0 || distance>30) return
  const side=approach.dx*lane.dz-approach.dz*lane.dx<0 ? 'fromRight' : 'fromLeft'
  return {car:other,side,street:lane.street.name,distance} as const
}

export function advanceNeighbourCar(prev:NeighbourCar,player:Vehicle,approach:Lane,signed=false,traffic:readonly NeighbourCar[]=[]):NeighbourCar {
  const circuit=circuitFor(prev), {routeAt}=circuit
  const {section:{lane,turningLeft}}=routeAt(prev.distance)
  const junction=remaining(prev,lane)
  let forced=false
  const stop=signed ? freeStops.get(lane) : undefined
  let stopTicks=stop ? prev.stopTicks ?? 0 : 0
  // Aim the front bumper slightly short of the painted line.
  const haltDistance=stop ? stop.setback+2.2+0.25 : 7.4
  const spaceToHalt=Math.max(0,junction-haltDistance)
  const stopSpeed=stop && stopTicks<HZ/2 ? Math.min(cruise,Math.sqrt(2*braking*spaceToHalt),spaceToHalt*HZ) : cruise
  let desired=stopSpeed
  function avoid(other:Pose & {speed:number}, otherLane:Lane, peer?:NeighbourCar) {
    if (Math.hypot(prev.x-other.x,prev.z-other.z)>=45) return
    const otherGap=remaining(other,otherLane)
    const dx=Math.sin(prev.heading), dz=-Math.cos(prev.heading)
    const forward=(other.x-prev.x)*dx+(other.z-prev.z)*dz
    const across=(other.z-prev.z)*dx-(other.x-prev.x)*dz
    const alignment=dx*Math.sin(other.heading)-dz*Math.cos(other.heading)
    if (alignment>0.8 && forward>0 && Math.abs(across)<1.9) {
      // Reserve a standing gap and slow earlier if closing on a moving lead vehicle.
      const space=Math.max(0,forward-4.4-1.6)
      desired=Math.min(desired,Math.sqrt(Math.max(0,other.speed)**2+2*braking*space),space*HZ)
    }
    const sameJunction=lane.to.id===otherLane.to.id && junction>0 && otherGap>=-6
    const oncoming=lane.dx*otherLane.dx+lane.dz*otherLane.dz < -0.9
    if (!peer) forced=prev.forced && sameJunction && otherGap<7.2
    const owesPriority=sameJunction && (givesWay(lane,otherLane,signed) || turningLeft && oncoming)
    if (owesPriority && other.speed>0.4) {
      const enter=(otherGap-7.2)/other.speed, clear=(otherGap+7.2)/other.speed
      if (enter<(junction+7.2)/Math.max(prev.speed,2)+0.8 && clear>(junction-7.2)/cruise-0.8) {
        desired=Math.min(desired,Math.sqrt(2*braking*spaceToHalt),spaceToHalt*HZ)
      }
    }
    // Even a car with priority tries to avoid a driver occupying its path.
    const reactionTime=prev.speed/braking+0.5
    for (let t=0.15;t<=reactionTime;t+=0.15) {
      const ahead=routeAt(prev.distance+Math.max(prev.speed,1)*t)
      const predicted=peer ? neighbourPoseAhead(peer,t) : {x:other.x+Math.sin(other.heading)*other.speed*t,z:other.z-Math.cos(other.heading)*other.speed*t,heading:other.heading}
      if (!roadUserContact(predicted,ahead.x,ahead.z,'car',1,ahead.heading)) continue
      desired=0
      if (!peer) forced ||= sameJunction && otherGap<7.2 && givesWay(otherLane,lane,signed)
      break
    }
  }
  avoid(player,approach)
  const speedBeforeTraffic=desired
  for (const peer of traffic) {
    if (peer===prev) continue
    const otherCircuit=circuitFor(peer)
    if (circuit===otherCircuit) {
      const gap=(peer.distance-prev.distance+circuit.length)%circuit.length
      const space=Math.max(0,gap-6)
      desired=Math.min(desired,Math.sqrt(peer.speed**2+2*braking*space),space*HZ)
    } else {
      avoid(peer,otherCircuit.routeAt(peer.distance).section.lane,peer)
    }
  }
  const speed=Math.max(prev.speed-braking/HZ,Math.min(desired,prev.speed+2/HZ))
  if (stop && speed===0 && junction>=stop.setback+2.2 && spaceToHalt<=1.75) stopTicks=Math.min(HZ/2,stopTicks+1)
  const distance=(prev.distance+speed/HZ)%circuit.length
  const {x,z,heading,signalling}=routeAt(distance)
  return {...(prev.district && {district:prev.district}),distance,x,z,heading,signalling,speed,braking:desired<cruise-0.05,forced,...(desired<speedBeforeTraffic && {brakingForTraffic:true}),...(stop && {stopTicks,brakingForStop:stopSpeed<cruise-0.05 && desired===stopSpeed})}
}

export interface DistrictTraffic {
  seed:number
  cars:NeighbourCar[]
}

export function nearbyTraffic(state:DistrictTraffic,player:Pose,primary:NeighbourCar) {
  const cars=[primary,...state.cars]
  for (const district of ['market','library'] as const) {
    if (cars.some(car=>car.district===district)) continue
    const circuit=circuitFor({district})
    const distance=circuit.entry+35+((state.seed>>>0)%21)
    const {x,z,heading,signalling}=circuit.routeAt(distance)
    const range=Math.hypot(player.x-x,player.z-z)
    if (range<35 || range>95 || cars.some(car=>Math.hypot(car.x-x,car.z-z)<25)) continue
    cars.push({district,distance,x,z,heading,signalling,speed:cruise,braking:false,forced:false})
  }
  return cars
}
