import { plannedRoute, routePoint, type KallioEndpoints } from '../src/content/kallio-route-drive'
import { prepareCollisions } from '../src/sim/collisions'
import { startKallio, stepKallio } from '../src/sim/kallio'
import { neutral } from '../src/sim/vehicle'

// Use only steering and pedal inputs, held for six physics ticks per controller sample.
export async function controllerDrive(ends:KallioEndpoints,options:{ignoreCrossings?:number[];seed?:number;version?:45|46|47;speed?:number}={}) {
  await prepareCollisions()
  const route=plannedRoute(ends),frames=[]
  let state=startKallio(ends,false,options.version===45 ? null : options.seed ?? 85,options.version!==46)
  let yieldTick=0
  while (state.outcome==='driving' && state.tick<9000) {
    const target=routePoint(route,Math.min(route.length,state.along+7),1.75)
    const dx=target.x-state.x,dz=target.z-state.z,turn=Math.atan2(dx,-dz)-state.heading
    const steer=Math.max(-1,Math.min(1,Math.atan2(5.3*Math.sin(turn),Math.hypot(dx,dz))/0.52))
    // At a bend the back of the car can approach the walking line after its nose clears it.
    const clearAt=options.version===46 ? 0 : -1.5
    const walker=state.pedestrians?.find(p=>p.site.at>state.along && p.walker.x>clearAt && !options.ignoreCrossings?.includes(p.site.id))
    const stopAt=walker ? walker.site.at-9 : route.through ? Infinity : route.arrivalAt
    const gas=state.speed<(options.speed ?? 4.2) && state.along<stopAt-0.8,brake=state.along>=stopAt-state.speed**2/13-0.4
    const input={...neutral,analog:true as const,steer,gas,brake}
    if (!yieldTick && walker?.walker.started && state.speed===0 && brake) yieldTick=state.tick
    frames.push(input)
    for (let i=0;i<6 && state.outcome==='driving';i++) state=stepKallio(state,input)
  }
  return {state,frames,yieldTick}
}
