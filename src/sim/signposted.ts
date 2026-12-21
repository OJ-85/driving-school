import signposted from '../content/signposted.json'
import { ruralCueText } from '../content/rural-cue-text'
import type { LessonLanguage } from '../content/lesson-translations'
import detour from '../content/detour.json'
import { pavementContact } from './collisions'
import { detourRoad, signedRoadFor, type FileVariant } from '../content/road-scenarios'
import { gazeTarget, isCheck, turnCheck, type Check, type TurnCheck } from './observation'
import { HZ, bodyPoint, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export {signposted,detour}
const hitsClosure = pavementContact([detourRoad.closure!])
type Rule=keyof typeof signposted.rules | 'closed'
const signRange=50
export const signedTurnWindow=12
export interface SignpostedState extends DriveFrame,Vehicle,Indicators {
  world:'signposted'
  scenarioId:string
  detour?:true
  destination:string
  checks?:Partial<Record<Check,number>>
  turning?:boolean
  decisions:ReadonlyArray<{board:number,to:string,tick:number}>
  overLimitTicks:number
  events:ReadonlyArray<{tick:number,rule:Rule}>
}
export function startSignposted(v:FileVariant<typeof signposted>, diversion=false):SignpostedState {
  return {...(diversion ? detour.spawn : signposted.spawn),...(diversion ? {detour:true as const} : {}),world:'signposted',scenarioId:v.id,destination:v.destination,tick:0,heading:0,gear:'D',
    steering:0,pedal:0,brake:0,signal:'off',cancellationArmed:false,gaze:'forward',decisions:[],overLimitTicks:0,events:[],eventTick:null,outcome:'driving'}
}
export function currentSignedStreet(s:SignpostedState) {
  const signpostedRoad=signedRoadFor(s)
  const last=s.decisions.at(-1)
  return last ? signpostedRoad.outgoing.get(signpostedRoad.boards[last.board].incoming.to.id)!.get(last.to)!.street :
    signpostedRoad.boards[0].incoming.street
}
export function missedRouteSign(s:SignpostedState) {
  const error=s.events.find(e=>e.rule==='direction' || e.rule==='closed')
  if (!error) return
  // The barrier can stop the car before an exit has been recorded at this junction.
  const index=s.decisions.find(d=>d.tick===error.tick)?.board ?? s.decisions.length
  const board=signedRoadFor(s).boards[index]
  const exit=board?.choices.find(c=>c.destinations.includes(s.destination))
  if (exit) return {number:index+1,direction:exit.direction}
}
type Board=ReturnType<typeof signedRoadFor>['boards'][number]
export function signedChecks(s:SignpostedState,side:'left'|'right') {
  const seen:Partial<Record<TurnCheck,{gaze:Check,tick:number}>>={}
  for(const [gaze,tick] of Object.entries(s.checks ?? {})) {
    if (!isCheck(gaze)) continue
    const kind=turnCheck(side,gaze)
    if(kind && tick>(seen[kind]?.tick ?? -1)) seen[kind]={gaze,tick}
  }
  return seen
}
export function signDistance(car:Pick<Vehicle,'x'|'z'>,board:Board) {
  return (board.x-car.x)*board.incoming.dx+(board.z-car.z)*board.incoming.dz
}

// The replay uses the same turn window and heading threshold as grading.
export function signedTurn(car:Pick<Vehicle,'heading'|'x'|'z'>,board:Board|undefined) {
  const sin=Math.sin(car.heading), cos=Math.cos(car.heading)
  const turn=board ? -board.incoming.dz*sin-board.incoming.dx*cos : sin
  const pastTurn=Math.abs(turn)>0.95
  const approach=board ? (board.incoming.to.x-car.x)*board.incoming.dx+(board.incoming.to.z-car.z)*board.incoming.dz : Infinity
  const signal=Math.abs(approach)<signedTurnWindow && Math.abs(turn)>0.18 && !pastTurn
    ? turn<0 ? 'left' as const : 'right' as const
    : undefined
  return {sin,cos,pastTurn,approach,signal}
}
export function signedDriveCue(s:SignpostedState, language: LessonLanguage = 'fi') {
  const copy = ruralCueText[language]
  const board=signedRoadFor(s).boards[s.decisions.length]
  const target = copy.destination(s.destination) + ' '
  if (!board) return target + copy.continueRoad
  const distance=signDistance(s,board)
  if (distance>signRange) return target + copy.followSigns
  if (s.detour) {
    const exit=board.choices.find(c=>c.destinations.includes(s.destination))!
    return target + copy.detour + ': ' + s.destination + ' ' + copy.directions[exit.direction] + '.'
  }
  const choices = board.choices.map(c => c.destinations.join(copy.and) + ' ' + copy.directions[c.direction])
  return target + copy.board + ': ' + choices.join(' · ') + '.'
}
export function stepSignposted(prev:SignpostedState,input:Input):SignpostedState {
  if(prev.outcome!=='driving') return prev
  const car=moveVehicle(prev,input,7.2,24,8), tick=prev.tick+1
  const signpostedRoad=signedRoadFor(prev)
  const triggers=prev.detour ? detour.triggers : signposted.triggers
  const board=signpostedRoad.boards[prev.decisions.length]
  const {sin,cos,pastTurn,approach,signal}=signedTurn(car,board)
  const betweenTurns=prev.detour && prev.decisions.length>0 && approach>signedTurnWindow
  const lights=indicators(prev,input.signal,car.steering,pastTurn || betweenTurns)
  let {events,decisions}=prev
  let outcome:SignpostedState['outcome']='driving'
  function record(rule:Rule) {
    if (!events.some(e=>e.rule===rule)) events=[...events,{tick,rule}]
  }
  if (board) {
    const node=board.incoming.to, dx=car.x-node.x, dz=car.z-node.z
    const lateral=dz*board.incoming.dx-dx*board.incoming.dz
    if (approach>signedTurnWindow && lateral<0 && board.incoming.dx*sin-board.incoming.dz*cos>0.7) record('lane')
    if (signal && prev.signal!==signal) record('signal')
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
  if(prev.detour && hitsClosure(car)) {record('closed');outcome='collision'}
  else if(offRoad) {record('edge');outcome='off-route'}
  if(outcome==='driving' && decisions.length===signpostedRoad.boards.length) {
    const last=decisions[decisions.length-1], node=signpostedRoad.boards[last.board].incoming.to
    const lane=signpostedRoad.outgoing.get(node.id)!.get(last.to)!
    const lateral=(car.z-lane.start.z)*lane.dx-(car.x-lane.start.x)*lane.dz
    if (lateral < -lane.width/2) record('lane')
    if((car.x-node.x)*lane.dx+(car.z-node.z)*lane.dz>=triggers.finishDistance) outcome='finished'
  }
  if(outcome==='driving' && tick>=HZ*triggers.timeLimitSeconds) outcome='timeout'
  // Only a new gaze while this sign is available counts. Freeze the evidence
  // before the first graded turn frame, including when a check starts on that tick.
  const gaze=gazeTarget(input)
  const approaching=board && decisions===prev.decisions
  const turning=!!approaching && (!!prev.turning || !!signal)
  let checks=approaching ? prev.checks : undefined
  if (approaching && !turning && gaze!==prev.gaze && isCheck(gaze) && signDistance(car,board)<=signRange)
    checks={...checks,[gaze]:tick}
  return {...prev,...car,...lights,events,decisions,tick,outcome,overLimitTicks,gaze,checks,turning,eventTick:events[0]?.tick??null}
}
