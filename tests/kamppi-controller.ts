import { stationFork, stationLane, stationLights, stationPoint, stationQueueId, stationWalkId } from '../src/content/kamppi-station'
import { walkingOnRoad } from '../src/sim/kamppi-crossings'
import { stickSteer } from '../src/controls/steering'
import { prepareCollisions } from '../src/sim/collisions'
import { startKamppi, stationFront, stationPhase, stepKamppi } from '../src/sim/kamppi'
import { neutral, type Input } from '../src/sim/vehicle'

export async function crossingDrive(ignoreWalk:boolean) {
  await prepareCollisions()
  return stationDrive({walk:true,ignoreWalk})
}

export function stationDrive(options:{ignoreLights?:boolean,leftLane?:boolean,signal?:boolean,speed?:number,queue?:boolean,ignoreQueue?:boolean,walk?:boolean,ignoreWalk?:boolean}={}) {
  let state=startKamppi(options.walk ? stationWalkId : options.queue ? stationQueueId : undefined)
  const frames:Input[]=[],inputs:Input[]=[],waits=new Set<number>()
  let signalled=false
  while (state.outcome==='driving' && state.tick<7200) {
    const at=state.along+5
    const right=options.leftLane && at>60 ? -1.75 : stationLane(at)
    const target=stationPoint(at,right)
    const dx=target.x-state.x,dz=target.z-state.z,turn=Math.atan2(dx,-dz)-state.heading
    const steer=Math.max(-1,Math.min(1,Math.atan2(5.3*Math.sin(turn),Math.hypot(dx,dz))/0.52))
    const light=stationLights[state.nextLight]
    const remaining=light && light.at-stationFront(state)
    const crossing=!options.ignoreWalk && state.pedestrians?.some(p=>p.site.light===state.nextLight && walkingOnRoad(p))
    const stop=!options.ignoreLights && light && (crossing || stationPhase(state.nextLight,state.tick,state.pedestrians)!=='green') &&
      !state.committed && remaining<state.speed**2/10+2
    if (stop && state.speed===0) waits.add(light.id)
    const tail=state.traffic?.at(-1)
    const targetSpeed=tail && !options.ignoreQueue ? Math.max(0,(tail.at-state.along-7)/2.5) : Infinity
    const brake=!!stop || state.speed>targetSpeed+0.25 || targetSpeed<0.85
    const gas=!brake && state.speed<Math.min(options.speed ?? 5.3,targetSpeed)
    const signal=!signalled && options.signal!==false && state.along>stationFork-16
    if (signal) signalled=true
    const input:Input={...neutral,gas,brake,steer,analog:true,...(signal && {signal:'right'})}
    frames.push(input)
    for (let i=0;i<6 && state.outcome==='driving';i++) {
      const applied={...input,steer:stickSteer(steer,state.speed)}
      inputs.push(applied)
      state=stepKamppi(state,applied)
    }
  }
  return {state,frames,inputs,waits}
}
