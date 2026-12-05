import { freeDestinations, freeDriveId, freeLanes, freeRoad, freeText, freeTurn } from '../content/free-driving'
import type { LessonLanguage } from '../content/lesson-translations'
import { gazeTarget } from './observation'
import { bodyPoint, HZ, indicators, moveVehicle, type DriveFrame, type Indicators, type Input, type Vehicle } from './vehicle'

type Rule = 'edge' | 'speed' | 'lane'
export interface FreeDriveState extends Vehicle, DriveFrame, Indicators {
  world:'free-drive'
  scenarioId:string
  destination:number
  lane:number
  arrived:boolean
  distance:number
  speeding:number
  wrongLane:number
  events:ReadonlyArray<{tick:number,rule:Rule,street:string}>
}
export function startFreeDrive(destination:number):FreeDriveState {
  if (!Number.isInteger(destination) || destination < 0 || destination >= freeDestinations.length) throw Error('Unknown free driving destination')
  const lane = freeLanes.findIndex(lane => lane.from.id === 'south' && lane.to.id === 'square')
  return {world:'free-drive',scenarioId:freeDriveId,destination,lane,arrived:false,x:2.5,z:68,heading:0,gear:'D',
    speed:0,pedal:0,brake:0,steering:0,signal:'off',cancellationArmed:false,gaze:'forward',distance:0,events:[],
    speeding:0,wrongLane:0,tick:0,eventTick:null,outcome:'driving'}
}

function occupiedLane(car:Vehicle, previous:number) {
  let best = previous, error = Infinity
  const dx = Math.sin(car.heading), dz = -Math.cos(car.heading)
  for (const [i,lane] of freeLanes.entries()) {
    const x = car.x-lane.from.x, z = car.z-lane.from.z, along = x*lane.dx + z*lane.dz
    // Keep the approach through the junction until the car emerges on the chosen street.
    if (along < 6 || along > lane.length-6 || lane.dx*dx+lane.dz*dz < 0.62) continue
    const across = Math.abs(z*lane.dx-x*lane.dz)
    if (across <= lane.street.width/2 && across < error) { error=across; best=i }
  }
  return best
}
function onRoad(point:{x:number,z:number}) {
  if (freeRoad.crossings.some(c => Math.abs(point.x-c.x)<=c.width/2 && Math.abs(point.z-c.z)<=c.length/2)) return true
  return freeRoad.segments.some(seg => {
    const x=point.x-seg.from.x, z=point.z-seg.from.z, along=x*seg.dx+z*seg.dz
    return along>=0 && along<=seg.length && Math.abs(z*seg.dx-x*seg.dz)<=seg.street.width/2
  })
}
export function stepFreeDrive(prev:FreeDriveState,input:Input):FreeDriveState {
  if (prev.outcome !== 'driving') return prev
  const car = moveVehicle(prev,input,7.2,20,8), tick=prev.tick+1
  const lane = occupiedLane(car,prev.lane), current = freeLanes[lane]
  const x = car.x-current.from.x, z = car.z-current.from.z
  const along = x*current.dx + z*current.dz
  const speeding = Math.abs(car.speed)*3.6 > current.street.limit ? prev.speeding+1 : 0
  const wrongLane = car.speed > 0.5 && along>7 && along<current.length-7 && z*current.dx-x*current.dz < -0.5 ? prev.wrongLane+1 : 0
  let events = prev.events
  function report(rule:Rule) { events=[...events,{tick,rule,street:current.street.name}] }
  if (speeding === HZ) report('speed')
  if (wrongLane === HZ) report('lane')
  let outcome:FreeDriveState['outcome'] = input.cabin === 'finish' ? 'finished' : 'driving'
  if ([-0.9,0.9].some(x => [-2.2,2.2].some(z => !onRoad(bodyPoint(car,x,z))))) { report('edge'); outcome='off-route' }
  const target = freeDestinations[prev.destination]
  const node = target && freeRoad.nodes.get(target)
  const arrived = prev.arrived || !!node && Math.hypot(car.x-node.x,car.z-node.z)<9
  return {...prev,...car,...indicators(prev,input.signal,car.steering),lane,arrived,tick,events,speeding,wrongLane,outcome,
    distance:prev.distance+Math.hypot(car.x-prev.x,car.z-prev.z),eventTick:events[0]?.tick??null,gaze:gazeTarget(input)}
}
export function freeCue(state:FreeDriveState,language:LessonLanguage) {
  const copy = freeText[language], lane = freeLanes[state.lane]
  const street = copy.road+' · '+lane.street.name+' · '+lane.street.limit+' km/h'
  if (!state.destination) return street
  const destination = copy.places[state.destination]
  if (state.arrived) return copy.arrived+' · '+destination+' · '+street
  const next = freeTurn(state.lane,state.destination)
  const metres = Math.max(0,Math.round((lane.to.x-state.x)*lane.dx+(lane.to.z-state.z)*lane.dz))
  const cross = next ? lane.dx*next.dz-lane.dz*next.dx : 0
  const turn = cross>0.5 ? copy.right : cross< -0.5 ? copy.left : copy.ahead
  return destination+' · '+metres+' m · '+turn+' · '+(next?.street.name??lane.street.name)
}
