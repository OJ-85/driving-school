import { stationFinish, stationFork, stationId, stationLane, stationLights, stationPoint, stationPosition, stationStart } from '../content/kamppi-station'
import { gazeTarget } from './observation'
import { committedOnAmber, junctionLights } from './traffic-lights'
import { signalAtTurnStart, type SignalFault } from './turn-signal'
import { bodyPoint, HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

type StationEvent={tick:number,along:number} & (
  {rule:'redLight'|'amberLight',light:number} | {rule:'speed',speedKmh:number} |
  {rule:'signal',fault:SignalFault} | {rule:'kerb'|'miss'|'lane'})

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
  events:readonly StationEvent[]
}

// Training offsets, not a live Helsinki signal plan.
export function stationPhase(index:number,tick:number) {
  return junctionLights(tick,[2,20,14][index]).player
}
export function startKamppi():KamppiState {
  return {...stationPoint(stationStart,stationLane(stationStart)),world:'kamppi',scenarioId:stationId,along:stationStart,
    tick:0,gear:'D',speed:0,steering:0,pedal:0,brake:0,gaze:'forward',signal:'off',cancellationArmed:false,
    outcome:'driving',events:[],eventTick:null,fastTicks:0,signalSince:0,nextLight:0,committed:false,passedFork:false}
}

export function stationFront(car:Vehicle) {
  return Math.max(...[-0.9,0.9].map(x=>stationPosition(bodyPoint(car,x,-2.2)).at))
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
  let crossedLight:number|undefined
  if (nextLight && front<stationLights[nextLight-1].at) {
    nextLight--
    committed=false
  }
  const light=stationLights[nextLight]
  if (light) {
    const phase=stationPhase(nextLight,tick)
    committed=committedOnAmber(phase,stationPhase(nextLight,prev.tick),committed,light.at-stationFront(prev),prev.speed) && car.speed>0
    if (front>=light.at) {
      if (phase==='red' || phase==='red-amber') record({tick,along,rule:'redLight',light:light.id})
      if (phase==='amber' && !committed) record({tick,along,rule:'amberLight',light:light.id})
      crossedLight=nextLight++
      committed=false
    }
  }
  if (!passedFork && along>=stationFork) {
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
  } else if (along<3) {
    record({tick,along,rule:'miss'})
    outcome='off-route'
  } else if (along>=stationFinish && Math.cos(car.heading-stationPoint(along).heading)>0.9) outcome='finished'
  return {...prev,...car,...lamps,signalSince,tick,along,fastTicks,nextLight,crossedLight,committed,passedFork,events,
    eventTick,outcome,gaze:gazeTarget(input)}
}
