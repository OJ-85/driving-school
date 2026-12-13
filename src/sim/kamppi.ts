import { stationFinish, stationFork, stationId, stationQueueId, stationLane, stationLights, stationPoint, stationPosition, stationStart, stationWalkId } from '../content/kamppi-station'
import { advanceStationWalker, startStationWalkers, type StationPedestrian, type StationWalkEvent } from './kamppi-crossings'
import { advanceQueue, nearestAhead, startQueue, stationPhase, type QueueCar } from './kamppi-traffic'
import { rapierContact } from './collisions'
import { gazeTarget } from './observation'
import { committedOnAmber } from './traffic-lights'
import { signalAtTurnStart, type SignalFault } from './turn-signal'
import { bodyPoint, HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

type StationEvent={tick:number,along:number} & (
  StationWalkEvent | {rule:'redLight'|'amberLight',light:number} | {rule:'speed',speedKmh:number} |
  {rule:'gap',metres:number,seconds:number} | {rule:'signal',fault:SignalFault} | {rule:'kerb'|'miss'|'lane'|'contact'})

export interface KamppiState extends DriveFrame, Vehicle, Indicators {
  world:'kamppi'
  scenarioId:string
  along:number
  fastTicks:number
  signalSince:number
  nextLight:number
  crossedLight?:number
  committed:boolean
  passedFork:boolean
  traffic?:readonly QueueCar[]
  pedestrians?:readonly StationPedestrian[]
  followingTicks?:number
  events:readonly StationEvent[]
}

export { stationPhase }
export function startKamppi(scenarioId=stationId):KamppiState {
  return {...stationPoint(stationStart,stationLane(stationStart)),world:'kamppi',scenarioId,along:stationStart,
    ...(scenarioId===stationQueueId && {traffic:startQueue(),followingTicks:0}),
    ...(scenarioId===stationWalkId && {pedestrians:startStationWalkers()}),
    tick:0,gear:'D',speed:0,steering:0,pedal:0,brake:0,gaze:'forward',signal:'off',cancellationArmed:false,
    outcome:'driving',events:[],eventTick:null,fastTicks:0,signalSince:0,nextLight:0,committed:false,passedFork:false}
}

export function stationFront(car:Vehicle) {
  return Math.max(...[-0.9,0.9].map(x=>stationPosition(bodyPoint(car,x,-2.2)).at))
}

export function stationGap(car:Vehicle,cars:readonly QueueCar[],front=stationFront(car)) {
  const lead=nearestAhead(cars,car)
  if (!lead) return
  const metres=Math.max(0,lead.at-2.2-front)
  return {metres,seconds:car.speed>2 ? metres/car.speed : undefined}
}

export function stepKamppi(prev:KamppiState,input:Input):KamppiState {
  if (prev.outcome!=='driving') return prev
  const car=moveVehicle(prev,input),tick=prev.tick+1
  const lamps=indicators(prev,input.signal,car.steering)
  const signalSince=prev.signal===lamps.signal ? prev.signalSince : tick
  const {at:along,right}=stationPosition(car)
  const fastTicks=Math.abs(car.speed)*3.6>30 ? prev.fastTicks+1 : 0
  let {nextLight,committed,passedFork,events,eventTick}=prev
  let outcome:DriveFrame['outcome']='driving'
  function record(event:StationEvent) {
    events=[...events,event]
    eventTick??=tick
  }
  if (fastTicks===HZ) record({tick,along,rule:'speed',speedKmh:Math.abs(car.speed)*3.6})
  const front=stationFront(car)
  const pedestrians=prev.pedestrians?.map(actor=>{
    const step=advanceStationWalker(actor,tick,front,prev,car)
    const light=actor.site.light
    const seen=(rule:StationWalkEvent['rule'])=>events.some(e=>e.rule===rule && e.light===light)
    if (step.actor.walker.blocked && !seen('blocked')) record({tick,along,light,rule:'blocked'})
    if (step.pass && !seen('nearMiss')) record({tick,along,light,rule:'nearMiss',closePass:step.pass})
    if (step.contact) {
      record({tick,along,light,rule:'pedestrianContact'})
      outcome='collision'
    }
    return step.actor
  })
  const traffic=prev.traffic && advanceQueue(prev.traffic,prev,tick)
  let followingTicks=0
  if (traffic) {
    const gap=stationGap(car,traffic,front)
    // Ignore slow queue creep and brief changes in spacing. Two seconds is the training target.
    if (gap?.seconds!==undefined && gap.seconds<2) {
      followingTicks=(prev.followingTicks ?? 0)+1
      if (followingTicks===HZ && !events.some(e=>e.rule==='gap'))
        record({tick,along,rule:'gap',metres:gap.metres,seconds:gap.seconds})
    }
    if (traffic.some(other=>rapierContact(car,other.x,other.z,'car',other.heading))) {
      record({tick,along,rule:'contact'})
      outcome='collision'
    }
  }
  let crossedLight:number|undefined
  if (nextLight && front<stationLights[nextLight-1].at) {
    nextLight--
    committed=false
  }
  const light=stationLights[nextLight]
  if (light) {
    const phase=stationPhase(nextLight,tick,pedestrians)
    committed=committedOnAmber(phase,stationPhase(nextLight,prev.tick,prev.pedestrians),committed,light.at-stationFront(prev),prev.speed) && car.speed>0
    if (front>=light.at) {
      if (phase==='red' || phase==='red-amber') record({tick,along,rule:'redLight',light:light.id})
      if (phase==='amber' && !committed) record({tick,along,rule:'amberLight',light:light.id})
      crossedLight=nextLight++
      committed=false
    }
  }
  if (outcome==='driving' && !passedFork && along>=stationFork) {
    passedFork=true
    if (right<=0) {
      record({tick,along,rule:'lane'})
      outcome='off-route'
    } else {
      const fault=signalAtTurnStart(lamps.signal,'right',tick-signalSince)
      if (fault) record({tick,along,rule:'signal',fault})
    }
  }
  const outside=[-2.2,2.2].some(z=>[-0.9,0.9].some(x=>{
    const p=stationPosition(bodyPoint(car,x,z))
    return Math.abs(p.right)>1.75+stationLane(p.at)
  }))
  if (outcome==='driving' && outside) {
    record({tick,along,rule:'kerb'})
    outcome='collision'
  } else if (outcome==='driving' && along<3) {
    record({tick,along,rule:'miss'})
    outcome='off-route'
  } else if (outcome==='driving' && along>=stationFinish && Math.cos(car.heading-stationPoint(along).heading)>0.9) outcome='finished'
  return {...prev,...car,...lamps,signalSince,tick,along,fastTicks,nextLight,crossedLight,committed,passedFork,events,
    ...(traffic && {traffic,followingTicks}),
    ...(pedestrians && {pedestrians}),
    eventTick,outcome,gaze:gazeTarget(input)}
}
