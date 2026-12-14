import ruralEntry from '../content/rural-entry.json'
import { ruralEntryRoad, type FileVariant } from '../content/road-scenarios'
import { roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, bodyPoint, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

export { ruralEntry }
// The rear of a 4.4 m car has passed the edge of Myllytie at this distance from its centreline.
export const ruralEntryClearanceX = ruralEntry.map.sideHalfWidth+2.2
type Rule = keyof typeof ruralEntry.rules
interface MainRoadCar {x:number,z:number,direction:number,speed:number,cruise:number,braking:boolean}
export interface RuralEntryState extends DriveFrame, Vehicle, Indicators {
  world:'rural-entry'
  scenarioId:string
  turn:'left'|'right'
  leftTick:number|null
  rightTick:number|null
  entered:boolean
  establishedTick:number|null
  overLimitTicks:number
  traffic:MainRoadCar[]
  events:ReadonlyArray<{tick:number,rule:Rule}>
}

export function startRuralEntry(seed:number,variant:FileVariant<typeof ruralEntry>):RuralEntryState {
  let random = seed >>> 0
  const traffic = variant.traffic.map(car => {
    random = (Math.imul(random,1664525)+1013904223) >>> 0
    const lane = car.direction === 1 ? ruralEntryRoad.east : ruralEntryRoad.west
    return {x:car.x-car.direction*car.spread*random/2**32,z:lane.start.z,direction:car.direction,speed:car.speed,cruise:car.speed,braking:false}
  })
  return {world:'rural-entry',scenarioId:variant.id,...ruralEntry.spawn,heading:0,turn:variant.turn === 'left' ? 'left' : 'right',
    tick:0,gear:'D',steering:0,pedal:0,brake:0,signal:'off',cancellationArmed:false,leftTick:null,rightTick:null,
    entered:false,establishedTick:null,overLimitTicks:0,traffic,gaze:'forward',events:[],eventTick:null,outcome:'driving'}
}

export function ruralEntrySteering(s:RuralEntryState, inputDelaySeconds=0) {
  const d = s.turn === 'right' ? 1 : -1
  const laneZ = (d === 1 ? ruralEntryRoad.east : ruralEntryRoad.west).start.z
  const startZ = laneZ+4.65+(0.22+inputDelaySeconds)*Math.max(0,s.speed)
  if (s.z > startZ && Math.abs(s.heading) < 0.05) return 0
  const correction = Math.abs(s.heading) > 1.15 ? Math.max(-0.2,Math.min(0.2,(laneZ-s.z)*0.17)) : 0
  const desired = d*(Math.PI/2+correction)
  const predicted = s.heading+0.24*s.speed*Math.tan(s.steering)/2.65
  return predicted > desired+0.025 ? -1 : predicted < desired-0.025 ? 1 : 0
}

// The glance on the entry tick itself is too late. Use the last completed frame.
export function validEntryLook(entry:number,look:number|null) {
  return look!==null && look<entry && entry-look<=HZ*ruralEntry.triggers.observationSeconds
}

export function stepRuralEntry(prev:RuralEntryState,input:Input):RuralEntryState {
  if (prev.outcome !== 'driving') return prev
  const {map,triggers} = ruralEntry, tick = prev.tick+1
  const car = moveVehicle(prev,input,7.2,27,8), gaze = gazeTarget(input)
  const d = prev.turn === 'right' ? 1 : -1
  const cos = Math.cos(car.heading), sin = Math.sin(car.heading)
  const halfX = 0.9*Math.abs(cos)+2.2*Math.abs(sin), halfZ = 2.2*Math.abs(cos)+0.9*Math.abs(sin)
  const established = d*car.x > ruralEntryClearanceX && d*sin > 0.9
  const establishedTick = prev.establishedTick ?? (established ? tick : null)
  const lights = indicators(prev,input.signal,car.steering,established)
  const leftTick = gaze === 'left' ? tick : prev.leftTick, rightTick = gaze === 'right' ? tick : prev.rightTick
  const entered = car.z-halfZ <= map.mainHalfWidth
  let events = prev.events
  function record(rule:Rule) {
    if (!events.some(e=>e.rule===rule)) events = [...events,{tick,rule}]
  }
  if (entered && !prev.entered) {
    if (!validEntryLook(tick,prev.leftTick) || !validEntryLook(tick,prev.rightTick)) record('look')
    if (prev.signal !== prev.turn || lights.signal !== prev.turn) record('signal')
  }

  if (entered && establishedTick === null && lights.signal !== prev.turn) record('signal')

  let outcome:RuralEntryState['outcome'] = 'driving'
  const traffic = prev.traffic.map(actor => {
    const gap = (car.x-actor.x)*actor.direction-halfX-2.2
    const closing = actor.speed-car.speed*sin*actor.direction
    const occupied = Math.abs(car.z-actor.z) <= halfZ+0.9
    const braking = occupied && gap >= 0 && closing > 0 && gap < 2+closing*0.8+closing*closing/9
    const speed = braking ? Math.max(0,actor.speed-4.5/HZ) : Math.min(actor.cruise,actor.speed+1.5/HZ)
    const x = actor.x+actor.direction*speed/HZ
    if (braking && (establishedTick === null || tick-establishedTick <= 5*HZ)) record('yield')
    if (roadUserContact(car,x,actor.z,'car',2,actor.direction*Math.PI/2)) {record('contact'); outcome='collision'}
    return {...actor,x,speed,braking}
  }).filter(actor => Math.abs(actor.x) < map.mainReach-2.2)
  const limit = entered ? map.mainLimit : map.approachLimit
  const overLimitTicks = car.speed*3.6 > limit ? prev.overLimitTicks+1 : 0
  if (overLimitTicks >= HZ) record('speed')
  const corners = [-0.9,0.9].flatMap(x=>[-2.2,2.2].map(z=>bodyPoint(car,x,z)))
  const offRoad = corners.some(p=> p.z < -map.mainHalfWidth || p.z > map.approachLength ||
    (p.z > map.mainHalfWidth && Math.abs(p.x) > map.sideHalfWidth))
  const wrongLane = d*car.x < -ruralEntryClearanceX || (Math.abs(car.x)>map.sideHalfWidth+4 && d*car.z-halfZ < 0)
  if (outcome === 'driving') {
    if (offRoad || wrongLane) {record('route'); outcome='off-route'}
    else if (d*car.x >= triggers.finishDistance && established) outcome='finished'
    else if (tick >= HZ*triggers.timeLimitSeconds) outcome='timeout'
  }
  return {...prev,...car,...lights,tick,gaze,entered,leftTick,rightTick,establishedTick,overLimitTicks,traffic,events,
    eventTick:events[0]?.tick ?? null,outcome}
}
