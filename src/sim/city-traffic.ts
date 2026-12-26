import type { CityRoute } from '../content/city-route'
import { carLength, pathLength, pathPoint, tramSection, vehicleLength, vehiclePoses, type CityTraffic, type TrafficActor, type TrafficZone } from '../content/city-traffic'
import type { PassSample } from './close-pass'
import { committedOnAmber, speedAtSignal, type Light } from './traffic-lights'
import { HZ, type Pose, type Vehicle } from './vehicle'

// Moves the cars and trams of a city drive along their own paths. They keep their distance, obey the lights and
// give way where they must. They always try to stop for the learner, and report when that broke their right of way.

export interface MovingActor {
  /** `ready` ones stand in view and set off with the learner. */
  phase:'waiting'|'ready'|'moving'|'gone'
  at:number
  speed:number
  braking:boolean
  /** Decided at amber to drive on. */
  committed:boolean
  /** Ticks spent standing. */
  waited:number
  /** Ticks spent at the tram stop. */
  served:number
  pass?:PassSample
}

const comfortable=2.8,hardest=6
const standstillGap=2,lookAhead=6
/** From here on a vehicle with priority drives at its own speed, metres before the conflict. */
const paceUntil=16
/** A vehicle this far away has left the drive. */
const outOfSight=170

export const inView=(actor:MovingActor)=>actor.phase==='ready' || actor.phase==='moving'
export const startTraffic=(route:CityRoute,traffic:CityTraffic):MovingActor[]=>
  traffic.actors.map(a=>({phase:a.when<=route.start ? 'ready' : 'waiting',at:a.at,speed:0,braking:false,committed:false,waited:0,served:0}))

/** Cross traffic moves while the learner's light is red, with a pause on both sides. `plan` gives seconds into the cycle. */
export function crossPhase(second:number):Light {
  return second>=22 && second<23 ? 'red-amber' : second>=23 && second<29 ? 'green' : second>=29 && second<32 ? 'amber' : 'red'
}

interface Circle {x:number,z:number,r:number}
function circles(poses:readonly Pose[],kind:'car'|'tram'):Circle[] {
  const r=kind==='car' ? 0.95 : 1.2,places=kind==='car' ? [-1.4,0,1.4] : [-3.4,-1.7,0,1.7,3.4]
  return poses.flatMap(({x,z,heading})=>places.map(d=>({x:x+d*Math.sin(heading),z:z-d*Math.cos(heading),r})))
}

/** Free metres ahead of the front before it would touch one of the circles. */
function roomAhead(actor:TrafficActor,at:number,reach:number,bodies:readonly Circle[]) {
  const half=(actor.kind==='car' ? carLength/2-1.3 : tramSection.half.x)+0.15,front=pathPoint(actor,at)
  const near=bodies.filter(b=>Math.hypot(b.x-front.x,b.z-front.z)<reach+3)
  if (!near.length) return Infinity
  for (let d=0;d<=reach;d+=1) {
    const p=d ? pathPoint(actor,at+d) : front
    if (near.some(b=>(b.x-p.x)**2+(b.z-p.z)**2<(half+b.r)**2)) return d
  }
  return Infinity
}

interface Around {
  route:CityRoute
  traffic:CityTraffic
  tick:number
  phase:(light:number,tick:number)=>Light
  second:(light:number,tick:number)=>number
  player:Vehicle & {along:number}
  /** Crossings where a pedestrian is on the street, or waits for the learner to come. */
  walkers:readonly {crossing:number,at:number,started:boolean,done:boolean}[]
}

/** The learner can no longer stop before the conflict, or is in it. */
function learnerIn(zone:TrafficZone,{player}:Around) {
  const front=player.along+2.2,rear=player.along-2.2
  return rear<zone.end && front+player.speed**2/(2*5)>zone.start
}
function learnerNear(zone:TrafficZone,{player}:Around) {
  return player.along-2.2<zone.end && player.along+2.2>zone.start-Math.max(18,player.speed*4.5)
}

export interface Forced {actor:number,reason:NonNullable<TrafficZone['reason']>}

