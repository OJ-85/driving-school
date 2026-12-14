import {freeCrossing,freeCycleCrossing,freeLanes} from '../content/free-driving'
import type {FreeDriveState} from '../sim/free-driving'
import type {FreeCarPass} from '../sim/free-car-pass'
import {priorityApproach} from '../sim/free-traffic'
import type {Session} from '../sim/replay'
import {sampleTrace,type Position} from './recorded-trace'

type Actor=FreeCarPass['actor']|'walker'|'bike'
type Track={first:number,xy:Float64Array}

export function priorityTraffic(frame:FreeDriveState) {
  if(!frame.neighbour) return
  const lane=freeLanes[frame.lane],signed=!!frame.stop
  let closest=priorityApproach(frame,lane,frame.neighbour,signed)
  for(const car of frame.districtTraffic?.cars??[]) {
    if(closest?.car.forced) break
    const next=priorityApproach(frame,lane,car,signed)
    if(next && (car.forced || !closest || next.distance<closest.distance)) closest=next
  }
  return closest
}

// The cyclist can set off while the car is still on the pedestrian crossing.
// Follow the moving road user even if someone on the pavement is closer.
export function activeCrossing(frame:FreeDriveState) {
  const {walker,cyclist,x,z}=frame
  if(Math.abs(x)>freeCrossing.halfWidth) return
  const walk=Math.abs(z-freeCrossing.z),ride=Math.abs(z-freeCycleCrossing.z)
  const walking=walker?.started && !walker.yielded && walker.x>freeCrossing.endX && walk<=30
  const riding=cyclist?.started && !cyclist.yielded && cyclist.x<freeCycleCrossing.endX && ride<=22
  if(walking && (!riding || walk<ride)) return 'walker'
  if(riding) return 'bike'
}

// Cars enter the busy district at different times. Keep separate coordinates
// for each actor so a change of nearest neighbour never joins two paths.
export function freeTrafficTraces(frames:readonly Session[]) {
  const end=frames.at(-1)
  if(end?.world!=='free-drive') throw Error('Expected a free drive recording')
  const last=end.tick,tracks=new Map<Actor,Track>(),events=new Map<number,Actor>()
  function add(id:Actor,tick:number,p:Position) {
    let track=tracks.get(id)
    if(!track) {
      track={first:tick,xy:new Float64Array(2*(last-tick+1))}
      tracks.set(id,track)
    }
    const offset=2*(tick-track.first)
    track.xy[offset]=p.x
    track.xy[offset+1]=p.z
  }
  for(const frame of frames) {
    if(frame.world!=='free-drive') continue
    const {tick,neighbour,districtTraffic,walker,cyclist}=frame
    if(neighbour) add('torikatu',tick,neighbour)
    if(neighbour?.forced) events.set(tick,'torikatu')
    for(const car of districtTraffic?.cars??[]) {
      if(!car.district) continue
      add(car.district,tick,car)
      if(car.forced) events.set(tick,car.district)
    }
    if(walker) add('walker',tick,{x:walker.x,z:freeCrossing.z})
    if(cyclist) add('bike',tick,{x:cyclist.x,z:freeCycleCrossing.z})
  }
  for(const event of end.events) {
    if(event.rule==='carNearMiss') events.set(event.tick,event.actor)
    if(event.rule.startsWith('walker')) events.set(event.tick,'walker')
    if(event.rule.startsWith('cycle')) events.set(event.tick,'bike')
  }
  return (frame:FreeDriveState,focus?:Actor)=>{
    let actor=events.get(frame.tick) ?? focus ?? activeCrossing(frame)
    if(!actor) {
      const priority=priorityTraffic(frame)
      if(priority) actor=priority.car.district ?? 'torikatu'
    }
    if(!actor) {
      let nearest=30
      for(const [id,{first,xy}] of tracks) {
        if(first>frame.tick || (id==='walker' && !frame.walker?.started) || (id==='bike' && !frame.cyclist?.started)) continue
        const k=2*(frame.tick-first)
        const distance=Math.hypot(xy[k]-frame.x,xy[k+1]-frame.z)
        if(distance<nearest) {nearest=distance;actor=id}
      }
    }
    const track=actor && tracks.get(actor)
    if(!track) return {past:[],future:[]}
    const {first,xy}=track
    const clearance=actor==='walker' ? .55 : actor==='bike' ? 1.1 : 2.7
    return sampleTrace(i=>({x:xy[2*i],z:xy[2*i+1]}),frame.tick-first,last-first,clearance)
  }
}
