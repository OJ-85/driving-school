import { plannedRoute, routePoint, type KallioEndpoints } from '../src/content/kallio-route-drive'
import { prepareCollisions } from '../src/sim/collisions'
import { stickSteer } from '../src/controls/steering'
import { startKallio, stepKallio } from '../src/sim/kallio'
import { neutral, type Input } from '../src/sim/vehicle'

// Drive through the normal steering, pedal and indicator inputs.
export async function controllerDrive(ends:KallioEndpoints,options:{ignoreCrossings?:number[];releaseCyclistAt?:number;seed?:number;version?:45|46|47|48|49|50|51|52|53|54|55|56;speed?:number;laneOffsetAt?:(along:number)=>number;
  gamepad?:boolean;steerAt?:(along:number,heading:number)=>number;signalAt?:(tick:number)=>Input['signal'];observeAt?:(tick:number)=>Pick<Input,'check'|'head'>}={}) {
  await prepareCollisions()
  const route=plannedRoute(ends,false,(options.version ?? 56)>=51),frames=[]
  const sharpTurns=route.steps.filter(s=>s.maneuver==='left' || s.maneuver==='right').filter(s=>
    Math.cos(routePoint(route,s.at+0.01).heading-routePoint(route,s.at-0.01).heading)<-0.5)
  let state=startKallio(ends,options.seed ?? 85,options.version)
  let yieldTick=0,lastSignal=-1,lastMirror=-1,lastShoulder=-1
  while (state.outcome==='driving' && state.tick<9000) {
    const sharp=sharpTurns.find(s=>s.at>=state.along && s.at-state.along<=18)
    // Start the tight right turn early, then aim closer to straighten up in the exit lane.
    const exitingRight=sharpTurns.some(s=>s.maneuver==='right' && state.along>s.at && state.along-s.at<=14)
    const lookAhead=sharp ? (sharp.maneuver==='left' ? 16 : 15.5) : exitingRight ? 4 : 7
    const target=routePoint(route,Math.min(route.length,state.along+lookAhead),options.laneOffsetAt?.(state.along) ?? 1.75)
    const dx=target.x-state.x,dz=target.z-state.z,turn=Math.atan2(dx,-dz)-state.heading
    const steer=options.steerAt?.(state.along,state.heading) ?? Math.max(-1,Math.min(1,Math.atan2(5.3*Math.sin(turn),Math.hypot(dx,dz))/0.52))
    // At a bend the back of the car can approach the walking line after its nose clears it.
    const clearAt=options.version===46 ? 0 : -1.5
    const walker=state.pedestrians?.find(p=>p.site.at>state.along && p.walker.x>clearAt && !options.ignoreCrossings?.includes(p.site.id))
    const waitForRider=state.cyclist && options.releaseCyclistAt!==undefined && state.cyclist.at<options.releaseCyclistAt
    const stopAt=Math.min(walker ? walker.site.at-9 : Infinity,waitForRider ? route.cyclingSite!.at-9 : Infinity,
      route.through ? Infinity : route.arrivalAt)
    const targetSpeed=options.speed ?? (sharp?.maneuver==='right' || exitingRight ? 2.5 : 4.2)
    const gas=state.speed<targetSpeed && state.along<stopAt-0.8,brake=state.along>=stopAt-state.speed**2/13-0.4
    const next=route.steps.find(s=>s.at>state.along)
    let signal:Input['signal']
    if (options.signalAt) signal=options.signalAt(state.tick)
    else if (state.turnSignals && next && (next.maneuver==='left' || next.maneuver==='right') && next.at-state.along<16 && next.at!==lastSignal) {
      signal=next.maneuver
      lastSignal=next.at
    }
    let observation:Pick<Input,'check'|'head'>={}
    if (options.observeAt) observation=options.observeAt(state.tick)
    else if (state.turnObservation && next && (next.maneuver==='left' || next.maneuver==='right')) {
      if (next.at-state.along<=25 && next.at!==lastMirror) {
        observation={check:next.maneuver==='right' ? 'mirror-right' : 'mirror-left'}
        lastMirror=next.at
      } else if (next.at-state.along<=18 && next.at!==lastShoulder) {
        observation={check:next.maneuver==='right' ? 'shoulder-right' : 'shoulder-left'}
        lastShoulder=next.at
      }
    }
    const input={...neutral,analog:true as const,steer,gas,brake,...(signal && {signal}),...observation}
    if (!yieldTick && walker?.walker.started && state.speed===0 && brake) yieldTick=state.tick
    frames.push(input)
    for (let i=0;i<6 && state.outcome==='driving';i++) {
      const applied=options.gamepad ? {...input,steer:stickSteer(input.steer,state.speed)} : input
      state=stepKallio(state,applied)
    }
  }
  return {state,frames,yieldTick}
}
