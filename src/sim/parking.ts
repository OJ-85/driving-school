import parking from '../content/parking.json'
import type { LessonLanguage } from '../content/lesson-translations'
import { parkingExtents } from '../content/parking-road'
import { parkingRoads, type FileVariant } from '../content/road-scenarios'
import { pavementContact, roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, bodyPoint, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export { parking }
type Rule = keyof typeof parking.rules
export interface ParkingState extends DriveFrame, Vehicle, Indicators {
  world:'parking'
  scenarioId:string
  beganTurn:boolean
  reversedIntoSpace:boolean
  rearCheckTick:number | null
  disc?:{clockStartMinute:number,stoppedAtTick:number,arrival?:number,shown?:Input['parkingDisc']}
  events:ReadonlyArray<{tick:number,rule:Rule}>
}
const kerbs = new Map(Array.from(parkingRoads,([id,road]) => [id,pavementContact(road.pavements)]))

export function startParking(variant:FileVariant<typeof parking>): ParkingState {
  return {world:'parking',scenarioId:variant.id,...parking.spawn,z:variant.startZ,heading:0,gear:'D',
    steering:0,pedal:0,brake:0,tick:0,gaze:'forward',signal:'off',cancellationArmed:false,beganTurn:false,
    reversedIntoSpace:false,rearCheckTick:null,events:[],eventTick:null,outcome:'driving',
    ...('clockStartMinute' in variant && {disc:{clockStartMinute:variant.clockStartMinute,stoppedAtTick:0}})}
}

export function discClockTime(minute:number,language:LessonLanguage='fi') {
  const day = minute % 1440
  return String(Math.floor(day/60)).padStart(2,'0')+(language==='fi'?'.':':')+String(day%60).padStart(2,'0')
}

export function roundedDiscMinute(arrival:number) { return Math.ceil(arrival/30)*30 % 1440 }

// Some browsers expose a time input as plain text with no valueAsNumber.
export function discInputMinute(value:string):Input['parkingDisc'] {
  const time=value.trim()
  if(!time) return 'none'
  const parts=/^([01]?\d|2[0-3])[:.]([0-5]\d)(?::00(?:\.0+)?)?$/.exec(time)
  if(parts) return Number(parts[1])*60+Number(parts[2])
}

export function rearCheckCurrent(last:number|null,tick:number) {
  return last!==null && tick-last<=parking.triggers.rearCheckSeconds*HZ
}

export function parkingPosition(state:ParkingState) {
  const {target} = parkingRoads.get(state.scenarioId)!
  const {across,along} = parkingExtents(state,target)
  return {inside:across <= target.width/2 && along <= target.length/2,
    aligned:Math.cos(state.heading-target.heading) >= Math.cos(parking.triggers.maxAlignmentDegrees*Math.PI/180)}
}

export function parkingCrosswalkPosition(state:ParkingState) {
  const crossing = parkingRoads.get(state.scenarioId)!.crosswalk
  if (!crossing) return
  const halfLengthZ = 2.2*Math.abs(Math.cos(state.heading)) + 0.9*Math.abs(Math.sin(state.heading))
  const southGap = state.z-halfLengthZ-crossing.nearZ
  const northGap = crossing.farZ-(state.z+halfLengthZ)
  const approach = state.x >= 0 ? southGap : northGap
  const beyond = state.x >= 0 ? northGap : southGap
  if (approach > 0) return {side:'before' as const,distance:approach,tooClose:approach < crossing.clearance-1e-9}
  if (beyond > 0) return {side:'after' as const,distance:beyond,tooClose:false}
  return {side:'on' as const,distance:0,tooClose:false}
}

export function parkingJunctionPosition(state:ParkingState) {
  const {junction,outerEdge} = parkingRoads.get(state.scenarioId)!
  if (!junction) return
  const {across,along} = parkingExtents(state,{x:state.x,z:state.z,heading:0})
  const sideGap = -outerEdge-state.x-across
  const beforeGap = state.z-along-(junction.z+junction.width/2)
  const afterGap = junction.z-junction.width/2-(state.z+along)
  const distance = Math.max(0,sideGap,beforeGap,afterGap)
  const side = distance === 0 ? 'in' : distance === sideGap ? 'side-street' : distance === beforeGap ? 'before' : 'after'
  return {side,distance,tooClose:distance < junction.clearance-1e-9} as const
}

export function parkingSignAt(state:ParkingState) {
  const signs = parkingRoads.get(state.scenarioId)!.signedCurb
  if (!signs) return
  const cos = Math.abs(Math.cos(state.heading)), sin = Math.abs(Math.sin(state.heading))
  if (state.x + 0.9*cos + 2.2*sin <= 0) return
  const halfLengthZ = 2.2*cos + 0.9*sin
  const front = state.z-halfLengthZ, rear = state.z+halfLengthZ
  // When the car spans two signs, the preceding restriction still covers part of it.
  if (front < signs.noStoppingZ && rear > signs.noParkingZ) return 'C37'
  if (front < signs.noParkingZ && rear > signs.parkingPlaceZ) return 'C38'
  if (front < signs.parkingPlaceZ && rear > signs.endZ) return 'E2'
}

// The instructor and the final P selection use the same car footprint.
export function parkingPlacement(state:ParkingState) {
  const road=parkingRoads.get(state.scenarioId)!
  const {inside,aligned}=parkingPosition(state)
  const crossing=parkingCrosswalkPosition(state)
  const junction=parkingJunctionPosition(state)
  const sign=parkingSignAt(state)
  const banned=sign==='C37' || (sign==='C38' && road.signedCurb?.task==='shopping')
  const accepted=inside && aligned && !banned && !junction?.tooClose && !crossing?.tooClose && crossing?.side!=='on' &&
    (!road.reverseEntry || state.reversedIntoSpace)
  return {inside,aligned,crossing,junction,sign,banned,accepted} as const
}

export function stepParking(prev:ParkingState,input:Input): ParkingState {
  if (prev.outcome !== 'driving') return prev
  const road = parkingRoads.get(prev.scenarioId)!, tick = prev.tick+1
  if (prev.disc?.arrival !== undefined) {
    const {arrival} = prev.disc
    const shown = input.parkingDisc
    if (shown === undefined) return {...prev,tick,outcome:tick >= HZ*parking.triggers.timeLimitSeconds ? 'timeout' : 'driving'}
    const rule = shown === 'none' ? 'discMissing' : shown !== arrival && shown !== roundedDiscMinute(arrival) ? 'discTime' : undefined
    return {...prev,tick,disc:{...prev.disc,shown},outcome:rule ? 'off-route' : 'finished',
      events:rule ? [...prev.events,{tick,rule}] : prev.events,eventTick:prev.eventTick ?? (rule ? tick : null)}
  }
  const car = moveVehicle(prev,input), gaze = gazeTarget(input)
  const lights = indicators(prev,input.signal,car.steering)
  const state = {...prev,...car,...lights,tick,gaze}
  if (prev.disc && prev.speed !== 0 && car.speed === 0) state.disc = {...prev.disc,stoppedAtTick:tick}
  function record(rule:Rule) {
    if (!state.events.some(e => e.rule === rule)) state.events = [...state.events,{tick,rule}]
  }
  if (gaze === 'mirror-center' || gaze === 'shoulder-left' || gaze === 'shoulder-right') state.rearCheckTick = tick
  if (car.speed < 0 && prev.speed >= 0 && !rearCheckCurrent(prev.rearCheckTick,tick)) record('rear')
  if (!state.beganTurn && (Math.abs(car.heading) > 0.045 || car.x > parking.spawn.x+0.25)) {
    state.beganTurn = true
    if (prev.signal !== 'right') record('signal')
  }
  // The rear axle must cross the mouth of the target space while travelling backwards.
  const rear = bodyPoint(car,0,1.35), lastRear = bodyPoint(prev,0,1.35)
  const mouth = road.target.x-road.target.width/2
  if (road.reverseEntry) {
    const rearInside = rear.x >= mouth && rear.x <= mouth+road.target.width && Math.abs(rear.z-road.target.z) < road.target.length/2
    state.reversedIntoSpace = rearInside && (prev.reversedIntoSpace || (car.speed < 0 && lastRear.x < mouth))
  }

  if (road.parked.some(p => roadUserContact(car,p.x,p.z,'car',2,p.heading))) {
    record('contact')
    state.outcome = 'collision'
  } else if (kerbs.get(prev.scenarioId)!(car)) {
    record('kerb')
    state.outcome = 'collision'
  } else if (Math.abs(car.z) > Math.max(Math.abs(parking.map.bayNearZ),Math.abs(parking.map.bayFarZ))+8 ||
      (road.junction && car.x < -road.junction.length)) {
    record(road.crosswalk || road.signedCurb || road.junction ? 'curbPosition' : 'route')
    state.outcome = 'off-route'
  } else if (car.gear === 'P') {
    const {inside,aligned,crossing,junction,sign,banned,accepted}=parkingPlacement(state)
    if (banned) record(sign === 'C37' ? 'noStopping' : 'noParking')
    if (crossing?.side === 'on') record('onCrosswalk')
    else if (crossing?.tooClose) record('crosswalkGap')
    if (junction?.tooClose) record(junction.side === 'in' ? 'junctionArea' : 'junctionGap')
    if (!inside && crossing?.side !== 'on' && !banned && !junction?.tooClose) record(crossing || road.signedCurb || junction ? 'curbPosition' : 'position')
    if (inside && !aligned) record(road.signedCurb || junction ? 'curbAlignment' : 'alignment')
    if (inside && road.reverseEntry && !state.reversedIntoSpace) record('reverse')
    state.outcome = accepted ? 'finished' : 'off-route'
    if (state.disc && sign === 'E2' && state.outcome === 'finished') {
      const arrival = (state.disc.clockStartMinute + Math.floor(state.disc.stoppedAtTick/(60*HZ))) % 1440
      state.disc = {...state.disc,arrival}
      state.outcome = 'driving'
    }
  } else if (tick >= HZ*parking.triggers.timeLimitSeconds) state.outcome = 'timeout'
  if (road.signedCurb && state.outcome === 'driving' && prev.speed !== 0 && car.speed === 0 && parkingSignAt(state) === 'C37') record('noStopping')
  state.eventTick = state.events[0]?.tick ?? null
  return state
}
