import {junctionWinter, leftViewBlocked} from '../content/winter-junction'
import {fenceSightLine} from '../content/junction-sight'
import {beforeJunction, junctions, passedPlayerLane, type State} from '../sim/intersection'
import type {Session} from '../sim/replay'

type Side='left'|'right'
type Incident={key:'braking'|'collision'|'nearMiss',tick:number,side?:Side,number?:number}
type Milestone='entry'|'passed'|'blocked'|'visible'|'stopped'|'missedStop'
export type JunctionMoment=Side|Milestone|Incident['key']
type JunctionMoments=Partial<Record<Side|Milestone,number>>

function isConflict(rule:State['events'][number]['rule']) {
  return rule==='yield' || rule==='collision' || rule==='nearMiss'
}

// Missing a side check is recorded at entry, before the other driver reacts.
// Show the first actual conflict without changing the grade or the event log.
export function junctionMistakeTick(state:State,after=0) {
  const first=state.events.find(e=>e.tick>after && e.rule!=='speed')?.tick ??
    state.events.find(e=>e.tick>after)?.tick ?? null
  if(state.tram || state.junction==='emergency') {
    return state.events.find(e=>e.tick>after && (e.rule==='tramYield' || e.rule==='tramContact' ||
      e.rule==='emergencyYield' || e.rule==='emergencyContact' || e.rule==='nearMiss'))?.tick ?? first
  }
  if(state.junction==='right' || junctions[state.junction].control==='B5') {
    return state.events.find(event=>event.tick>after && isConflict(event.rule))?.tick ?? first
  }
  return first
}

/** Only straight crossings with a single conflict area use this diagram. */
export function junctionReplay(frames:readonly Session[]) {
  const end=frames.at(-1)
  if (end?.world!=='street') return
  const control=junctions[end.junction].control
  const signed=control==='B5' || control==='B6'
  if (!signed && end.junction!=='right' && end.junction!=='empty') return
  const winter=junctionWinter(end.junction)
  const moments:JunctionMoments={}
  const passes:{key:'passed',tick:number,number:number}[]=[]
  const cleared=new Set<number>()
  for (const frame of frames) {
    if (frame.world!=='street') continue
    // Use the simulator's accepted checks. A late look, mirror or shoulder check is different.
    if (frame.sawLeft) moments.left ??= frame.tick
    if (frame.sawRight) moments.right ??= frame.tick
    if (frame.stoppedAtLine) moments.stopped ??= frame.tick
    if (!beforeJunction(frame.z)) moments.entry ??= frame.tick
    else if (winter || frame.fenceScan) {
      const blocked=winter ? leftViewBlocked(frame.x,frame.z,winter) : fenceSightLine(frame.x,frame.z).blocked
      if (!blocked) moments.visible ??= frame.tick
      else if (frame.gaze==='left') moments.blocked ??= frame.tick
    }
    if (end.junction==='right' && (!frame.flow || moments.entry===undefined)) {
      for (const car of frame.traffic) {
        if (car.direction!==-1 || !passedPlayerLane(car,frame.x)) continue
        moments.passed ??= frame.tick
        // A slot can be reused many times during a long wait. Only the flow ID is stable.
        if (car.id===undefined || cleared.has(car.id)) continue
        cleared.add(car.id)
        passes.push({key:'passed',tick:frame.tick,number:car.id+1})
      }
    }
  }
  // Keep the side for each incident. A later car can approach from the opposite direction.
  const incidents:Incident[]=[]
  for(const {rule,tick,side,actor} of end.events) {
    if(rule==='stop') moments.missedStop=tick
    if(isConflict(rule)) {
      const number=end.flow && actor!==undefined ? actor+1 : undefined
      incidents.push({key:rule==='yield' ? 'braking' : rule,tick,side,number})
    }
  }
  const milestones=(Object.keys(moments) as (keyof JunctionMoments)[])
    .filter((key):key is Milestone=>key!=='left' && key!=='right' && !(key==='passed' && passes.length))
    .map(key=>({key,tick:moments[key]!}))
  const timeline=[...milestones,...passes,...incidents].sort((a,b)=>a.tick-b.tick)
  const stream=end.junction==='right' && !!end.flow
  return {moments,timeline,incidents,passes,stream,signed,fence:end.fenceScan,junction:end.junction,endTick:end.tick,finished:end.outcome==='finished'}
}
export type JunctionReplay=NonNullable<ReturnType<typeof junctionReplay>>

export function latestAt<T extends {tick:number}>(events:readonly T[],tick:number) {
  for(let i=events.length-1;i>=0;i--) if(events[i].tick<=tick) return events[i]
}

export function junctionPhase(guide:JunctionReplay, tick:number) {
  const {moments,finished,endTick,junction,signed}=guide
  const incident=latestAt(guide.incidents,tick)
  if (incident) {
    // Both lanes can react on the final tick. A second driver braking
    // does not cancel the impact with the first car.
    if (signed && tick===endTick && guide.incidents.some(e=>e.tick===tick && e.key==='collision')) return 'signedCollision'
    if (signed && incident.key==='braking' && incident.side) return incident.side==='left' ? 'leftBraking' : 'rightBraking'
    if (signed && incident.key==='collision') return 'signedCollision'
    return incident.key
  }
  if (tick===endTick && finished) {
    if (moments.missedStop!==undefined) return 'missedStop'
    if ((junction==='winterYield' || guide.fence) && moments.left===undefined) return 'missedView'
    if (signed) return 'signedClear'
    return junction==='right' ? 'clear' : 'empty'
  }
  // Once the player has entered, a car clearing the lane is no longer an approach cue.
  if(moments.entry!==undefined && tick>=moments.entry) return 'entry'
  const latest=latestAt(guide.timeline,tick)
  if (latest) return latest.key
  if (junction==='empty') return 'emptyApproach'
  if (junction==='stop') return 'stopApproach'
  if (junction==='winterYield') return 'winterApproach'
  return signed ? 'yieldApproach' : 'approach'
}

/** Follow the next vehicle in the requested lane, including a second car in a busy stream. */
export function approachingCar(state:Pick<State,'traffic'|'x'>,side:Side='right') {
  const direction=side==='right' ? -1 : 1
  return state.traffic.filter(car=>car.direction===direction && !passedPlayerLane(car,state.x))
    .sort((a,b)=>direction*(b.x-a.x))[0]
}
