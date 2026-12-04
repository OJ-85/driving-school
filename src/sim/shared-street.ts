import sharedStreet from '../content/shared-street.json'
import type {FileVariant} from '../content/scenario-file'
import {rapierContact} from './collisions'
import {gazeTarget} from './observation'
import {bodyPoint,HZ,indicators,moveVehicle,type DriveFrame,type Indicators,type Input,type Vehicle} from './vehicle'

export {sharedStreet}
type Rule=keyof typeof sharedStreet.rules
type LimitSign='C32'|'E24'|'E26'
export type StreetDesignation='E24'|'E26'|'E28'
export const endSign={E24:'E25',E26:'E27',E28:'E29'} as const
const {map,triggers}=sharedStreet
export interface SharedStreetState extends DriveFrame,Vehicle,Indicators {
  world:'shared-street'
  scenarioId:string
  name:string
  sign:StreetDesignation
  actorX:number
  actorZ:number
  cruise:number
  actorSpeed:number
  waiting:boolean
  startedAt:number|null
  enteredAt:number|null
  paceRule:'pace'|'cycleGap'|'cyclePace'|null
  paceTicks:number
  events:{tick:number,rule:Rule,limitSign?:LimitSign}[]
}

export function startSharedStreet(seed:number,v:FileVariant<typeof sharedStreet>):SharedStreetState {
  const sign=v.sign
  if(sign!=='E24' && sign!=='E26' && sign!=='E28') throw Error('Tuntematon katutyyppi.')
  const [actor]=v.traffic
  const cruise=actor.speed+actor.speedSpread*((Math.imul(seed,1664525)+1013904223)>>>0)/2**32
  return {world:'shared-street',scenarioId:v.id,sign,name:v.name,...sharedStreet.spawn,heading:0,gear:'D',
    steering:0,pedal:0,brake:0,signal:'off',cancellationArmed:false,tick:0,gaze:'forward',outcome:'driving',
    actorX:actor.x,actorZ:actor.z,cruise,actorSpeed:0,waiting:false,enteredAt:null,startedAt:null,paceRule:null,paceTicks:0,events:[],eventTick:null}
}
export function sharedStreetZone(s:Pick<SharedStreetState,'x'|'z'|'heading'>) {
  const nose=bodyPoint(s,0,-2.2).z
  return nose>map.entryZ ? 'approach' : nose>=map.exitZ ? 'inside' : 'beyond'
}
export function sharedStreetLimit(s:SharedStreetState) {
  return sharedStreetZone(s)==='inside' && s.sign!=='E28' ? 20 : map.approachLimit
}
export function sharedStreetCue(s:SharedStreetState) {
  if(sharedStreetZone(s)==='approach') return s.sign==='E28' ? 'Pyöräkatu alkaa. Sovita vauhti edellä ajavan pyöräilijän mukaan.' : 'Hidasta ennen merkkiä. Sovita nopeus jalankulun mukaiseksi.'
  if(s.sign==='E26' && s.z+2.2<map.exitZ) return 'Olet portin sisäpuolella. Pysäytä auto pihaan.'
  if(s.sign!=='E26' && sharedStreetZone(s)==='beyond') return 'Kadun erityissäännöt päättyivät. Jatka merkin jälkeistä katua.'
  if(s.sign==='E28') return 'Seuraa pyöräilijän vauhtia. Jätä tilaa ennen pollareita ja niiden jälkeen.'
  if(s.startedAt===null) return 'Jalankulkija kadun oikeassa reunassa. Varaudu antamaan tilaa ja sovita vauhti kävelyyn.'
  if(s.actorX> -1 && s.z>s.actorZ-2.2) return 'Jalankulkija ylittää kadun. Hidasta kävelyvauhtiin ja anna hänelle esteetön kulku.'
  return s.sign==='E26' ? 'Aja suoraan portista pihaan. Pysäytä auto kokonaan portin jälkeen.' : 'Jatka pihakadun päättymismerkin ohi.'
}

