import type { CityRoute } from './city-route'

// Cars and trams that move along a city drive. scripts/build-city-traffic.ts writes one file per route to
// data/osm/drives/traffic. Distances are metres along the vehicle's own path, measured to its front bumper.

export type TrafficKind='car'|'tram'
export interface TrafficZone {
  from:number
  to:number
  /** The same stretch, measured along the learner's route. */
  start:number
  end:number
  /** Who goes first. At traffic lights the light decides. */
  first:'learner'|'other'|'light'
  /** Why the other one goes first. */
  reason?:'right'|'oncoming'|'sign'|'tram'
}
export interface TrafficActor {
  id:number
  kind:TrafficKind
  name:string
  sv:string
  /** The vehicle sets off once the learner has come this far along the route. */
  when:number
  /** Where its front is then. */
  at:number
  /** x, z and the speed to drive there, m/s. */
  path:[number,number,number][]
  /** Stop lines. `cross` ones show green while the learner's light is red. */
  lights:{at:number,light:number,cross:boolean}[]
  zones:TrafficZone[]
  crossings:{id:number,at:number}[]
  /** A tram stop in the learner's lane, with the time the tram waits there. */
  stop?:{at:number,seconds:number}
}
export interface CityTraffic {id:string,actors:TrafficActor[]}

export const carLength=4.4
export const tramSections=3
/** A tram bends between its sections. */
export const tramSection={half:{x:1.15,y:4.4},spacing:9}
export const vehicleLength=(kind:TrafficKind)=>kind==='car' ? carLength : tramSection.spacing*(tramSections-1)+2*tramSection.half.y

const measured=new WeakMap<TrafficActor,number[]>()
/** Distance along the path at each of its points. */
export function pathMarks(actor:TrafficActor) {
  let marks=measured.get(actor)
  if (!marks) {
    marks=[0]
    for (let i=1;i<actor.path.length;i++) {
      const [ax,az]=actor.path[i-1],[bx,bz]=actor.path[i]
      marks.push(marks[i-1]+Math.hypot(bx-ax,bz-az))
    }
    measured.set(actor,marks)
  }
  return marks
}
export const pathLength=(actor:TrafficActor)=>pathMarks(actor)[actor.path.length-1]

/** A point on the path. It continues straight past either end. */
export function pathPoint(actor:TrafficActor,at:number) {
  const marks=pathMarks(actor)
  let low=1,high=marks.length-1
  while (low<high) {
    const middle=(low+high)>>1
    if (marks[middle]<at) low=middle+1
    else high=middle
  }
  const [ax,az,av]=actor.path[low-1],[bx,bz,bv]=actor.path[low],u=(at-marks[low-1])/(marks[low]-marks[low-1])
  return {x:ax+u*(bx-ax),z:az+u*(bz-az),v:av+Math.max(0,Math.min(1,u))*(bv-av)}
}

function axlePose(actor:TrafficActor,centre:number,reach:number) {
  const a=pathPoint(actor,centre-reach),b=pathPoint(actor,centre+reach)
  return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,heading:Math.atan2(b.x-a.x,a.z-b.z)}
}
/** The rigid bodies of a vehicle whose front is at `at`: one for a car, one per section for a tram. */
export function vehiclePoses(actor:TrafficActor,at:number) {
  if (actor.kind==='car') return [axlePose(actor,at-carLength/2,1.4)]
  return Array.from({length:tramSections},(_,i)=>axlePose(actor,at-tramSection.half.y-i*tramSection.spacing,3))
}

/** The learner has to give way with a sign where a vehicle has priority for that reason. */
export function yieldSigns(route:CityRoute,traffic:CityTraffic) {
  const signs=traffic.actors.flatMap(a=>a.zones.filter(z=>z.reason==='sign').map(z=>route.turns.find(t=>t.end>z.start-4)?.start ?? z.start))
  return [...new Set(signs)]
}

/** The side a car signals to: it turns within the next 30 metres, or is in the turn. */
export function turnAhead(actor:TrafficActor,at:number):'left'|'right'|undefined {
  if (actor.kind==='tram' || at+8>pathLength(actor)) return
  const direction=(s:number)=>{ const a=pathPoint(actor,s),b=pathPoint(actor,s+2); return Math.atan2(b.x-a.x,a.z-b.z) }
  const now=direction(at-carLength)
  for (let d=2;d<=30 && at+d+2<pathLength(actor);d+=4) {
    const turn=direction(at+d)-now,angle=Math.atan2(Math.sin(turn),Math.cos(turn))
    if (Math.abs(angle)>0.7) return angle<0 ? 'left' : 'right'
  }
}
