import parking from '../content/parking.json'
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
  events:ReadonlyArray<{tick:number,rule:Rule}>
}
const kerbs = new Map(Array.from(parkingRoads,([id,road]) => [id,pavementContact(road.pavements)]))

export function startParking(variant:FileVariant<typeof parking>): ParkingState {
  return {world:'parking',scenarioId:variant.id,...parking.spawn,z:variant.startZ,heading:0,gear:'D',
    steering:0,pedal:0,brake:0,tick:0,gaze:'forward',signal:'off',cancellationArmed:false,beganTurn:false,
    reversedIntoSpace:false,rearCheckTick:null,events:[],eventTick:null,outcome:'driving'}
}

export function parkingPosition(state:ParkingState) {
  const {target} = parkingRoads.get(state.scenarioId)!
  const {across,along} = parkingExtents(state,target)
  return {inside:across <= target.width/2 && along <= target.length/2,
    aligned:Math.cos(state.heading-target.heading) >= Math.cos(parking.triggers.maxAlignmentDegrees*Math.PI/180)}
}

export function stepParking(prev:ParkingState,input:Input): ParkingState {
  if (prev.outcome !== 'driving') return prev
  const road = parkingRoads.get(prev.scenarioId)!, tick = prev.tick+1
  const car = moveVehicle(prev,input), gaze = gazeTarget(input)
  const lights = indicators(prev,input.signal,car.steering)
  const state = {...prev,...car,...lights,tick,gaze}
  function record(rule:Rule) {
    if (!state.events.some(e => e.rule === rule)) state.events = [...state.events,{tick,rule}]
  }
  if (gaze === 'mirror-center' || gaze === 'shoulder-left' || gaze === 'shoulder-right') state.rearCheckTick = tick
  if (car.speed < 0 && prev.speed >= 0 && (prev.rearCheckTick === null || tick-prev.rearCheckTick > 5*HZ)) record('rear')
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
  } else if (Math.abs(car.z) > Math.max(Math.abs(parking.map.bayNearZ),Math.abs(parking.map.bayFarZ))+8) {
    record('route')
    state.outcome = 'off-route'
  } else if (car.gear === 'P') {
    const {inside,aligned} = parkingPosition(state)
    if (!inside) record('position')
    else if (!aligned) record('alignment')
    if (inside && road.reverseEntry && !state.reversedIntoSpace) record('reverse')
    state.outcome = inside && aligned && (!road.reverseEntry || state.reversedIntoSpace) ? 'finished' : 'off-route'
  } else if (tick >= HZ*parking.triggers.timeLimitSeconds) state.outcome = 'timeout'
  state.eventTick = state.events[0]?.tick ?? null
  return state
}
