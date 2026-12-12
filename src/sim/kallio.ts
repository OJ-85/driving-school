import { approachKerbs, approachPoint, approachWidth, kallioBlock, kallioId, stopZone, streetPosition } from '../content/kallio-approach'
import { pavementContact } from './collisions'
import { gazeTarget } from './observation'
import { bodyPoint, HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export interface KallioState extends DriveFrame, Vehicle, Indicators {
  world:'kallio'
  scenarioId:string
  along:number
  fastTicks:number
  events:readonly {tick:number,rule:'kerb'|'miss'|'speed'}[]
}
const contact = pavementContact(approachKerbs)
export function startKallio():KallioState {
  return {...approachPoint(8,approachWidth/4),world:'kallio',scenarioId:kallioId,tick:0,along:8,fastTicks:0,
    gear:'D',speed:0,steering:0,pedal:0,brake:0,gaze:'forward',signal:'off',cancellationArmed:false,
    outcome:'driving',events:[],eventTick:null}
}
export function stepKallio(prev:KallioState,input:Input):KallioState {
  const car = moveVehicle(prev,input)
  const pos = streetPosition(car), tick = prev.tick+1
  const fastTicks = Math.abs(car.speed)*3.6 > kallioBlock.limit ? prev.fastTicks+1 : 0
  let events = prev.events, outcome:KallioState['outcome'] = 'driving'
  if (fastTicks===HZ && !events.some(e=>e.rule==='speed')) events = [...events,{tick,rule:'speed'}]
  if (contact(car)) { outcome='collision'; events=[...events,{tick,rule:'kerb'}] }
  else if (pos.at>stopZone.end+2.2 || pos.at<=1 || tick>=120*HZ) {
    outcome=tick>=120*HZ ? 'timeout' : 'off-route'; events=[...events,{tick,rule:'miss'}]
  } else if (car.speed===0 && Math.cos(car.heading-pos.heading)>0.9) {
    const inside = [-2.2,2.2].every(z=>[-0.9,0.9].every(x=>{
      const p=streetPosition(bodyPoint(car,x,z))
      return p.at>=stopZone.start && p.at<=stopZone.end && p.right>=0 && p.right<=approachWidth/2
    }))
    if (inside) outcome='finished'
  }
  return {...prev,...car,...indicators(prev,input.signal,car.steering),gaze:gazeTarget(input),along:pos.at,
    tick,fastTicks,events,outcome,eventTick:events[0]?.tick ?? null}
}