// The walking street turns west at the gate. Only the straight driveway leads to the property.
export function sharedStreetSurface(sign:StreetDesignation,x:number,z:number) {
  if(z>sharedStreet.spawn.z+15) return false
  if(sign!=='E26') return Math.abs(x)<=map.halfWidth
  if(z>=map.exitZ && Math.abs(x)<=map.halfWidth) return true
  if(Math.abs(z-map.exitZ)<=map.halfWidth && x<0) return true
  return z>=map.yardEndZ && z<map.exitZ && Math.abs(x)<=map.gateHalfWidth
}
export function stepSharedStreet(s:SharedStreetState,input:Input):SharedStreetState {
  if(s.outcome!=='driving') return s
  const car=moveVehicle(s,input,7.2,12),tick=s.tick+1
  const corners=[-.9,.9].flatMap(x=>[-2.2,2.2].map(z=>bodyPoint(car,x,z)))
  const zone=sharedStreetZone(car), bicycle=s.sign==='E28'
  const startedAt=s.startedAt??(car.z-2.2<s.actorZ+(bicycle?18:triggers.walkStartDistance) ? tick:null)
  const enteredAt=s.enteredAt??(zone==='inside'?tick:null)
  let actorX=s.actorX,actorZ=s.actorZ,actorSpeed=0,waiting=false
  let events=s.events
  function record(rule:Rule,limitSign?:LimitSign) {
    if(!events.some(e=>e.rule===rule)) events=[...events,{tick,rule,...(limitSign && {limitSign})}]
  }
  if(startedAt!==null && bicycle){
    const target=actorZ<=triggers.cycleSlowZ && actorZ>triggers.cycleResumeZ ? s.cruise*.48 : s.cruise
    actorSpeed=Math.max(s.actorSpeed-1.6/HZ,Math.min(target,s.actorSpeed+1.25/HZ))
    actorZ-=actorSpeed/HZ
  }else if(startedAt!==null && actorX> -map.halfWidth-.6){
    const nextX=Math.max(-map.halfWidth-.6,actorX-s.cruise/HZ)
    // The walker stops short of an obstructing car, but cannot avoid a car driven into their side.
    waiting=actorX>=car.x+1.15 && rapierContact(car,nextX-.48,actorZ,'pedestrian')
    if(waiting) record('blocked')
    else {actorSpeed=(actorX-nextX)*HZ; actorX=nextX}
  }
  const inZone=zone==='inside'
  const kmh=Math.abs(car.speed)*3.6
  const limitSign=inZone && s.sign!=='E28' ? s.sign : 'C32'
  if(kmh>(limitSign==='C32' ? map.approachLimit : 20)) record('limit',limitSign)
  const following=bicycle && Math.abs(car.x-actorX)<1.9 && car.z>=actorZ && car.z-actorZ-3.1<Math.abs(car.speed)*1.3
  const beside=bicycle && Math.abs(car.z-actorZ)<3.1 && Math.abs(car.x-actorX)<2 && car.speed>actorSpeed
  const tooFast=!bicycle && Math.abs(car.speed)>s.cruise+triggers.walkingPaceMargin
  const closingOnBike=bicycle && car.z>=actorZ && Math.hypot(car.x-actorX,car.z-actorZ)<12 && car.speed>actorSpeed+1
  const paceRule=!inZone ? null : tooFast ? 'pace' : following||beside ? 'cycleGap' : closingOnBike ? 'cyclePace' : null
  const paceTicks=paceRule===null ? 0 : paceRule===s.paceRule ? s.paceTicks+1 : 1
  if(paceRule && paceTicks>=HZ/3) record(paceRule)
  let outcome:DriveFrame['outcome']='driving'
  if(rapierContact(car,actorX,actorZ,bicycle?'bicycle':'pedestrian')) {record('touch');outcome='collision'}
  else if(s.sign==='E26' && car.x< -map.halfWidth && Math.abs(car.z-map.exitZ)<=map.halfWidth){record('through');outcome='off-route'}
  else if(corners.some(p=>!sharedStreetSurface(s.sign,p.x,p.z))){record('route');outcome='off-route'}
  else if(s.sign==='E26' ? car.speed===0 && corners.every(p=>p.z<map.exitZ) : car.z<=triggers.finishZ && car.speed>0 && Math.cos(car.heading)>.8) outcome='finished'
  else if(tick>=triggers.timeLimitSeconds*HZ) outcome='timeout'
  return {...s,...car,...indicators(s,input.signal,car.steering,false),gaze:gazeTarget(input),tick,actorX,actorZ,actorSpeed,
    waiting,enteredAt,startedAt,paceRule,paceTicks,outcome,events,eventTick:events[0]?.tick??null}
}
