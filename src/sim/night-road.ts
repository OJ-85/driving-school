import nightRoad from '../content/night-road.json'
import { gazeTarget } from './observation'
import { followLane, HZ, overlapsRoadUser, type DriveFrame, type Input } from './vehicle'

export { nightRoad }
export type NightVariant = keyof typeof nightRoad.scenarios
export type Species = Exclude<NightVariant, 'meeting'>
export const animalNames = { moose:'Hirvi', deer:'Peura', reindeer:'Poro' } satisfies Record<Species,string>
export interface Wildlife {
  species: Species
  x: number
  z: number
  startedAt: number | null
  clearedAt: number | null
}
const { traffic, triggers } = nightRoad
export interface NightState extends DriveFrame {
  world: 'night-road'
  variant: NightVariant
  pedal: number
  brake: number
  highBeam: boolean
  oncomingZ: number
  walkerZ: number
  animal?: Wildlife
  spottedTick: number | null
  events: { tick:number, rule:keyof typeof nightRoad.rules }[]
}
export function startNight(variant: NightVariant = 'meeting', seed = nightRoad.seed): NightState {
  let animal: Wildlife | undefined
  if (variant !== 'meeting') {
    const {x,z,spread} = nightRoad.scenarios[variant].animal
    const sample = ((Math.imul(seed,1664525) + 1013904223) >>> 0) / 2**32
    animal = {species:variant,x,z:z+(2*sample-1)*spread,startedAt:null,clearedAt:null}
  }
  return { world:'night-road', variant, ...(animal && {animal}), ...nightRoad.spawn, heading:0,
    tick:0, signal:'off', gaze:'forward', pedal:0, brake:0, highBeam:true,
    oncomingZ:traffic.oncoming.z, walkerZ:traffic.walker.z, spottedTick:null,
    events:[], eventTick:null, outcome:'driving' }
}
function stepAnimal(animal: Wildlife, frame: NightState, input: Input): NightState {
  const {tick} = frame
  const path = nightRoad.scenarios[animal.species].animal
  const ahead = frame.z-animal.z
  const startedAt = animal.startedAt ?? (ahead <= path.triggerDistance || tick >= 8*HZ ? tick : null)
  const direction = Math.sign(path.endX-path.x)
  const x = startedAt === null ? animal.x : path.x + direction*Math.min(Math.abs(path.endX-path.x), (tick-startedAt+1)*path.speed/HZ)
  const clearedAt = animal.clearedAt ?? ((x-frame.x)*direction > path.halfLength+0.9 ? tick : null)
  const contact = overlapsRoadUser(frame,x,animal.z,path.halfLength,path.halfWidth)
  const canSee = frame.gaze === 'forward' && ahead >= 3 && ahead <= (frame.highBeam ? triggers.highSight : triggers.dippedSight) &&
    Math.abs(x-frame.x) <= ahead*0.65
  const spottedTick = frame.spottedTick ?? (input.spotHazard && canSee ? tick : null)
  let events = frame.events
  if (contact) events = [...events,{tick,rule:'animalContact'}]
  if (spottedTick === null && (ahead <= 0 || contact) && !events.some(e => e.rule === 'animalMissed')) events = [...events,{tick,rule:'animalMissed'}]
  return {...frame, animal:{...animal,x,startedAt,clearedAt},spottedTick,events,eventTick:events[0]?.tick ?? null,
    outcome:contact ? 'collision' : frame.outcome}
}

export function stepNight(s: NightState, input: Input): NightState {
  if (s.outcome !== 'driving') return s
  const motion = followLane(s,input)
  const tick = s.tick+1, gaze = gazeTarget(input)
  const highBeam = input.highBeam ?? s.highBeam
  const outcome = motion.z <= triggers.finishZ ? 'finished' : tick >= triggers.timeLimitSeconds*HZ ? 'timeout' : 'driving'
  if (s.animal) return stepAnimal(s.animal,{...s,...motion,tick,gaze,highBeam,outcome},input)
  const oncomingZ = traffic.oncoming.z + tick*traffic.oncoming.speed/HZ
  const walkerZ = traffic.walker.z + tick*traffic.walker.speed/HZ
  const gap = motion.z - oncomingZ
  const ahead = motion.z - walkerZ
  const range = highBeam ? triggers.highSight : triggers.dippedSight
  // Only accept a sighting while the walker is ahead, in the beam and within the forward view.
  const sighted = input.spotHazard && gaze === 'forward' && ahead >= 3 && ahead <= range
  const spottedTick = s.spottedTick ?? (sighted ? tick : null)
  let events = s.events
  function record(rule: keyof typeof nightRoad.rules) {
    if (!events.some(event => event.rule === rule)) events = [...events,{tick,rule}]
  }
  if (highBeam && gap > 0 && gap <= triggers.glareDistance) record('glare')
  if (spottedTick === null && ahead <= 0) record('missed')
  return { ...s, ...motion, tick, gaze, highBeam, oncomingZ, walkerZ, spottedTick, events,
    eventTick:events[0]?.tick ?? null, outcome }
}
