import {beforeJunction, passedPlayerLane, type State} from '../sim/intersection'
import type {Session} from '../sim/replay'

export type JunctionMoment='left'|'right'|'entry'|'braking'|'collision'|'nearMiss'|'passed'
export type JunctionMoments=Partial<Record<JunctionMoment,number>>

/** Only the two straight, equal-priority lessons use this diagram. Other junctions have different rules. */
export function junctionReplay(frames:readonly Session[]) {
  const end=frames.at(-1)
  if (end?.world!=='street' || (end.junction!=='right' && end.junction!=='empty')) return
  const moments:JunctionMoments={}
  const withTraffic=end.junction==='right'
  for (const frame of frames) {
    if (frame.world!=='street') continue
    // Use the simulator's accepted checks. A late look, mirror or shoulder check is different.
    if (frame.sawLeft) moments.left ??= frame.tick
    if (frame.sawRight) moments.right ??= frame.tick
    if (!beforeJunction(frame.z)) moments.entry ??= frame.tick
    if (withTraffic && frame.traffic.some(car=>car.direction===-1 && passedPlayerLane(car,frame.x))) {
      moments.passed ??= frame.tick
    }
  }
  for(const event of end.events) {
    if(event.rule==='yield') moments.braking ??= event.tick
    if(event.rule==='collision' || event.rule==='nearMiss') moments[event.rule] ??= event.tick
  }
  return {moments,withTraffic,endTick:end.tick,finished:end.outcome==='finished'}
}
export type JunctionReplay=NonNullable<ReturnType<typeof junctionReplay>>

export function junctionPhase(guide:JunctionReplay, tick:number) {
  const {moments,finished,endTick}=guide
  if (moments.collision!==undefined && tick>=moments.collision) return 'collision'
  if (moments.nearMiss!==undefined && tick>=moments.nearMiss) return 'nearMiss'
  if (moments.braking!==undefined && tick>=moments.braking) return 'braking'
  if (tick===endTick && finished) return guide.withTraffic ? 'clear' : 'empty'
  if (moments.entry!==undefined && tick>=moments.entry) return 'entry'
  if (moments.passed!==undefined && tick>=moments.passed) return 'passed'
  return 'approach'
}

/** Follow the next vehicle from the right, including a second car in a busy stream. */
export function approachingCar(state:State) {
  return state.traffic.filter(car=>car.direction===-1 && !passedPlayerLane(car,state.x))
    .sort((a,b)=>a.x-b.x)[0]
}
