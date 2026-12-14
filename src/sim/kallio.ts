import { approachKerbs, approachPoint, approachWidth, kallioBlock, kallioId, stopZone, streetPosition } from '../content/kallio-approach'
import { hasKallioOncoming, inPlannedJunction, kallioTurnBans, mappedSpeedLimit, onCarriageway, opposingLane, plannedKallioId, plannedRoadWidth, recordedKallioRoute, routePoint, routePosition, type KallioEndpoints, type PlannedRoute, type RouteCrossing } from '../content/kallio-route-drive'
import { churchCrossing, kallioWalker, crossingHeading, kallioYieldId } from '../content/kallio-crossings'
import { pavementContact, pedestrianRadius, rapierContact, type ClosePass } from './collisions'
import { advanceKallioOncoming, startKallioOncoming, type KallioOncoming } from './kallio-oncoming'
import { advanceFreeWalker, startFreeWalker, type FreeWalker } from './free-crossing'
import { kallioTurnSignal, type KallioSignalEvent, type KallioSignals } from './kallio-turn-signal'
import { observeKallioTurn, type KallioObservation, type KallioObservationEvent } from './kallio-turn-observation'
import { checkTurnPosition, type KallioTurnPosition, type TurnPositionEvent } from './kallio-turn-position'
import { gazeTarget } from './observation'
import { advanceKallioCyclist, kallioCycleContact, kallioRiderPose, startKallioCyclist, type KallioCyclist } from './kallio-cyclist'
import { trackClosePass } from './close-pass'
import { bodyPoint, HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

type StreetEvent={tick:number,street:string|null,sv:string|null} & (
  {rule:'lane',over:number} | {rule:'speed',speedKmh:number,limit:number} | {rule:'carContact'|'carNearMiss'})
type KallioEvent={tick:number,rule:'kerb'|'miss'|'speed'|'yield'|'contact'|'nearMiss'|'cycleContact'|'cycleNearMiss'}
  | {tick:number,rule:'turnBan',restriction:number}
  | StreetEvent | KallioSignalEvent | KallioObservationEvent | TurnPositionEvent

export interface KallioState extends DriveFrame, Vehicle, Indicators {
  world:'kallio'
  scenarioId:string
  route?:KallioEndpoints
  legacyBay?:true
  reserveTransitSpace?:true
  junctionSteps?:true
  enforceTurnBans?:true
  walker?:FreeWalker
  cyclist?:KallioCyclist
  oncoming?:KallioOncoming
  pedestrians?:readonly {site:RouteCrossing; walker:FreeWalker; approachTick?:number}[]
  along:number
  fastTicks:number
  speedLimit?:number
  opposingTicks?:number
  turnSignals?:KallioSignals
  turnObservation?:KallioObservation
  turnPosition?:KallioTurnPosition
  events:readonly (KallioEvent & {closePass?:ClosePass,crossingId?:number})[]
}
const contact = pavementContact(approachKerbs)
// Signed margins of the whole body. Keep replay and assessment on the same
// road projection, including the different heading thresholds at the gates.
export function kallioPlacement(car:Vehicle,roadHeading:number,route?:PlannedRoute) {
  const width=(route?plannedRoadWidth:approachWidth)/2
  const start=route?.bayStart ?? stopZone.start,end=route?.bayEnd ?? stopZone.end
  let back=Infinity,front=Infinity,left=Infinity,right=Infinity
  for(const z of [-2.2,2.2]) for(const x of [-.9,.9]) {
    const corner=bodyPoint(car,x,z)
    const p=route?routePosition(route,corner):streetPosition(corner)
    back=Math.min(back,p.at-start)
    front=Math.min(front,end-p.at)
    left=Math.min(left,p.right)
    right=Math.min(right,width-p.right)
  }
  const alignment=Math.cos(car.heading-roadHeading)
  const aligned=route && !route.through ? alignment>=.9 : alignment>.9
  const inLane=left>=0 && right>=0
  return {back,front,left,right,aligned,inLane,inside:aligned && inLane && back>=0 && front>=0}
}

export function kallioNavigationPhase(state:KallioState) {
  if (state.outcome!=='driving') return
  if (state.walker && state.walker.x>crossingLocal(state).x-1.6) return 'church-yield'
  if (stopZone.start-state.along>25) return 'church-approach'
  if (state.along>=stopZone.start && kallioPlacement(state,streetPosition(state).heading).inside) return 'church-stop'
  return 'church-bay'
}

export function startKallio(route?:KallioEndpoints,seed=85,version:2|45|46|47|48|49|50|51|52|53|54|55|56|57=57):KallioState {
  const legacyBay=version===2
  const layout={...(legacyBay && {legacyBay:true as const}),...(route && version>=51 && {reserveTransitSpace:true as const}),
    ...(route && version>=57 && {junctionSteps:true as const})}
  const plan=route && recordedKallioRoute({route,...layout})
  const pose=plan ? routePoint(plan,3,plannedRoadWidth/4) : approachPoint(8,approachWidth/4)
  const pedestrians=plan && version>=46 ? plan.walkingSites
    .filter(site=>version>=47 || site.signId===undefined)
    .map(site=>({site,walker:startFreeWalker(seed+site.id,kallioWalker.startX)})) : []
  return {...pose,world:'kallio',scenarioId:route ? plannedKallioId : kallioId,...(route && {route}),...layout,
    ...(plan && version>=56 && {enforceTurnBans:true}),
    ...(plan && version>=55 && hasKallioOncoming(plan) && {oncoming:startKallioOncoming(plan,seed)}),
    ...(plan && version>=54 && {turnPosition:{correct:0}}),
    ...(plan && version>=53 && {speedLimit:mappedSpeedLimit(routePosition(plan,pose).segment.road)}),
    ...(plan && version>=52 && {opposingTicks:0}),...(plan?.cyclingSite && version>=50 && {cyclist:startKallioCyclist(seed)}),
    ...(pedestrians.length>0 && {pedestrians}),...(plan && version>=48 && {turnSignals:{since:0,correct:0}}),
    ...(plan && version>=49 && {turnObservation:{correct:0,checks:[]}}),tick:0,along:route ? 3 : 8,fastTicks:0,
    gear:'D',speed:0,steering:0,pedal:0,brake:0,gaze:'forward',signal:'off',cancellationArmed:false,
    outcome:'driving',events:[],eventTick:null}
}
export function startKallioYield(seed:number):KallioState {
  return {...startKallio(),scenarioId:kallioYieldId,walker:startFreeWalker(seed,kallioWalker.startX)}
}

function crossingLocal(car:Vehicle,site:Pick<RouteCrossing,'point'|'axis'>=churchCrossing,heading=crossingHeading) {
  const {point:[x,z],axis:[dx,dz]}=site
  return {x:(car.x-x)*dx+(car.z-z)*dz,z:(car.z-z)*dx-(car.x-x)*dz,heading:car.heading-heading,speed:car.speed}
}

function pedestrianEvents(previous:KallioState['events'],step:ReturnType<typeof advanceFreeWalker>,tick:number,crossingId?:number) {
  let events=previous
  const where=crossingId===undefined ? {} : {crossingId}
  if (step.walker.blocked && !events.some(e=>e.crossingId===crossingId && e.rule==='yield'))
    events=[...events,{...where,tick,rule:'yield'}]
  if (step.pass && !events.some(e=>e.crossingId===crossingId && e.rule==='nearMiss'))
    events=[...events,{...where,tick,rule:'nearMiss',closePass:step.pass}]
  if (step.contact) events=[...events,{...where,tick,rule:'contact'}]
  return events
}

function insideDestination(car:Vehicle,route:PlannedRoute,along:number) {
  return along>=route.bayStart && kallioPlacement(car,routePoint(route,along).heading,route).inside
}

export function plannedNavigation(state:KallioState) {
  const route=recordedKallioRoute(state)
  const upcoming=route.steps.findIndex(s=>s.at>state.along)
  const stepIndex=(upcoming<0 ? route.steps.length : upcoming)-1
  const current=route.steps[stepIndex],next=route.steps[stepIndex+1]
  // The mapped path is oriented from the centreline toward the driver's right.
  // Keep the cue until the whole pedestrian has cleared that half of the carriageway.
  const pedestrian=state.pedestrians?.find(({site,walker})=>site.at>=state.along-2 && site.at-state.along<=28 && walker.x> -pedestrianRadius)
  if (pedestrian && (!next || pedestrian.site.at<=next.at))
    return {action:'yield' as const,road:current.road,metres:Math.max(0,Math.ceil(pedestrian.site.at-state.along)),approach:pedestrian.site.id}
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
  const route=recordedKallioRoute(prev),pos=routePosition(route,car),tick=prev.tick+1
  const road=pos.segment.road,speedKmh=Math.abs(car.speed)*3.6
  const speedLimit=prev.speedLimit===undefined ? undefined : mappedSpeedLimit(road)
  const priorTicks=speedLimit===prev.speedLimit ? prev.fastTicks : 0
  const fastTicks=speedKmh>(speedLimit ?? 30) ? priorTicks+1 : 0
  let events=prev.events,outcome:KallioState['outcome']='driving'
  const turn=prev.turnSignals && kallioTurnSignal(car,prev,prev.turnSignals,input.signal,tick)
  const movement=turn?.confirmed
  const ban=prev.enforceTurnBans && movement && kallioTurnBans.find(b=>b.entry===movement.entry && b.exit===movement.exit)
  if (turn?.event) events=[...events,turn.event]
  const gaze=gazeTarget(input)
  const observation=turn && prev.turnObservation && observeKallioTurn(prev.turnObservation,turn,car,gaze,tick)
  const positioning=turn && prev.turnPosition && checkTurnPosition(prev.turnPosition,turn,car,tick)
  if (observation?.faults.length || positioning?.event) {
    events=[...events,...(observation?.faults ?? []),...(positioning?.event ? [positioning.event] : [])].sort((a,b)=>a.tick-b.tick)
  }
  if (fastTicks===HZ) {
    if (speedLimit!==undefined) events=[...events,{tick,rule:'speed',street:road.name,sv:road.sv,speedKmh,limit:speedLimit}]
    else if (!events.some(e=>e.rule==='speed')) events=[...events,{tick,rule:'speed'}]
  }
  let impact=false
  const pedestrians=prev.pedestrians?.map(actor=>{
    const {site}=actor
    const remaining=site.at-pos.at
    if (!actor.walker.started && (remaining>35 || remaining < -4)) return actor
    const approachTick=actor.approachTick ?? tick
    const walker=!actor.walker.started && tick-approachTick>=8*HZ ? {...actor.walker,started:true} : actor.walker
    const step=advanceFreeWalker(walker,crossingLocal(prev,site,site.heading),crossingLocal(car,site,site.heading),kallioWalker)
    events=pedestrianEvents(events,step,tick,site.id)
    if (step.contact) impact=true
    return {site,walker:step.walker,approachTick}
  })
  let cyclist=prev.cyclist
  const site=route.cyclingSite
  if (cyclist && site) {
    const walker=pedestrians!.find(p=>p.site.id===site.id)!.walker
    cyclist=advanceKallioCyclist(cyclist,site,car,pos.at,walker.x)
    if (kallioCycleContact(car,kallioRiderPose(cyclist.at))) {
      events=[...events,{tick,rule:'cycleContact',crossingId:site.id}]
      impact=true
    }
  }
  let oncoming=prev.oncoming && advanceKallioOncoming(prev.oncoming,route,car)
  const entry=route.segments[0].road
  if (oncoming && Math.hypot(car.x-oncoming.x,car.z-oncoming.z)<6 && rapierContact(car,oncoming.x,oncoming.z,'car',oncoming.heading)) {
    oncoming={...oncoming,pass:null}
    events=[...events,{tick,rule:'carContact',street:entry.name,sv:entry.sv}]
    impact=true
  }
  if (impact) outcome='collision'
  else if ([-2.2,2.2].some(z=>[-0.9,0.9].some(x=>!onCarriageway(bodyPoint(car,x,z))))) {
    outcome='collision'; events=[...events,{tick,rule:'kerb'}]
  } else if (ban) {
    outcome='off-route'
    events=[...events,{tick,rule:'turnBan',restriction:ban.id}]
  } else if ((pos.distance>plannedRoadWidth/2+1 && !inPlannedJunction(car)) || tick>=300*HZ || pos.at>=route.length) {
    outcome=tick>=300*HZ ? 'timeout' : 'off-route'; events=[...events,{tick,rule:'miss'}]
  } else if (route.through) {
    if (prev.along<route.bayStart && pos.at>=route.bayStart && car.speed>0) {
      const {inLane,aligned}=kallioPlacement(car,pos.segment.heading,route)
      if(inLane && aligned) outcome='finished'
    }
  } else if (car.speed===0 && insideDestination(car,route,pos.at)) outcome='finished'
  else if (!prev.legacyBay && pos.at>route.bayEnd+2.2) { outcome='off-route'; events=[...events,{tick,rule:'miss'}] }
  if (cyclist && site) {
    const pass=trackClosePass(cyclist.pass,car,kallioRiderPose(cyclist.at),'bicycle',site.street!,tick,outcome!=='driving')
    cyclist={...cyclist,pass:pass.active ?? null}
    if (pass.completed) events=[...events,{tick:pass.completed.tick,rule:'cycleNearMiss' as const,
      crossingId:site.id,closePass:pass.completed.closePass}].sort((a,b)=>a.tick-b.tick)
  }
  if (oncoming && !impact) {
    const pass=trackClosePass(oncoming.pass,car,oncoming,'car',entry.name!,tick,outcome!=='driving',oncoming.speed)
    oncoming={...oncoming,pass:pass.active ?? null}
    if (pass.completed) events=[...events,{tick:pass.completed.tick,rule:'carNearMiss' as const,
      street:entry.name,sv:entry.sv,closePass:pass.completed.closePass}].sort((a,b)=>a.tick-b.tick)
  }
  let opposingTicks=prev.opposingTicks
  if (opposingTicks!==undefined) {
    const lane=outcome==='driving' && opposingLane(car)
    if (!lane) opposingTicks=0
    else if (opposingTicks<HZ) {
      opposingTicks=car.speed>0.5 ? opposingTicks+1 : 0
      if (opposingTicks===HZ) events=[...events,{tick,rule:'lane',...lane}]
    }
  }
  return {...prev,...car,...(opposingTicks!==undefined && {opposingTicks}),...(cyclist && {cyclist}),...(turn?.lights ?? indicators(prev,input.signal,car.steering)),...(turn && {turnSignals:turn.tracker}),
    ...(prev.oncoming && {oncoming}),...(observation && {turnObservation:observation.state}),...(positioning && {turnPosition:positioning.state}),gaze,along:pos.at,
    ...(speedLimit!==undefined && {speedLimit}),fastTicks,tick,events,outcome,eventTick:impact || ban ? tick : events[0]?.tick ?? null,...(pedestrians && {pedestrians})}
}
export function stepKallio(prev:KallioState,input:Input):KallioState {
  const car = moveVehicle(prev,input)
  if (prev.route) return stepPlanned(prev,car,input)
  const pos = streetPosition(car), tick = prev.tick+1
  const fastTicks = Math.abs(car.speed)*3.6 > kallioBlock.limit ? prev.fastTicks+1 : 0
  let events = prev.events, outcome:KallioState['outcome'] = 'driving'
  // The pedestrian also crosses if the learner holds back outside the approach trigger.
  const walker=prev.walker && !prev.walker.started && tick>=8*HZ ? {...prev.walker,started:true} : prev.walker
  const crossing=walker && advanceFreeWalker(walker,crossingLocal(prev),crossingLocal(car),kallioWalker)
  if (fastTicks===HZ && !events.some(e=>e.rule==='speed')) events = [...events,{tick,rule:'speed'}]
  if (crossing) events=pedestrianEvents(events,crossing,tick)
  if (crossing?.contact) outcome='collision'
  else if (contact(car)) { outcome='collision'; events=[...events,{tick,rule:'kerb'}] }
  else if (pos.at>stopZone.end+2.2 || pos.at<=1 || tick>=120*HZ) {
    outcome=tick>=120*HZ ? 'timeout' : 'off-route'; events=[...events,{tick,rule:'miss'}]
  } else if (car.speed===0 && kallioPlacement(car,pos.heading).inside) outcome='finished'
  return {...prev,...car,...indicators(prev,input.signal,car.steering),gaze:gazeTarget(input),along:pos.at,
    tick,fastTicks,events,outcome,eventTick:crossing?.contact ? tick : events[0]?.tick ?? null,...(crossing && {walker:crossing.walker})}
}
