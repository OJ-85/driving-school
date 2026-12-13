import { stationFork, stationLane, stationLights, stationPoint } from '../src/content/kamppi-station'
import { stickSteer } from '../src/controls/steering'
import { startKamppi, stationFront, stationPhase, stepKamppi } from '../src/sim/kamppi'
import { neutral, type Input } from '../src/sim/vehicle'

export function stationDrive(options:{ignoreLights?:boolean,leftLane?:boolean,signal?:boolean,speed?:number}={}) {
  let state=startKamppi()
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
    const stop=!options.ignoreLights && light && stationPhase(state.nextLight,state.tick)!=='green' &&
      !state.committed && remaining<state.speed**2/10+2
    if (stop && state.speed===0) waits.add(light.id)
    const gas=!stop && state.speed<(options.speed ?? 5.3)
    const signal=!signalled && options.signal!==false && state.along>stationFork-16
    if (signal) signalled=true
    const input:Input={...neutral,gas,brake:!!stop,steer,analog:true,...(signal && {signal:'right'})}
    frames.push(input)
    for (let i=0;i<6 && state.outcome==='driving';i++) {
      const applied={...input,steer:stickSteer(steer,state.speed)}
      inputs.push(applied)
      state=stepKamppi(state,applied)
    }
  }
  return {state,frames,inputs,waits}
}
