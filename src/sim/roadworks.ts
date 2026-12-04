import roadworks from '../content/roadworks.json'
import type { FileVariant } from '../content/scenario-file'
import { pavementContact, rapierContact, roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, indicators, moveVehicle, steerToLane, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export { roadworks }
const {map,triggers} = roadworks
export const closedLane = {x:map.halfWidth/2,z:(map.nearZ+map.farZ)/2,width:map.halfWidth,length:map.nearZ-map.farZ,heading:0}
const insideWorks = pavementContact([closedLane])
export interface RoadworksState extends DriveFrame, Vehicle, Indicators {
  world:'roadworks'
  scenarioId:string
  oncomingZ:number
  oncomingSpeed:number
  clearedTick:number|null
  released:boolean
  events:ReadonlyArray<{tick:number,rule:keyof typeof roadworks.rules}>
}
export function startRoadworks(seed:number,variant:FileVariant<typeof roadworks>):RoadworksState {
  const [actor] = variant.traffic
  const spread = ((Math.imul(seed,1664525)+1013904223) >>> 0)/2**32
  return {world:'roadworks',scenarioId:variant.id,...roadworks.spawn,heading:0,gear:'D',steering:0,pedal:0,brake:0,
    oncomingZ:actor.z-spread*actor.spread,oncomingSpeed:actor.speed,clearedTick:null,released:false,
    signal:'off',cancellationArmed:false,gaze:'forward',tick:0,eventTick:null,events:[],outcome:'driving'}
}

function frontZ(car:Pick<Vehicle,'z'|'heading'>) {
  return car.z-2.2*Math.abs(Math.cos(car.heading))-0.9*Math.abs(Math.sin(car.heading))
}
export function controllerX(released:boolean) {
  return map.halfWidth+(released ? 0.90 : -0.22)
}
export function workLimit(car:Pick<Vehicle,'z'|'heading'>) {
  const z = frontZ(car)
  return z <= map.limitZ && z > map.restoreZ ? map.workLimit : map.limit
}
export function workSteering(s:RoadworksState) {
  const passing = s.released && s.z <= map.controllerZ+1 && s.z >= map.farZ-4
  return steerToLane(s,(passing ? -1 : 1)*map.halfWidth/2)
}
export function stepRoadworks(prev:RoadworksState,input:Input):RoadworksState {
  if (prev.outcome !== 'driving') return prev
  const car = moveVehicle(prev,input,7.2,map.limit/3.6), tick = prev.tick+1
  const oncomingZ = prev.oncomingZ+prev.oncomingSpeed/HZ
  const clearedTick = prev.clearedTick ?? (oncomingZ-2.2 > map.controllerZ ? tick : null)
  const released = clearedTick !== null && tick-clearedTick >= triggers.releaseDelaySeconds*HZ
  let events = prev.events, outcome:RoadworksState['outcome'] = 'driving'
  function record(rule:keyof typeof roadworks.rules) {
    if (!events.some(e => e.rule === rule)) events = [...events,{tick,rule}]
  }
  if (!released && frontZ(car) <= map.controllerZ) record('stop')
  if (car.speed*3.6 > workLimit(car)) record('limit')
  const halfX = 0.9*Math.abs(Math.cos(car.heading))+2.2*Math.abs(Math.sin(car.heading))
  const settled = prev.signal === 'left' ? car.x <= -halfX : car.x >= halfX
  const lights = indicators(prev,input.signal,car.steering,settled)
  if ((prev.x > 0 && car.x <= 0 && lights.signal !== 'left') ||
      (prev.x <= 0 && car.x > 0 && lights.signal !== 'right')) record('signal')
  if (car.x < 0 && (!released || car.z > map.controllerZ+2.2 || car.z < map.restoreZ)) record('lane')
  if (roadUserContact(car,-map.halfWidth/2,oncomingZ,'car',2)) {record('contact'); outcome='collision'}
  else if (rapierContact(car,controllerX(released),map.controllerZ,'pedestrian')) {record('worker'); outcome='collision'}
  else if (insideWorks(car)) {record('closed'); outcome='collision'}
  else if (Math.abs(car.x)+halfX > map.halfWidth || car.z > roadworks.spawn.z+5 ||
    (car.z <= triggers.finishZ && car.x < halfX)) {record('edge'); outcome='off-route'}
  else if (car.z <= triggers.finishZ) outcome='finished'
  else if (tick >= triggers.timeLimitSeconds*HZ) outcome='timeout'
  return {...prev,...car,...lights,tick,gaze:gazeTarget(input),oncomingZ,clearedTick,released,
    events,outcome,eventTick:events[0]?.tick ?? null}
}
export function roadworksCue(s:RoadworksState) {
  if (!s.released) return s.z > map.controllerZ+27 ? 'Edessä tietyö ja 30 km/h:n rajoitus. Seuraa ohjaajan merkkiä.'
    : 'Ohjaaja näyttää pysäytysmerkkiä. Odota oikealla ennen ohjaajaa.'
  const steer = workSteering(s)
  const guide = steer < 0 ? 'Ohjaa vasemmalle.' : steer > 0 ? 'Ohjaa oikealle.' : 'Vapauta ohjaus.'
  if (s.z >= map.farZ-4) return guide + (s.x > 0
    ? ' Ajolupa. Tarkista liikenne ja näytä vasenta vilkkua ennen työalueen sivuuttamista.'
    : ' Jatka avointa kaistaa työalueen ohi.')
  return guide + (s.x < 0 ? ' Näytä oikeaa vilkkua ennen paluuta omalle kaistalle.' : ' Jatka omalla kaistalla.')
}
