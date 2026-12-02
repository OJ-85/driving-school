import routeVoice from '../content/route-voice.json'
import type { Recording } from './replay'
import { crossingEncounter, walkingPedestrian } from './crossing'
import { roadPose, route, streetIndex } from './exam-road'
import { nearChildren, schoolZone } from './school-zone'
import { gazeTarget } from './observation'
import { HZ, followLane, type DriveFrame, type Gear, type Input } from './vehicle'
import { course, startPractice, stepPractice, type PracticeState } from './practice'

export type RouteRule = 'limit' | 'children' | 'contact' | 'yield' | 'stop'
interface RoadFrame extends DriveFrame {
  world: 'exam-road'
  distance: number
  pedal: number
  brake: number
  crossing: number
  walkerX: number
  walkSpeed: number
  schoolTicks: number
  stopsMade: readonly number[]
  events: { tick: number, rule: RouteRule, at: number }[]
}
export type RouteState = RoadFrame & ({ parking: null } | { parking: PracticeState, gear: Gear })

// The training yard uses local coordinates. Its approach points along the final street.
export const depotOrigin = route.finish + course.stopBay.z
export function startRoad(seed: number): RouteState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  return { world: 'exam-road', ...roadPose(0, 1.8), distance: 0, speed: 0, tick: 0,
    pedal: 0, brake: 0, signal: 'off', gaze: 'forward', outcome: 'driving', eventTick: null,
    parking: null, crossing: 0, walkerX: walkingPedestrian.x, walkSpeed: walkingPedestrian.speed + sample * walkingPedestrian.speedSpread,
    schoolTicks: 0, stopsMade: [], events: [] }
}

export type VoiceCue = keyof typeof routeVoice
const streetCues: readonly VoiceCue[] = ['start','lehmustie','koulukatu','puistotie','rantatie','varikkokatu']

export function routeVoiceCue(s: RouteState): VoiceCue | undefined {
  if (s.parking) return 'parking'
  if (route.finish - s.distance < 100) return 'arrival'
  if (s.distance < 100) return 'start'
  const next = streetIndex(s.distance + 2.2) + 1
  if (route.streets[next] && route.streets[next].at - s.distance < 180) return streetCues[next]
}

export function roadCue(s: RouteState) {
  const cue = routeVoiceCue(s)
  if (cue === 'parking') return routeVoice[cue]
  const end = route.finish - s.distance
  if (cue === 'arrival') return routeVoice[cue] + ' Ruudun keskelle ' + Math.max(0, Math.ceil(end)) + ' m.'
  const next = route.streets[streetIndex(s.distance + 2.2) + 1]
  const instruction = cue ? routeVoice[cue] : next ? 'Seuraavana ' + next.name + '.' : 'Jatka varikolle.'
  return instruction + ' Varikolle ' + (end / 1000).toLocaleString('fi', { maximumFractionDigits: 1 }) + ' km.'
}

export function stepRoad(s: RouteState, input: Input, version: Recording['version'] = 3): RouteState {
  if (s.outcome !== 'driving') return s
  if (s.parking) {
    const parking = stepPractice(s.parking, input, version === 1 ? 1 : 2)
    const distance = depotOrigin - parking.z
    const pose = roadPose(distance, 1.8 + parking.x)
    const tick = s.tick + 1
    return { ...s, ...pose, distance, heading: pose.heading + parking.heading, tick, parking, gear: parking.gear,
      speed: parking.speed, gaze: parking.gaze, signal: parking.signal, outcome: parking.outcome,
      eventTick: s.eventTick ?? (parking.eventTick !== null ? tick : null) }
  }
  const motion = followLane({ ...s, z: -s.distance }, input)
  const distance = -motion.z, front = distance + 2.2, tick = s.tick + 1
  const street = route.streets[streetIndex(front)]
  let events = s.events
  function record(rule: RouteRule, at: number) {
    if (!events.some(event => event.rule === rule && event.at === at))
      events = [...events, { tick, rule, at }]
  }
  if (motion.speed * 3.6 > street.limit) record('limit', street.at)
  const schoolZ = schoolZone.map.gateZ + route.schoolGate - distance
  if (nearChildren(schoolZ) && motion.speed * 3.6 > schoolZone.triggers.cautionSpeed) record('children', route.schoolGate)

  let crossing = s.crossing, walkerX = s.walkerX
  const location = route.crosswalks[crossing]
  let contact = false
  if (location !== undefined && distance >= location - 32) {
    const encounter = crossingEncounter(distance - location, 1.8, walkerX, s.walkSpeed, version === 3)
    walkerX = encounter.walkerX
    contact = encounter.contact
    if (encounter.obstructsWalker) record('yield', location)
    if (contact) record('contact', location)
    if (distance > location + 40) { crossing++; walkerX = walkingPedestrian.x }
  }
  let stopsMade = s.stopsMade
  for (const line of route.stopLines) {
    if (stopsMade.includes(line)) continue
    if (motion.speed === 0 && front >= line - 2 && front <= line) stopsMade = [...stopsMade, line]
    if (s.distance + 2.2 <= line && front > line) record('stop', line)
  }

  const stopTolerance = course.stopBay.length / 2 - 2.2
  const next: RouteState = {
    ...s, ...roadPose(distance, 1.8), distance, speed: motion.speed, pedal: motion.pedal, brake: motion.brake,
    gaze: gazeTarget(input), signal: input.signal ?? s.signal, tick, events, stopsMade, eventTick: events[0]?.tick ?? null,
    crossing, walkerX, schoolTicks: s.schoolTicks + Number(Math.abs(distance - route.schoolGate) < 70),
    outcome: contact ? 'collision' : distance > route.finish + stopTolerance ? 'off-route'
      : tick >= 40 * 60 * HZ ? 'timeout' : 'driving',
  }
  if (next.outcome === 'driving' && motion.speed === 0 && Math.abs(distance - route.finish) <= stopTolerance) {
    const parking = startPractice('reverse')
    parking.z = depotOrigin - distance
    parking.gear = 'D'
    return { ...next, parking, gear: parking.gear }
  }
  return next
}
