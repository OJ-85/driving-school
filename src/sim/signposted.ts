import signposted from '../content/signposted.json'
import { signpostedRoad, type FileVariant } from '../content/road-scenarios'
import { gazeTarget } from './observation'
import { HZ, bodyPoint, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export {signposted}
type Rule=keyof typeof signposted.rules
export interface SignpostedState extends DriveFrame,Vehicle,Indicators {
  world:'signposted'
  scenarioId:string
  destination:string
  decisions:ReadonlyArray<{board:number,to:string,tick:number}>
  overLimitTicks:number
  events:ReadonlyArray<{tick:number,rule:Rule}>
}
export function startSignposted(v:FileVariant<typeof signposted>):SignpostedState {
  return {...signposted.spawn,world:'signposted',scenarioId:v.id,destination:v.destination,tick:0,heading:0,gear:'D',
    steering:0,pedal:0,brake:0,signal:'off',cancellationArmed:false,gaze:'forward',decisions:[],overLimitTicks:0,events:[],eventTick:null,outcome:'driving'}
}
export function currentSignedStreet(s:SignpostedState) {
  const last=s.decisions.at(-1)
  return last ? signpostedRoad.outgoing.get(signpostedRoad.boards[last.board].incoming.to.id)!.get(last.to)!.street :
    signpostedRoad.boards[0].incoming.street
}
export function signedDriveCue(s:SignpostedState) {
  const board=signpostedRoad.boards[s.decisions.length]
  const target='Määränpääsi on '+s.destination+'.'
  if (!board) return target+' Jatka valitsemallasi tiellä.'
  if (s.z>board.z+50) return target+' Seuraa tien opasteita.'
  return target+' Suunnistustaulu: '+board.choices.map(c=>c.destinations.join(' ja ')+' '+c.direction).join(' · ')+'.'
}
export function stepSignposted(prev:SignpostedState,input:Input):SignpostedState {
  if(prev.outcome!=='driving') return prev
  const car=moveVehicle(prev,input,7.2,24,8), tick=prev.tick+1
  const board=signpostedRoad.boards[prev.decisions.length]
  const pastTurn=Math.abs(Math.sin(car.heading))>0.95
  const lights=indicators(prev,input.signal,car.steering,pastTurn)
  let {events,decisions}=prev
  let outcome:SignpostedState['outcome']='driving'
  function record(rule:Rule) {
    if (!events.some(e=>e.rule===rule)) events=[...events,{tick,rule}]
  }
  const sin=Math.sin(car.heading), cos=Math.cos(car.heading)
  if (board) {
    const node=board.incoming.to, dx=car.x-node.x, dz=car.z-node.z
    if (dz>12 && dx < 0 && cos>0.7) record('lane')
    if (Math.abs(dz)<12 && Math.abs(sin)>0.18 && !pastTurn && prev.signal!==(sin<0?'left':'right')) record('signal')
    for (const choice of board.choices) {
      const {lane}=choice, distance=dx*lane.dx+dz*lane.dz, lateral=dz*lane.dx-dx*lane.dz
      if (distance<10 || Math.abs(lateral)>lane.street.width/2 || lane.dx*sin-lane.dz*cos<0.7) continue
      decisions=[...decisions,{board:prev.decisions.length,to:lane.to.id,tick}]
      if (!choice.destinations.includes(prev.destination)) {record('direction');outcome='off-route'}
      if (lateral<0) record('lane')
      break
    }
  }
  const offRoad=[-0.9,0.9].some(x=>[-2.2,2.2].some(z=>{
    const point=bodyPoint(car,x,z)
    return !signpostedRoad.segments.some(seg=>{
      const dx=point.x-seg.from.x, dz=point.z-seg.from.z, along=dx*seg.dx+dz*seg.dz
      return along>=0 && along<=seg.length && Math.abs(dz*seg.dx-dx*seg.dz)<=seg.street.width/2
    })
  }))
  const overLimitTicks=car.speed*3.6>currentSignedStreet(prev).limit ? prev.overLimitTicks+1 : 0
  if(overLimitTicks>=HZ) record('speed')
  if(offRoad) {record('edge');outcome='off-route'}
  if(outcome==='driving' && decisions.length===signpostedRoad.boards.length) {
    const last=decisions[decisions.length-1], node=signpostedRoad.boards[last.board].incoming.to
    const lane=signpostedRoad.outgoing.get(node.id)!.get(last.to)!
    const lateral=(car.z-lane.start.z)*lane.dx-(car.x-lane.start.x)*lane.dz
    if (lateral < -lane.width/2) record('lane')
    if((car.x-node.x)*lane.dx+(car.z-node.z)*lane.dz>=signposted.triggers.finishDistance) outcome='finished'
  }
  if(outcome==='driving' && tick>=HZ*signposted.triggers.timeLimitSeconds) outcome='timeout'
  return {...prev,...car,...lights,events,decisions,tick,outcome,overLimitTicks,gaze:gazeTarget(input),eventTick:events[0]?.tick??null}
}