export function advanceTraffic(prev:readonly MovingActor[],around:Around) {
  const {route,traffic,tick,player}=around,forced:Forced[]=[]
  const poses=prev.map((a,i)=>inView(a) ? vehiclePoses(traffic.actors[i],a.at) : [])
  const bodies=poses.map((p,i)=>circles(p,traffic.actors[i].kind))
  const own=circles([player],'car')
  const actors=prev.map((actor,i):MovingActor=>{
    const spec=traffic.actors[i],length=vehicleLength(spec.kind)
    if (actor.phase==='gone') return actor
    if (actor.phase==='waiting') {
      return player.along<spec.when ? actor : {...actor,phase:'moving',speed:pathPoint(spec,actor.at).v}
    }
    if (actor.phase==='ready') return player.speed>0.3 ? {...actor,phase:'moving'} : actor
    const {at,speed}=actor,reach=lookAhead+speed**2/(2*2)
    const cruising=pathPoint(spec,at+2).v
    let target=cruising
    const holdAt=(metres:number)=>{ target=Math.min(target,metres<0.05 ? 0 : speedAtSignal(20,Math.max(0,metres),comfortable)) }

    const light=spec.lights.find(l=>l.at>=at-0.01)
    let committed=false
    if (light) {
      const phase=(t:number)=>light.cross ? crossPhase(around.second(light.light,t)) : around.phase(light.light,t)
      committed=committedOnAmber(phase(tick),phase(tick-1),actor.committed,light.at-at,speed)
      if (phase(tick)!=='green' && !committed) holdAt(light.at-at-1)
    }

    let served=actor.served
    if (spec.stop && served<spec.stop.seconds*HZ && at<spec.stop.at+0.5) {
      holdAt(spec.stop.at-at)
      if (speed<0.1 && spec.stop.at-at<1) { served++; target=0 }
    }

    for (const c of spec.crossings) {
      const walker=around.walkers.find(w=>w.crossing===c.id)
      if (!walker || walker.done || at>c.at-2.5) continue
      if (walker.started || Math.abs(walker.at-player.along)<45) holdAt(c.at-3.5-at)
    }

    let mustStop=false
    for (const zone of spec.zones) {
      if (at>zone.from-0.3) continue
      const metres=zone.from-1.5-at
      if (zone.first==='light') {
        // The light has let this one go. The learner may still be clearing the junction.
        const line=route.lights.filter(l=>l.at<=zone.start+2).pop()
        if (player.along+2.2>(line?.at ?? zone.start) && player.along-2.2<zone.end && !(actor.waited>4*HZ && !player.speed)) holdAt(metres)
      } else if (zone.first==='learner') {
        if (learnerNear(zone,around) && !(actor.waited>4*HZ && player.speed<0.3)) holdAt(metres)
      } else if (metres>paceUntil && zone.start>player.along+2.2) {
        // Meet the learner at the junction whatever their speed, so that the right of way matters.
        const arrival=(zone.start-player.along-2.2)/Math.max(player.speed,3)
        target=Math.min(target,Math.max(cruising/2,metres/(arrival+1)))
      } else if (learnerIn(zone,around)) {
        const before=target
        holdAt(metres)
        if (target<before && target<speed-0.02 && player.speed>0.3) { mustStop=true; forced.push({actor:i,reason:zone.reason!}) }
      }
    }

    const follow=(metres:number,ahead:number)=>{
      const room=Math.max(0,metres-standstillGap)
      target=Math.min(target,room<0.1 ? 0 : Math.max(0,Math.min(Math.sqrt(ahead**2+2*comfortable*room),ahead+(room-0.9*ahead)/1.6)))
    }
    const facing=pathPoint(spec,at),along=poses[i][0].heading
    const ownRoom=roomAhead(spec,at,reach,own)
    if (ownRoom<Infinity) follow(ownRoom,Math.max(0,player.speed*Math.cos(player.heading-along)))
    prev.forEach((other,k)=>{
      if (k===i || !inView(other) || Math.hypot(poses[k][0].x-facing.x,poses[k][0].z-facing.z)>reach+30) return
      const metres=roomAhead(spec,at,reach,bodies[k])
      if (metres<Infinity) {
        // Of two vehicles in each other's way, the first in the list goes.
        const mutual=k>i && Math.cos(poses[k][0].heading-along)<0.5 && roomAhead(traffic.actors[k],other.at,lookAhead,bodies[i])<Infinity
        if (!mutual) follow(metres,Math.max(0,other.speed*Math.cos(poses[k][0].heading-along)))
      } else if (k<i && other.speed>1) for (const seconds of [1,2]) {
        const later=roomAhead(spec,at,reach,circles(vehiclePoses(traffic.actors[k],other.at+seconds*other.speed),traffic.actors[k].kind))
        if (later<Infinity && later>1) follow(later,0)
      }
    })

    const brake=mustStop || ownRoom<speed ? hardest : 4.5
    const next=Math.max(0,speed-brake/HZ,Math.min(speed+(spec.kind==='car' ? 1.8 : 1.1)/HZ,target))
    const moved=at+next/HZ,centre=pathPoint(spec,moved)
    const dx=centre.x-player.x,dz=centre.z-player.z
    const far=Math.hypot(dx,dz)>outOfSight && dx*Math.sin(along)-dz*Math.cos(along)>0
    return {phase:moved>=pathLength(spec)+length || far ? 'gone' : 'moving',at:moved,speed:next,braking:next<speed-0.005 || next===0,
      committed,waited:next<0.05 ? actor.waited+1 : 0,served,...(actor.pass && {pass:actor.pass})}
  })
  return {actors,forced}
}
