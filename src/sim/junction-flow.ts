import type { Lane } from '../content/road-network'
import { HZ } from './vehicle'

export type TrafficDensity = 'quiet' | 'busy'
export type JunctionTraffic = TrafficDensity | 'scripted'
export const densityNames = {quiet:'Rauhallinen',busy:'Vilkas'} as const
export function isTrafficDensity(value: unknown): value is TrafficDensity {
  return value === 'quiet' || value === 'busy'
}
export function isJunctionTraffic(value: unknown): value is JunctionTraffic {
  return value === 'scripted' || isTrafficDensity(value)
}

export interface CrossCar {
  ambulance?: true
  x: number
  z: number
  speed: number
  cruiseSpeed: number
  laneFrom: string
  direction: -1 | 1
  yielding: boolean
  following: boolean
  yieldingAtSign?: boolean
  amberCommitted?: boolean
  id?: number
  slot?: number
}

interface Entry {
  from: string
  direction: -1 | 1
  z: number
  speed: number
  centerZ: number
  entryX: number
  exitX: number
  nextTick: number
}

interface Flow {
  density: TrafficDensity
  seed: number
  nextId: number
  entries: Entry[]
}

function interval(density: TrafficDensity, seed: number, sequence: number) {
  // Mix the sequence into the seed so adjacent cars have different, repeatable gaps.
  let bits = Math.imul(seed ^ sequence, 0x45d9f3b)
  bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b)
  const fraction = ((bits ^ (bits >>> 16)) >>> 0) / 2**32
  return Math.round(HZ * (density === 'busy' ? 3.5 + 2.5*fraction : 12 + 6*fraction))
}

function insert(cars: CrossCar[], entry: Entry, x: number, id: number) {
  let slot = 0
  while (cars.some(car => car.slot === slot)) slot++
  cars.push({id,slot,x,z:entry.z,laneFrom:entry.from,direction:entry.direction,speed:entry.speed,
    cruiseSpeed:entry.speed,yielding:false,following:false})
}

export function startFlow(authored: CrossCar[], lanes: Lane[], outgoing: Map<string, Map<string,Lane>>,
  playerZ: number, density: TrafficDensity, seed: number) {
  const cars: CrossCar[] = []
  const entries: Entry[] = []
  let nextId = 0
  for (const lane of lanes) {
    const queue = authored.filter(car => car.laneFrom === lane.from.id).sort((a,b) => (b.x-a.x)*lane.dx)
    if (!queue.length) continue
    const lead = queue[0]
    const exit = Array.from(outgoing.get(lane.to.id)!.values()).find(other => other.dx === lane.dx)!
    const entry: Entry = {from:lane.from.id,direction:lead.direction,z:lead.z,speed:lead.cruiseSpeed,
      centerZ:lane.to.z,entryX:lane.start.x + 3*lane.dx,exitX:exit.end.x,nextTick:interval(density,seed,entries.length)}
    entries.push(entry)
    const initial = density === 'quiet' ? [lead] : queue
    for (const car of initial) cars.push({...car,id:nextId++,slot:cars.length})
    if (density === 'busy' && Math.abs(playerZ-entry.centerZ) <= 55) {
      const x = initial[initial.length-1].x - entry.direction*24
      if ((x-entry.entryX)*entry.direction >= 0) insert(cars,entry,x,nextId++)
    }
  }
  return {traffic:cars,flow:{density,seed,nextId,entries}}
}

export function advanceFlow(flow: Flow, moved: CrossCar[], playerZ: number, tick: number) {
  const traffic = moved.filter(car => {
    const entry = flow.entries.find(e => e.from === car.laneFrom)!
    return (car.x-entry.exitX)*car.direction <= 2.2
  })
  let nextId = flow.nextId
  const entries = flow.entries.map((entry,i) => {
    if (tick < entry.nextTick || playerZ < entry.centerZ-6 || playerZ > entry.centerZ+55) return entry
    const clearance = 4.4 + Math.max(5,2*entry.speed)
    if (traffic.some(car => car.laneFrom === entry.from && Math.abs(car.x-entry.entryX) < clearance)) return entry
    insert(traffic,entry,entry.entryX,nextId++)
    return {...entry,nextTick:tick+interval(flow.density,flow.seed,nextId*flow.entries.length+i)}
  })
  return {traffic,flow:{...flow,nextId,entries}}
}
