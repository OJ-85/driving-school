import nightRoad from '../content/night-road.json'
import { gazeTarget } from './observation'
import { followLane, HZ, type DriveFrame, type Input } from './vehicle'

export { nightRoad }
export type NightVariant = keyof typeof nightRoad.scenarios
const { traffic, triggers } = nightRoad
export interface NightState extends DriveFrame {
  world: 'night-road'
  variant: NightVariant
  pedal: number
  brake: number
  highBeam: boolean
  oncomingZ: number
  walkerZ: number
  spottedTick: number | null
  events: { tick:number, rule:keyof typeof nightRoad.rules }[]
}
export function startNight(variant: NightVariant = 'meeting'): NightState {
  return { world:'night-road', variant, ...nightRoad.spawn, heading:0,
    tick:0, signal:'off', gaze:'forward', pedal:0, brake:0, highBeam:true,
    oncomingZ:traffic.oncoming.z, walkerZ:traffic.walker.z, spottedTick:null,
    events:[], eventTick:null, outcome:'driving' }
}
export function stepNight(s: NightState, input: Input): NightState {
  if (s.outcome !== 'driving') return s
  const motion = followLane(s,input)
  const tick = s.tick+1, gaze = gazeTarget(input)
  const highBeam = input.highBeam ?? s.highBeam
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
    eventTick:events[0]?.tick ?? null, outcome:motion.z <= triggers.finishZ ? 'finished' :
      tick >= triggers.timeLimitSeconds*HZ ? 'timeout' : 'driving' }
}
