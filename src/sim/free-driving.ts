import { cycleCrossingId, cyclePractice, unsignedCycleId } from '../content/cycle-crossing-practice'
import { freeCycleCrossing, freeDestinations, freeDriveId, freeLanes, freeLimitAt, type FreeNavigationVersion, freeSignalTimingVersion, freeTurnTimingVersion, freeRoad, freeStops, freeText, freeTurn, type FreeDestination } from '../content/free-driving'
import type { TrafficDensity } from './junction-flow'
import freeVoice from '../content/free-driving-voice.json'
import type { LessonLanguage } from '../content/lesson-translations'
import { gazeTarget } from './observation'
import { bodyPoint, HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

import { advanceNeighbourCar, nearbyTraffic, startNeighbourCar, type DistrictTraffic, type NeighbourCar } from './free-traffic'
import { rapierContact, type ClosePass } from './collisions'
import { advanceFreeWalker, startFreeWalker, type FreeWalker } from './free-crossing'
import { assessTurnSignal, type SignalFault, type SignalTiming, type TurnSignals } from './free-turn-signal'
import { checkFreeStop, type FreeStopState } from './free-stop'
import { observeFreeTurn, type TurnObservation, type TurnObservationFault } from './free-turn-observation'
import { checkFreeCarPasses, type FreeCarPass } from './free-car-pass'
import { trackClosePass, type PassSample } from './close-pass'

import { advanceFreeCyclist, startFreeCyclist, type FreeCyclist } from './free-cyclist'

type Rule = 'edge' | 'yield' | 'contact' | 'stop' | 'stopYield' | 'cycleYield' | 'cycleContact'
type FreeDriveEvent = {tick:number,street:string} & ({rule:Rule | 'walkerYield' | 'walkerContact'} |
  {rule:'lane',over?:number} | {rule:'speed',limit?:number,speedKmh?:number} | {rule:'walkerNearMiss',closePass:ClosePass,position?:PassSample['position']} | {rule:'signal',signalFault:SignalFault,timing?:SignalTiming} | ({rule:'carNearMiss'} & FreeCarPass) | ({rule:'cycleNearMiss'} & PassSample) | TurnObservationFault)
export interface FreeDriveState extends Vehicle, DriveFrame, Indicators {
  world:'free-drive'
  scenarioId:string
  neighbour?:NeighbourCar
  districtTraffic?:DistrictTraffic
  carPasses?:readonly FreeCarPass[]
  cyclePass?:PassSample | null
  cyclist?:FreeCyclist
  walker?:FreeWalker
  walkerPassAtMinimum?:true
  turnObservation?:TurnObservation
  turnSignals?:TurnSignals
  destination:number
  lane:number
  arrived:boolean
  distance:number
  speeding:number
  speedLimit?:number
  stop?:FreeStopState
  wrongLane:number
  events:readonly FreeDriveEvent[]
}
export const freeDriveVersion=freeSignalTimingVersion
export function startFreeDrive(destination:number,seed=85,version:21|22|23|24|25|26|27|28|29|30|33|64|FreeNavigationVersion=freeDriveVersion,density:TrafficDensity='quiet'):FreeDriveState {
  if (!Number.isInteger(destination) || destination < 0 || destination >= freeDestinations.length) throw Error('Unknown free driving destination')
  const lane = freeLanes.findIndex(lane => lane.from.id === 'south' && lane.to.id === 'square')
  return {world:'free-drive',scenarioId:freeDriveId,destination,lane,arrived:false,x:2.5,z:68,heading:0,gear:'D',
    speed:0,pedal:0,brake:0,steering:0,signal:'off',cancellationArmed:false,gaze:'forward',distance:0,events:[],
    speeding:0,wrongLane:0,tick:0,eventTick:null,outcome:'driving',...(version>=22 && {neighbour:startNeighbourCar(seed)}),
    ...(version>=23 && {turnSignals:{since:0,demonstrated:false,...(version>=freeSignalTimingVersion && {timed:true as const})}}),...(version>=24 && {walker:startFreeWalker(seed)}),
    ...(version>=30 && {cyclist:startFreeCyclist(seed)}),...(version>=33 && {cyclePass:null}),
    ...(version>=29 && {turnObservation:{approach:lane,checks:[],demonstrated:false,...(version>=freeTurnTimingVersion && {timed:true as const})}}),...(version>=64 && {walkerPassAtMinimum:true}),
    ...(version>=25 && {speedLimit:freeLanes[lane].street.limit}),...(version>=28 && {carPasses:[]}),...(version>=27 && density==='busy' && {districtTraffic:{seed,cars:[]}}),...(version>=26 && {stop:{stopped:false,demonstrated:false}})}
}

export function startCycleCrossingPractice(seed:number,scenarioId=cycleCrossingId,version:30|33=33):FreeDriveState {
  const state=startFreeDrive(0,seed,version)
  const lane=freeLanes.findIndex(lane=>lane.from.id==='square' && lane.to.id==='north')
  return {...state,scenarioId,lane,z:freeCycleCrossing.z+21,speed:5,
    cyclist:{...state.cyclist!,started:true,x:-14,speed:2,
      ...(scenarioId===unsignedCycleId && {entry:{committed:false,stationaryTicks:0,observed:false}})},
    turnObservation:{approach:lane,checks:[],demonstrated:false}}
}

function occupiedLane(car:Vehicle, previous:number) {
  let best = previous, error = Infinity
  const dx = Math.sin(car.heading), dz = -Math.cos(car.heading)
  for (const [i,lane] of freeLanes.entries()) {
    const x = car.x-lane.from.x, z = car.z-lane.from.z, along = x*lane.dx + z*lane.dz
    // Keep the approach through the junction until the car emerges on the chosen street.
    if (along < 6 || along > lane.length-6 || lane.dx*dx+lane.dz*dz < 0.62) continue
    const across = Math.abs(z*lane.dx-x*lane.dz)
    if (across <= lane.street.width/2 && across < error) { error=across; best=i }
  }
  return best
}
function onRoad(point:{x:number,z:number}) {
  if (freeRoad.crossings.some(c => Math.abs(point.x-c.x)<=c.width/2 && Math.abs(point.z-c.z)<=c.length/2)) return true
  return freeRoad.segments.some(seg => {
    const x=point.x-seg.from.x, z=point.z-seg.from.z, along=x*seg.dx+z*seg.dz
    return along>=0 && along<=seg.length && Math.abs(z*seg.dx-x*seg.dz)<=seg.street.width/2
  })
}
function atDestination(point:{x:number,z:number},destination:number) {
  const node=freeRoad.nodes.get(freeDestinations[destination])
  return !!node && Math.hypot(point.x-node.x,point.z-node.z)<9
}

export function changeFreeDestination(state:FreeDriveState,place:FreeDestination):FreeDriveState {
  const destination=freeDestinations.indexOf(place)
  if(destination<0 || state.scenarioId!==freeDriveId) throw Error('Virheellinen vapaan ajon määränpää.')
  if(destination===state.destination) return state
  return {...state,destination,arrived:atDestination(state,destination)}
}

export function stepFreeDrive(prev:FreeDriveState,input:Input):FreeDriveState {
  if (prev.outcome !== 'driving') return prev
  if(input.navigate!==undefined) prev=changeFreeDestination(prev,input.navigate)
  const car = moveVehicle(prev,input,7.2,20,8), tick=prev.tick+1
  const lane = occupiedLane(car,prev.lane), current = freeLanes[lane]
  const x = car.x-current.from.x, z = car.z-current.from.z
  const along = x*current.dx + z*current.dz
  const speedLimit = prev.speedLimit===undefined ? current.street.limit : freeLimitAt(lane,bodyPoint(car,0,-2.2))
  // Compare in m/s. Converting 30 / 3.6 back to km/h rounds above 30.
  const speed = Math.abs(car.speed)
  const priorSpeeding = prev.speedLimit!==undefined && speedLimit!==prev.speedLimit ? 0 : prev.speeding
  const speeding = speed>speedLimit/3.6 ? priorSpeeding+1 : 0
  const over = x*current.dz-z*current.dx
  const wrongLane = car.speed > 0.5 && along>7 && along<current.length-7 && over > 0.5 ? prev.wrongLane+1 : 0
  let events = prev.events
  function report(rule:Rule) { events=[...events,{tick,rule,street:current.street.name}] }
  if (speeding === HZ) events=[...events,{tick,rule:'speed',street:current.street.name,
    ...(prev.speedLimit!==undefined && {limit:speedLimit,speedKmh:speed*3.6})}]
  if (wrongLane === HZ) events=[...events,{tick,rule:'lane',street:current.street.name,over}]
  let outcome:FreeDriveState['outcome'] = input.cabin === 'finish' && prev.scenarioId===freeDriveId ? 'finished' : 'driving'
  if ([-0.9,0.9].some(x => [-2.2,2.2].some(z => !onRoad(bodyPoint(car,x,z))))) { report('edge'); outcome='off-route' }
  const approach=freeLanes[prev.lane]
  const stop=prev.stop && checkFreeStop(prev.stop,prev,car,approach,lane!==prev.lane)
  if (stop?.missed) events=[...events,{tick,rule:'stop',street:approach.street.name}]
  let neighbour=prev.neighbour, districtTraffic=prev.districtTraffic
  let carPasses=prev.carPasses
  if (neighbour) {
    const traffic=districtTraffic ? nearbyTraffic(districtTraffic,car,neighbour) : [neighbour]
    const next=traffic.map(actor=>advanceNeighbourCar(actor,car,current,!!prev.stop,traffic))
    neighbour=next[0]
    if (districtTraffic) districtTraffic={...districtTraffic,cars:next.slice(1)}
    if (next.some((actor,i)=>actor.forced && !traffic[i].forced)) report(prev.stop && freeStops.has(current) ? 'stopYield' : 'yield')
    const impact=next.find(actor=>Math.hypot(car.x-actor.x,car.z-actor.z)<5 && rapierContact(car,actor.x,actor.z,'car',actor.heading))
    if (impact) {
      report('contact')
      outcome='collision'
    }
    if (carPasses) {
      const others=impact ? next.filter(actor=>actor!==impact) : next
      const passes=checkFreeCarPasses(carPasses,car,others,current.street.name,tick,outcome!=='driving')
      carPasses=passes.active
      if (passes.completed.length) events=[...events,...passes.completed.map(pass=>({...pass,rule:'carNearMiss' as const}))].sort((a,b)=>a.tick-b.tick)
    }
  }
  const gaze=gazeTarget(input)
  const cycle=prev.cyclist && advanceFreeCyclist(prev.cyclist,car,gaze==='left')
  if (cycle) {
    if (cycle.rider.heldUp && !prev.cyclist!.heldUp) report('cycleYield')
    if (cycle.contact) { report('cycleContact'); outcome='collision' }
  }
  const crossing = prev.walker && advanceFreeWalker(prev.walker,prev,car)
  if (crossing) {
    const event = {tick,street:current.street.name}
    if (crossing.walker.blocked && !prev.walker!.blocked && !events.some(e=>e.rule==='walkerYield')) {
      events=[...events,{...event,rule:'walkerYield'}]
    }
    if (crossing.contact) {
      events=[...events,{...event,rule:'walkerContact'}]
      outcome='collision'
    } else if (crossing.pass && !events.some(e=>e.rule==='walkerNearMiss')) {
      // Separation confirms the clearance sampled on the previous step. Older
      // recordings used the confirmation time and must keep their saved markers.
      const sample=prev.walkerPassAtMinimum
        ? {tick:prev.tick,street:approach.street.name,position:{x:prev.x,z:prev.z}} : event
      events=[...events,{...sample,rule:'walkerNearMiss' as const,closePass:crossing.pass}].sort((a,b)=>a.tick-b.tick)
    }
  }
  if (prev.scenarioId!==freeDriveId && outcome==='driving') {
    if (car.x<0 || car.z>freeCycleCrossing.z+26) outcome='off-route'
    else if (car.z<=freeCycleCrossing.z-8) outcome='finished'
    else if (tick>=90*HZ) outcome='timeout'
  }
  let cyclePass=prev.cyclePass
  if (cyclePass!==undefined && cycle) {
    const rider={x:cycle.rider.x,z:freeCycleCrossing.z,heading:Math.PI/2}
    const pass=cycle.contact ? {} : trackClosePass(cyclePass,car,rider,'bicycle',current.street.name,tick,outcome!=='driving')
    cyclePass=pass.active ?? null
    if (pass.completed) events=[...events,{...pass.completed,rule:'cycleNearMiss' as const}].sort((a,b)=>a.tick-b.tick)
  }
  const turn = prev.turnSignals && assessTurnSignal(prev,prev.turnSignals,car,input.signal,prev.lane,lane,tick)
  if (turn?.fault) events=[...events,{tick,rule:'signal',street:current.street.name,signalFault:turn.fault,...(turn.timing && {timing:turn.timing})}]
  const observation=turn && prev.turnObservation && observeFreeTurn(prev.turnObservation,turn,car,gaze,lane,tick)
  if (observation?.faults.length) events=[...events,...observation.faults].sort((a,b)=>a.tick-b.tick)
  const lights = turn?.lights ?? indicators(prev,input.signal,car.steering)
  const arrived = prev.arrived || atDestination(car,prev.destination)
  return {...prev,...car,...lights,...(stop && {stop:stop.state}),...(prev.speedLimit!==undefined && {speedLimit}),...(turn && {turnSignals:turn.tracker}),...(observation && {turnObservation:observation.state}),...(crossing && {walker:crossing.walker}),...(cycle && {cyclist:cycle.rider}),...(cyclePass!==undefined && {cyclePass}),...(neighbour && {neighbour}),...(carPasses && {carPasses}),...(districtTraffic && {districtTraffic}),lane,arrived,tick,events,speeding,wrongLane,outcome,
    distance:prev.distance+Math.hypot(car.x-prev.x,car.z-prev.z),eventTick:events[0]?.tick??null,gaze}
}
export function freeDirection(lane:typeof freeLanes[number],next:typeof freeLanes[number]) {
  const cross = lane.dx*next.dz-lane.dz*next.dx
  return cross>0.5 ? 'right' : cross< -0.5 ? 'left' : 'ahead'
}

export function freeMetres(state:FreeDriveState) {
  const lane=freeLanes[state.lane]
  return Math.max(0,Math.round((lane.to.x-state.x)*lane.dx+(lane.to.z-state.z)*lane.dz))
}

export function freeNavigation(state:FreeDriveState) {
  const destination = freeDestinations[state.destination]
  if (destination === 'none') return
  const lane = freeLanes[state.lane]
  if (state.arrived) return {voice:'arrived-'+destination,action:'arrived' as const,street:lane.street.name}
  const next = freeTurn(state.lane,state.destination)
  if (!next) return {voice:'approach-'+destination,action:'ahead' as const,street:lane.street.name}
  const action = freeDirection(lane,next)
  return {voice:action==='ahead' ? 'ahead' : action+'-'+next.street.name,action,street:next.street.name} as const
}
const finnishInstructions:Readonly<Record<string,string>> = freeVoice

export function freeNavigationCaption(state:FreeDriveState, instruction:NonNullable<ReturnType<typeof freeNavigation>>, language:LessonLanguage) {
  if (language === 'fi') return finnishInstructions[instruction.voice]
  const copy = freeText[language]
  const target = state.arrived || instruction.voice.startsWith('approach-') ? copy.places[state.destination] : instruction.street
  return copy[instruction.action] + ' · ' + target
}

export function freeCue(state:FreeDriveState,language:LessonLanguage) {
  const practice=cyclePractice(state.scenarioId)
  if (practice) return practice.text[language].goal
  const copy = freeText[language], lane = freeLanes[state.lane]
  const street = copy.road+' · '+lane.street.name+' · '+(state.speedLimit ?? lane.street.limit)+' km/h'
  const instruction = freeNavigation(state)
  if (!instruction) return street
  const destination = copy.places[state.destination]
  const caption = language === 'fi' ? finnishInstructions[instruction.voice] : copy[instruction.action]
  if (state.arrived) return caption+' · '+destination+' · '+street
  const metres = freeMetres(state)
  const namesStreet = language === 'fi' && (instruction.action === 'left' || instruction.action === 'right')
  return destination+' · '+metres+' m · '+caption+(namesStreet ? '' : ' · '+instruction.street)
}
