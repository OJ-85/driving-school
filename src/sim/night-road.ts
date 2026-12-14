import type { AuthoredNight } from '../content/authored-night'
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
  authoredMotion?: {speed:number, triggerDistance:number}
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
  meetingTraffic?: typeof traffic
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

export function startAuthoredNight(draft: AuthoredNight, seed: number): NightState {
  const state = {...startNight(draft.template,seed),speed:draft.carKmh/3.6}
  if (draft.template === 'meeting') {
    const oncoming = {...traffic.oncoming,z:state.z-draft.oncomingDistanceM,speed:draft.oncomingKmh/3.6}
    const walker = {...traffic.walker,z:state.z-draft.walkerDistanceM,speed:draft.walkerSpeed}
    return {...state,meetingTraffic:{oncoming,walker},oncomingZ:oncoming.z,walkerZ:walker.z}
  }
  return {...state,animal:{species:draft.template,x:nightRoad.scenarios[draft.template].animal.x,
    z:state.z-draft.animalDistanceM,startedAt:null,clearedAt:null,
    authoredMotion:{speed:draft.animalSpeed,triggerDistance:draft.triggerDistanceM}}}
}

// Exercise distances in metres from the car centre. Only the animal can
// move laterally outside the field of view in these lane-following drives.
export const nightNear=3
export const nightSlope=.65
export function nightRange(highBeam:boolean) {
  return highBeam ? triggers.highSight : triggers.dippedSight
}

export function nightSight(frame:Pick<NightState,'x'|'z'|'gaze'|'highBeam'>,targetZ:number,animalX?:number) {
  const ahead=frame.z-targetZ
  if(ahead<=0) return 'passed'
  if(ahead<nightNear) return 'near'
  if(ahead>nightRange(frame.highBeam)) return 'far'
  if(animalX!==undefined && Math.abs(animalX-frame.x)>ahead*nightSlope) return 'outside'
  return frame.gaze==='forward' ? 'visible' : 'away'
}

export function inGlareZone(gap:number) {
  return gap>0 && gap<=triggers.glareDistance
}

function stepAnimal(animal: Wildlife, frame: NightState, input: Input): NightState {
  const {tick} = frame
  const path = nightRoad.scenarios[animal.species].animal
  const ahead = frame.z-animal.z
  const motion = animal.authoredMotion ?? path
  const shouldStart = ahead <= motion.triggerDistance || (!animal.authoredMotion && tick >= 8*HZ)
  const startedAt = animal.startedAt ?? (shouldStart ? tick : null)
  const direction = Math.sign(path.endX-path.x)
  const x = startedAt === null ? animal.x : path.x + direction*Math.min(Math.abs(path.endX-path.x), (tick-startedAt+1)*motion.speed/HZ)
  const clearedAt = animal.clearedAt ?? ((x-frame.x)*direction > path.halfLength+0.9 ? tick : null)
  const contact = overlapsRoadUser(frame,x,animal.z,path.halfLength,path.halfWidth)
  const canSee = nightSight(frame,animal.z,x)==='visible'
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
  const {oncoming,walker} = s.meetingTraffic ?? traffic
  const oncomingZ = oncoming.z + tick*oncoming.speed/HZ
  const walkerZ = walker.z + tick*walker.speed/HZ
  const gap = motion.z - oncomingZ
  const ahead = motion.z - walkerZ
  const sighted = input.spotHazard && nightSight({x:s.x,z:motion.z,gaze,highBeam},walkerZ)==='visible'
  const spottedTick = s.spottedTick ?? (sighted ? tick : null)
  let events = s.events
  function record(rule: keyof typeof nightRoad.rules) {
    if (!events.some(event => event.rule === rule)) events = [...events,{tick,rule}]
  }
  if (highBeam && inGlareZone(gap)) record('glare')
  if (spottedTick === null && ahead <= 0) record('missed')
  return { ...s, ...motion, tick, gaze, highBeam, oncomingZ, walkerZ, spottedTick, events,
    eventTick:events[0]?.tick ?? null, outcome }
}
