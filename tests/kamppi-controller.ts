import { stationChangeId, stationFork, stationLane, stationLights, stationPoint, stationQueueId, stationWalkId } from '../src/content/kamppi-station'
import { walkingOnRoad } from '../src/sim/kamppi-crossings'
import { stickSteer } from '../src/controls/steering'
import { prepareCollisions } from '../src/sim/collisions'
import { startKamppi, stationFront, stationPhase, stepKamppi } from '../src/sim/kamppi'
import { neutral, type Input } from '../src/sim/vehicle'

export async function crossingDrive(ignoreWalk:boolean) {
  await prepareCollisions()
  return stationDrive({walk:true,ignoreWalk})
}

export async function laneChangeDrive() {
  await prepareCollisions()
  return stationDrive({change:true})
}

// Pass alongside the queue, then leave the road to end the recording after separation.
export async function clearanceDrive(offset=-0.4,change=false) {
  await prepareCollisions()
  return stationDrive({queue:!change,change,ignoreLights:true,ignoreQueue:true,passOffset:offset,speed:5.4})
}

export function stationDrive(options:{
  ignoreLights?:boolean,skipLight?:number,departAt?:number,leftLane?:boolean,signal?:boolean,speed?:number,
  queue?:boolean,ignoreQueue?:boolean,walk?:boolean,ignoreWalk?:boolean,change?:boolean,passOffset?:number
}={}) {
  let state=startKamppi(options.change ? stationChangeId : options.walk ? stationWalkId : options.queue ? stationQueueId : undefined)
  const frames:Input[]=[],inputs:Input[]=[],waits=new Set<number>()
  let signalled=false
  while (state.outcome==='driving' && state.tick<7200) {
    const at=state.along+5
    const right=options.passOffset!==undefined ? (at<67 ? options.passOffset : -4) :
      options.change && at<99 ? -1.75+3.5*Math.max(0,(at-78)/21) :
      options.leftLane && at>60 ? -1.75 : stationLane(at)
    const target=stationPoint(at,right)
    const dx=target.x-state.x,dz=target.z-state.z,turn=Math.atan2(dx,-dz)-state.heading
    const steer=Math.max(-1,Math.min(1,Math.atan2(5.3*Math.sin(turn),Math.hypot(dx,dz))/0.52))
    const light=stationLights[state.nextLight]
    const remaining=light && light.at-stationFront(state)
    const crossing=!options.ignoreWalk && state.pedestrians?.some(p=>p.site.light===state.nextLight && walkingOnRoad(p))
    const stop=!options.ignoreLights && state.nextLight!==options.skipLight && light && (crossing || stationPhase(state.nextLight,state.tick,state.pedestrians)!=='green') &&
      !state.committed && remaining<state.speed**2/10+2
    if (stop && state.speed===0) waits.add(light.id)
    const tail=state.traffic?.at(-1)
    const follow=!options.change || state.along>=58
    const targetSpeed=tail && follow && !options.ignoreQueue ? Math.max(0,(tail.at-state.along-7)/2.5) : Infinity
    const brake=state.tick<(options.departAt ?? 0) || !!stop || state.speed>targetSpeed+0.25 || targetSpeed<0.85
    const gas=!brake && state.speed<Math.min(options.speed ?? 5.3,targetSpeed)
    const signal=!signalled && options.signal!==false && state.along>stationFork-16
    if (signal) signalled=true
    const input:Input={...neutral,gas,brake,steer,analog:true,...(signal && {signal:'right'})}
    if (options.change) {
      if (state.tick<30 || (state.along>=62 && state.along<64)) input.check='mirror-right'
      if ((state.tick>=96 && state.tick<126) || (state.along>=69 && state.along<71)) input.check='shoulder-right'
      if (state.along>=65 && state.along<68 && state.signal==='off') input.signal='right'
    }
    frames.push(input)
    for (let i=0;i<6 && state.outcome==='driving';i++) {
      const applied={...input,steer:stickSteer(steer,state.speed)}
      inputs.push(applied)
      state=stepKamppi(state,applied)
    }
  }
  return {state,frames,inputs,waits}
}
