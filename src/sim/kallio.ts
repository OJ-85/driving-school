import { approachKerbs, approachPoint, approachWidth, kallioBlock, kallioId, stopZone, streetPosition } from '../content/kallio-approach'
import { inPlannedJunction, onCarriageway, plannedKallioId, plannedRoadWidth, plannedRoute, routePoint, routePosition, type KallioEndpoints, type PlannedRoute } from '../content/kallio-route-drive'
import { churchCrossing, churchWalker, crossingHeading, kallioYieldId } from '../content/kallio-crossings'
import { pavementContact, type ClosePass } from './collisions'
import { advanceFreeWalker, startFreeWalker, type FreeWalker } from './free-crossing'
import { gazeTarget } from './observation'
import { bodyPoint, HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export interface KallioState extends DriveFrame, Vehicle, Indicators {
  world:'kallio'
  scenarioId:string
  route?:KallioEndpoints
  legacyBay?:true
  walker?:FreeWalker
  along:number
  fastTicks:number
  events:readonly {tick:number,rule:'kerb'|'miss'|'speed'|'yield'|'contact'|'nearMiss',closePass?:ClosePass}[]
}
const contact = pavementContact(approachKerbs)
function fitsInBay(car:Vehicle,roadHeading:number) {
  return Math.cos(car.heading-roadHeading)>0.9 && [-2.2,2.2].every(z=>[-0.9,0.9].every(x=>{
    const p=streetPosition(bodyPoint(car,x,z))
    return p.at>=stopZone.start && p.at<=stopZone.end && p.right>=0 && p.right<=approachWidth/2
  }))
}

export function kallioNavigationPhase(state:KallioState) {
  if (state.outcome!=='driving') return
  if (state.walker && state.walker.x>crossingLocal(state).x-1.6) return 'church-yield'
  if (stopZone.start-state.along>25) return 'church-approach'
  if (state.along>=stopZone.start && fitsInBay(state,streetPosition(state).heading)) return 'church-stop'
  return 'church-bay'
}

export function startKallio(route?:KallioEndpoints,legacyBay=false):KallioState {
  const pose=route ? routePoint(plannedRoute(route,legacyBay),3,plannedRoadWidth/4) : approachPoint(8,approachWidth/4)
  return {...pose,world:'kallio',scenarioId:route ? plannedKallioId : kallioId,...(route && {route}),...(legacyBay && {legacyBay:true}),tick:0,along:route ? 3 : 8,fastTicks:0,
    gear:'D',speed:0,steering:0,pedal:0,brake:0,gaze:'forward',signal:'off',cancellationArmed:false,
    outcome:'driving',events:[],eventTick:null}
}
export function startKallioYield(seed:number):KallioState {
  return {...startKallio(),scenarioId:kallioYieldId,walker:startFreeWalker(seed,churchWalker.startX)}
}

function crossingLocal(car:Vehicle) {
  const {point:[x,z],axis:[dx,dz]}=churchCrossing
  return {x:(car.x-x)*dx+(car.z-z)*dz,z:(car.z-z)*dx-(car.x-x)*dz,heading:car.heading-crossingHeading,speed:car.speed}
}

function insideDestination(car:Vehicle,route:PlannedRoute,along:number) {
  if (along<route.bayStart || Math.cos(car.heading-routePoint(route,along).heading)<0.9) return false
  return [-2.2,2.2].every(z=>[-0.9,0.9].every(x=>{
    const p=routePosition(route,bodyPoint(car,x,z))
    return p.at>=route.bayStart && p.at<=route.bayEnd && p.right>=0 && p.right<=plannedRoadWidth/2
  }))
}

export function plannedNavigation(state:KallioState) {
  const route=plannedRoute(state.route!,state.legacyBay)
  const upcoming=route.steps.findIndex(s=>s.at>state.along)
  const stepIndex=(upcoming<0 ? route.steps.length : upcoming)-1
  const current=route.steps[stepIndex],next=route.steps[stepIndex+1]
  if (next && next.at-state.along<=28)
    return {action:next.maneuver,road:next.road,metres:Math.ceil(next.at-state.along),approach:stepIndex+1}
  const distance=route.bayStart-state.along
  if (!next && distance<=25) {
    const action=route.through ? 'through' : insideDestination(state,route,state.along) ? 'stop' : 'bay'
    return {action,road:current.road,metres:Math.max(0,Math.ceil(distance)),approach:stepIndex} as const
  }
  return {action:'follow',road:current.road,metres:Math.ceil(next ? next.at-state.along : distance),approach:stepIndex} as const
}

function stepPlanned(prev:KallioState,car:Vehicle,input:Input):KallioState {
  const route=plannedRoute(prev.route!,prev.legacyBay),pos=routePosition(route,car),tick=prev.tick+1
  const fastTicks=Math.abs(car.speed)*3.6>30 ? prev.fastTicks+1 : 0
  let events=prev.events,outcome:KallioState['outcome']='driving'
  if (fastTicks===HZ && !events.some(e=>e.rule==='speed')) events=[...events,{tick,rule:'speed'}]
  if ([-2.2,2.2].some(z=>[-0.9,0.9].some(x=>!onCarriageway(bodyPoint(car,x,z))))) {
    outcome='collision'; events=[...events,{tick,rule:'kerb'}]
  } else if ((pos.distance>plannedRoadWidth/2+1 && !inPlannedJunction(car)) || tick>=300*HZ || pos.at>=route.length) {
    outcome=tick>=300*HZ ? 'timeout' : 'off-route'; events=[...events,{tick,rule:'miss'}]
  } else if (route.through) {
    if (prev.along<route.bayStart && pos.at>=route.bayStart && car.speed>0 && Math.cos(car.heading-pos.segment.heading)>0.9 &&
      [-2.2,2.2].every(z=>[-0.9,0.9].every(x=>{
        const {right}=routePosition(route,bodyPoint(car,x,z))
        return right>=0 && right<=plannedRoadWidth/2
      }))) outcome='finished'
  } else if (car.speed===0 && insideDestination(car,route,pos.at)) outcome='finished'
  else if (!prev.legacyBay && pos.at>route.bayEnd+2.2) { outcome='off-route'; events=[...events,{tick,rule:'miss'}] }
  return {...prev,...car,...indicators(prev,input.signal,car.steering),gaze:gazeTarget(input),along:pos.at,
    fastTicks,tick,events,outcome,eventTick:events[0]?.tick ?? null}
}
export function stepKallio(prev:KallioState,input:Input):KallioState {
  const car = moveVehicle(prev,input)
  if (prev.route) return stepPlanned(prev,car,input)
  const pos = streetPosition(car), tick = prev.tick+1
  const fastTicks = Math.abs(car.speed)*3.6 > kallioBlock.limit ? prev.fastTicks+1 : 0
  let events = prev.events, outcome:KallioState['outcome'] = 'driving'
  // The pedestrian also crosses if the learner holds back outside the approach trigger.
  const walker=prev.walker && !prev.walker.started && tick>=8*HZ ? {...prev.walker,started:true} : prev.walker
  const crossing=walker && advanceFreeWalker(walker,crossingLocal(prev),crossingLocal(car),churchWalker)
  if (fastTicks===HZ && !events.some(e=>e.rule==='speed')) events = [...events,{tick,rule:'speed'}]
  if (crossing?.walker.blocked && !events.some(e=>e.rule==='yield')) events=[...events,{tick,rule:'yield'}]
  if (crossing?.pass && !events.some(e=>e.rule==='nearMiss')) events=[...events,{tick,rule:'nearMiss',closePass:crossing.pass}]
  if (crossing?.contact) { outcome='collision'; events=[...events,{tick,rule:'contact'}] }
  else if (contact(car)) { outcome='collision'; events=[...events,{tick,rule:'kerb'}] }
  else if (pos.at>stopZone.end+2.2 || pos.at<=1 || tick>=120*HZ) {
    outcome=tick>=120*HZ ? 'timeout' : 'off-route'; events=[...events,{tick,rule:'miss'}]
  } else if (car.speed===0 && fitsInBay(car,pos.heading)) outcome='finished'
  return {...prev,...car,...indicators(prev,input.signal,car.steering),gaze:gazeTarget(input),along:pos.at,
    tick,fastTicks,events,outcome,eventTick:crossing?.contact ? tick : events[0]?.tick ?? null,...(crossing && {walker:crossing.walker})}
}
