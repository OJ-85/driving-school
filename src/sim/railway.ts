import railway from '../content/railway.json'
import type { FileVariant } from '../content/scenario-file'
import { roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export { railway }
export interface RailwayState extends DriveFrame, Vehicle, Indicators {
  world:'railway'
  scenarioId:string
  train?:{x:number, direction:number, speed:number}
  leftTick:number | null
  rightTick:number | null
  events:ReadonlyArray<{tick:number,rule:keyof typeof railway.rules}>
}
export const {trainBody} = railway
const {map,triggers} = railway

export function trainPhase(train: RailwayState['train']) {
  if (!train) return 'clear'
  const along = train.direction*train.x
  if (along+trainBody.y < -map.halfWidth) return 'approach'
  return along-trainBody.y > map.halfWidth ? 'clear' : 'on-road'
}

export function startRailway(seed:number, variant:FileVariant<typeof railway>):RailwayState {
  const actor = variant.traffic[0], direction = seed % 2 === 0 ? -1 : 1
  const spread = ((Math.imul(seed,1664525)+1013904223) >>> 0)/2**32
  return {world:'railway',scenarioId:variant.id,...railway.spawn,heading:0,gear:'D',steering:0,pedal:0,brake:0,
    ...(actor && {train:{direction,speed:actor.speed,x:-direction*(actor.frontDistance+spread*actor.spread+trainBody.y)}}),
    tick:0,signal:'off',cancellationArmed:false,gaze:'forward',leftTick:null,rightTick:null,events:[],eventTick:null,outcome:'driving'}
}

function extents(heading:number) {
  const sin = Math.abs(Math.sin(heading)), cos = Math.abs(Math.cos(heading))
  return {halfX:0.9*cos+2.2*sin,halfZ:2.2*cos+0.9*sin}
}
export function stepRailway(prev:RailwayState,input:Input):RailwayState {
  if (prev.outcome !== 'driving') return prev
  const car = moveVehicle(prev,input,7.2,map.limit/3.6), tick = prev.tick+1, gaze = gazeTarget(input)
  const {halfX,halfZ} = extents(car.heading)
  const train = prev.train && {...prev.train,x:prev.train.x+prev.train.direction*prev.train.speed/HZ}
  const frontZ = car.z-halfZ, rearZ = car.z+halfZ
  const before = frontZ > map.deckHalfWidth
  const onDeck = !before && rearZ >= -map.deckHalfWidth
  const canCheck = before && frontZ <= triggers.observationDistance
  const leftTick = canCheck && gaze === 'left' ? tick : prev.leftTick
  const rightTick = canCheck && gaze === 'right' ? tick : prev.rightTick
  let events = prev.events, outcome:RailwayState['outcome'] = 'driving'
  function record(rule:keyof typeof railway.rules) {
    if (!events.some(e => e.rule === rule)) events = [...events,{tick,rule}]
  }
  if (onDeck && prev.z-extents(prev.heading).halfZ > map.deckHalfWidth) {
    if (trainPhase(train) !== 'clear') record('yield')
    if (leftTick === null || rightTick === null || tick-Math.min(leftTick,rightTick) > triggers.observationSeconds*HZ) record('look')
  }
  if (car.x < 0) record('lane')
  if (onDeck && car.speed === 0) record('stopped')
  if (train && roadUserContact(car,train.x,0,'train',2,Math.PI/2)) {record('contact'); outcome='collision'}
  else if (Math.abs(car.x)+halfX > map.halfWidth || car.z > railway.spawn.z+5) {record('edge'); outcome='off-route'}
  else if (rearZ <= triggers.finishZ) outcome='finished'
  else if (tick >= triggers.timeLimitSeconds*HZ) outcome='timeout'
  return {...prev,...car,...indicators(prev,input.signal,car.steering),...(train && {train}),tick,gaze,leftTick,rightTick,events,eventTick:events[0]?.tick ?? null,outcome}
}

export function railwayCue(s:RailwayState) {
  if (s.z > railway.triggers.observationDistance+2.2) return 'Edessä puomiton tasoristeys. Sovita lähestymisnopeus näkyvyyteen.'
  if (s.z < -map.deckHalfWidth-2.2) return 'Koko auto on ylittänyt radan. Jatka Ratatietä maalille.'
  return 'Katso radan suuntaan vasemmalle ja oikealle. Odota ennen rataa, jos juna lähestyy. Ylitä vapaa rata viivyttelemättä.'
}
