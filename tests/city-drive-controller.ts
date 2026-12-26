import { cityRoute } from '../src/content/city-drives'
import { laneAt, routePlace, type CityRoute } from '../src/content/city-route'
import { stickSteer } from '../src/controls/steering'
import { cityFront, cityPhase, crossingOf, onCrossing, startCityDrive, stepCityDrive, type CityDriveState } from '../src/sim/city-drive'
import { prepareCollisions } from '../src/sim/collisions'
import { neutral, type Input } from '../src/sim/vehicle'

export interface CityDriver {
  ignoreLights?:boolean
  ignoreWalkers?:boolean
  signal?:boolean
  checks?:boolean
  /** Metres to the right of the lane to drive, by distance along the route. */
  offset?:(at:number,route:CityRoute)=>number
  /** Added to the speed limit, km/h. */
  over?:number
  until?:(state:CityDriveState)=>boolean
}

/**
 * Drives a route the way a careful driver would, except for the rules switched off in `driver`.
 * `frames` holds the controls ten times a second for the browser, `inputs` every simulation step.
 */
export async function driveCity(id:string,driver:CityDriver={}) {
  await prepareCollisions()
  const route=cityRoute(id),frames:Input[]=[],inputs:Input[]=[]
  let state=startCityDrive(id,85)
  while (state.outcome==='driving' && state.tick<18000 && !driver.until?.(state)) {
    const frame=decide(state,route,driver)
    frames.push(frame)
    for (let i=0;i<6 && state.outcome==='driving';i++) {
      const input={...frame,steer:stickSteer(frame.steer!,state.speed)}
      inputs.push(input)
      state=stepCityDrive(state,input)
    }
  }
  return {state,frames,inputs,route}
}

function decide(state:CityDriveState,route:CityRoute,driver:CityDriver):Input {
  const {along,speed}=state,front=cityFront(state)
  const at=along+3.5+speed*0.35,target=routePlace(route,at,driver.offset?.(at,route) ?? 0)
  const dx=target.x-state.x,dz=target.z-state.z,angle=Math.atan2(dx,-dz)-state.heading
  const steer=Math.max(-1,Math.min(1,Math.atan2(5.3*Math.sin(angle),Math.hypot(dx,dz))/0.52))

  // Slow down for the lowest speed ahead: limits, turns, red lights and pedestrians.
  let limit=laneAt(route,along).limit-2+(driver.over ?? 0)
  const allow=(metres:number,kmh:number)=>{ limit=Math.min(limit,3.6*Math.sqrt((kmh/3.6)**2+2*2.2*Math.max(0,metres))) }
  if (!driver.over) for (const lane of route.lanes) if (lane.at>along) allow(lane.at-along-4,lane.limit-2)
  for (const turn of route.turns) if (turn.end>along) allow(turn.start-6-along,17)
  const light=route.lights[state.nextLight]
  if (light && !driver.ignoreLights && !state.committed && cityPhase(state.nextLight,state.tick)!=='green') allow(light.at-front-1.2,0)
  if (!driver.ignoreWalkers) for (const actor of state.walkers) {
    const site=crossingOf(route,actor.crossing)
    if (site.at-front>-1 && site.at-front<35 && onCrossing(route,actor)) allow(site.at-front-4,0)
  }
  const kmh=speed*3.6,input:Input={...neutral,steer,analog:true,gas:kmh<limit-1,brake:kmh>limit+0.5 || limit<2}
  const turn=route.turns[state.nextTurn]
  if (!turn) return input
  const before=turn.start-front
  if (driver.checks!==false) {
    if (before<34 && before>28) input.check=`mirror-${turn.side}`
    if (before<26 && before>21) input.check=`shoulder-${turn.side}`
  }
  if (driver.signal!==false && before<32 && before>0 && state.signal!==turn.side) input.signal=turn.side
  return input
}
