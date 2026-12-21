import ruralEntry from '../content/rural-entry.json'
import { ruralEntryRoad, type FileVariant } from '../content/road-scenarios'
import { roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, bodyPoint, indicators, moveVehicle, wheelbase, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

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

// The keyboard builds and unwinds lock gradually. A stick responds faster
// and can hold a larger angle as the car picks up speed.
const entryResponse={
  keyboard:{approachSpeed:1.25,startLead:.52,releaseLead:.66,lookAhead:.9,turnTolerance:.04,laneTolerance:.055,unwind:.2},
  direct:{approachSpeed:1.45,startLead:.29,releaseLead:.24,lookAhead:1.3,turnTolerance:.05,laneTolerance:.035,unwind:.45},
}
type Steering=keyof typeof entryResponse

export function ruralEntrySteering(s:RuralEntryState, inputDelaySeconds=0, coaching?:Steering) {
  const response=coaching && entryResponse[coaching]
  const d = s.turn === 'right' ? 1 : -1
  const laneZ = (d === 1 ? ruralEntryRoad.east : ruralEntryRoad.west).start.z
  // Leave time to react to the caption and then build up steering lock.
  // Limit how early we start the arc so the rear stays on the side street.
  const speed=Math.max(0,s.speed)
  const advance=response ? Math.min(speed,2.8)*response.startLead : .22*speed
  const startZ = laneZ+4.65+advance+inputDelaySeconds*speed
  if (s.z > startZ && Math.abs(s.heading) < 0.05) return 0
  const gain=response ? 1/Math.max(4,response.lookAhead*speed) : .17
  const correction = Math.abs(s.heading) > 1.15 ? Math.max(-0.2,Math.min(0.2,(laneZ-s.z)*gain)) : 0
  const desired = d*(Math.PI/2+correction)
  // Avoid cutting the arc short if the learner entered faster than advised.
  const release=s.establishedTick===null && speed>=3.6 && coaching==='keyboard' ? .46 : response?.releaseLead ?? .24
  const tolerance=response ? (speed<3.6 ? response.turnTolerance : response.laneTolerance) : .025
  const predicted = s.heading+release*s.speed*Math.tan(s.steering)/wheelbase
  return predicted > desired+tolerance ? -1 : predicted < desired-tolerance ? 1 : 0
}

// The glance on the entry tick itself is too late. Use the last completed frame.
export function validEntryLook(entry:number,look:number|null) {
  return look!==null && look<entry && entry-look<=HZ*ruralEntry.triggers.observationSeconds
}

// Each exercise has one car per lane. The right turn joins the near lane.
// The left turn must cross it and also leave room for the far-lane car.
export function entryTraffic(s:RuralEntryState) {
  const pending=(d:number)=>s.traffic.some(car=>car.direction===d && car.x*d<=ruralEntryClearanceX)
  if (pending(1)) return 'left'
  if (s.turn==='left' && pending(-1)) return 'right'
}

export function entryCheck(s:RuralEntryState,steering:Steering) {
  // Reserve the remaining approach time so that an earlier glance will
  // still count when the front of the car crosses the edge of Harjuntie.
  const gap=Math.max(0,s.z-ruralEntry.map.mainHalfWidth-2.2)
  const approach=gap/Math.max(entryResponse[steering].approachSpeed,s.speed)
  // A learner who backed up may need another scan closer to the junction.
  const reserve=Math.min(approach,ruralEntry.triggers.observationSeconds-1)
  const arrival=s.tick+Math.max(1,Math.ceil(HZ*reserve))
  if (!validEntryLook(arrival,s.leftTick)) return 'left'
  if (!validEntryLook(arrival,s.rightTick)) return 'right'
}

export function entryPedal(s:RuralEntryState,steering:Steering) {
  const {approachSpeed,unwind}=entryResponse[steering]
  const limit=(s.entered ? ruralEntry.map.mainLimit : ruralEntry.map.approachLimit)/3.6
  if (s.speed>limit) return 'slow'
  if (s.establishedTick===null || Math.abs(s.heading)<1.38 || (s.speed<3 && Math.abs(s.steering)>unwind))
    return s.speed<approachSpeed ? 'gas' : 'coast'
  // Let the car coast between accelerator presses as the limit approaches.
  return s.speed<limit-3 || (s.pedal>.1 && s.speed<limit-1.7) ? 'gas' : 'coast'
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
