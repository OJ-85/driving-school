import { startExit } from './vehicle-exit'
import { examRoadText } from '../content/exam-road-text'
import type { LessonLanguage } from '../content/lesson-translations'
import type { Recording } from './replay'
import { examFile, examVariants, isVoiceCue, type ExamVariant, type VoiceCue } from '../content/exam-scenarios'
import { activeExam } from '../content/road-scenarios'
import { crossingClosePass, crossingEncounter } from './crossing'
import type { ClosePass } from './collisions'
import { roadPose, route, streetIndex } from './exam-road'
import { exceedsSchoolSpeed, nearChildren } from './school-zone'
import { gazeTarget } from './observation'
import { HZ, followLane, type DriveFrame, type Gear, type Input } from './vehicle'
import { course, startPractice, stepPractice, type PracticeState } from './practice'

export type RouteRule = 'limit' | 'children' | 'contact' | 'nearMiss' | 'yield' | 'stop'
interface RoadFrame extends DriveFrame {
  world: 'exam-road'
  distance: number
  pedal: number
  brake: number
  variant: ExamVariant
  walkers: ReadonlyArray<{ at: number, startX: number, x: number, speed: number, waitingForCar: boolean }>
  schoolTicks: number
  stopsMade: readonly number[]
  events: { tick: number, rule: RouteRule, at: number, closePass?: ClosePass, speed?:number, limit?:number }[]
}
export type RouteState = RoadFrame & ({ parking: null } | { parking: PracticeState, gear: Gear })

// The training yard uses local coordinates. Its approach points along the final street.
export const depotOrigin = route.finish + course.stopBay.z
export const depotX = examFile.spawn.x - course.stopBay.x
const { spawn, triggers } = examFile

export function startRoad(seed = examFile.seed, variant: ExamVariant = activeExam): RouteState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const distance = -spawn.z || 0
  const walkers = examVariants[variant].traffic.pedestrians.map(p => ({ at: route.crosswalkAt.get(p.crosswalk)!, startX: p.x, x: p.x, waitingForCar: false, speed: p.speed + sample * p.speedSpread }))
  return { world: 'exam-road', variant, ...roadPose(distance, spawn.x), distance, speed: spawn.speed, tick: 0,
    pedal: 0, brake: 0, signal: 'off', gaze: 'forward', outcome: 'driving', eventTick: null,
    parking: null, walkers,
    schoolTicks: 0, stopsMade: [], events: [] }
}

export type { VoiceCue }

export function routeVoiceCue(s: RouteState): VoiceCue | undefined {
  if (s.parking?.exit) return undefined
  if (s.parking) return 'parking'
  if (route.finish - s.distance < 100) return 'arrival'
  const street = s.distance < 100 ? route.streets[0] : route.streets[streetIndex(s.distance + 2.2) + 1]
  if (street && street.at - s.distance < 180 && isVoiceCue(street.cue)) return street.cue
}

export function visibleOncoming(s: RouteState) {
  const cars = []
  for (const stream of examVariants[s.variant].traffic.oncoming) {
    const origin = stream.firstAt - s.tick * stream.speed / HZ
    const from = Math.max(-80, s.distance - 320), to = Math.min(route.finish - 65, s.distance + 320)
    const offset = ((origin - from) % stream.spacing + stream.spacing) % stream.spacing
    for (let at = from + offset; at <= to; at += stream.spacing) cars.push({ ...roadPose(at, stream.x), at, lateral: stream.x, speed: stream.speed })
  }
  return cars
}

export function roadCue(s: RouteState, language:LessonLanguage = 'fi') {
  const copy = examRoadText[language], routeVoice = copy.voice
  if(s.parking?.exit) return copy.exit
  const cue = routeVoiceCue(s)
  if (cue === 'parking') return routeVoice[cue]
  const end = route.finish - s.distance
  if (cue === 'arrival') return routeVoice[cue]+' '+copy.bay+' '+Math.max(0, Math.ceil(end))+' m.'
  const next = route.streets[streetIndex(s.distance + 2.2) + 1]
  const instruction = cue ? routeVoice[cue] : next ? copy.next+' '+next.name+'.' : copy.proceed
  return instruction+' '+copy.depot+' '+(end/1000).toLocaleString(language,{maximumFractionDigits:1})+' km.'
}

export function stepRoad(s: RouteState, input: Input, version: Recording['version'] = 12): RouteState {
  if (s.outcome !== 'driving') return s
  if (s.parking) {
    let parking = stepPractice(s.parking, input, version === 1 ? 1 : 2)
    if(version>=12 && parking.outcome==='finished' && !parking.exit) {
      parking={...parking,outcome:'driving',exit:startExit(s.tick,parking.tick,input.parkingBrake)}
    }
    const distance = depotOrigin - parking.z
    const pose = roadPose(distance, depotX + parking.x)
    const tick = s.tick + 1
    return { ...s, ...pose, distance, heading: pose.heading + parking.heading, tick, parking, gear: parking.gear,
      speed: parking.speed, gaze: parking.gaze, signal: parking.signal, outcome: parking.outcome,
      eventTick: s.eventTick ?? (parking.eventTick !== null ? tick : null) }
  }
  const motion = followLane({ ...s, z: -s.distance }, input)
  const distance = -motion.z, front = distance + 2.2, tick = s.tick + 1
  const street = route.streets[streetIndex(front)]
  let events = s.events
  function record(rule: RouteRule, at: number, closePass?: ClosePass) {
    if (events.some(event => event.rule === rule && event.at === at)) return
    const reading=rule==='limit' || rule==='children' ? {speed:motion.speed,limit:street.limit} : {}
    events = [...events, { tick, rule, at, ...reading, ...(closePass && {closePass}) }]
  }
  if (exceedsSchoolSpeed(motion.speed,street.limit)) record('limit', street.at)
  const traffic = examVariants[s.variant].traffic
  if (nearChildren(route.schoolGate - distance, traffic.children, triggers) && exceedsSchoolSpeed(motion.speed,triggers.cautionSpeed)) record('children', route.schoolGate)

  let changedWalkers: typeof s.walkers[number][] | undefined
  let contact = false, nearMiss = false
  for (const [i, walker] of s.walkers.entries()) {
    if (distance < walker.at - triggers.walkStartDistance || walker.x === -5.4) continue
    const encounter = distance > walker.at + triggers.walkClearDistance
      ? { walkerX: -5.4, obstructsWalker: false, contact: false }
      : crossingEncounter(distance - walker.at, spawn.x, walker.x, walker.speed, version >= 3)
    if (encounter.obstructsWalker) record('yield', walker.at)
    if (encounter.contact) {
      record('contact', walker.at)
      contact = true
    } else if (version >= 9) {
      const pass = crossingClosePass(distance - walker.at, spawn.x, walker.x, encounter.walkerX, motion.speed)
      if (pass) { record('nearMiss', walker.at, pass); nearMiss = true }
    }
    if (encounter.walkerX !== walker.x || encounter.obstructsWalker !== walker.waitingForCar) {
      changedWalkers ??= [...s.walkers]
      changedWalkers[i] = { ...walker, x: encounter.walkerX, waitingForCar: encounter.obstructsWalker }
    }
  }
  let stopsMade = s.stopsMade
  for (const line of route.stopLines) {
    if (stopsMade.includes(line)) continue
    if (motion.speed === 0 && front >= line - 2 && front <= line) stopsMade = [...stopsMade, line]
    if (s.distance + 2.2 <= line && front > line) record('stop', line)
  }

  const stopTolerance = course.stopBay.length / 2 - 2.2
  const next: RouteState = {
    ...s, ...roadPose(distance, spawn.x), distance, speed: motion.speed, pedal: motion.pedal, brake: motion.brake,
    gaze: gazeTarget(input), signal: input.signal ?? s.signal, tick, events, stopsMade, eventTick: events[0]?.tick ?? null,
    walkers: changedWalkers ?? s.walkers, schoolTicks: s.schoolTicks + Number(Math.abs(distance - route.schoolGate) < triggers.schoolWalkDistance),
    outcome: contact ? 'collision' : nearMiss ? 'danger' : distance > route.finish + stopTolerance ? 'off-route'
      : tick >= triggers.timeLimitSeconds * HZ ? 'timeout' : 'driving',
  }
  if (next.outcome === 'driving' && motion.speed === 0 && Math.abs(distance - route.finish) <= stopTolerance) {
    const parking = startPractice('reverse')
    parking.x = course.stopBay.x
    parking.z = depotOrigin - distance
    parking.gear = 'D'
    return { ...next, parking, gear: parking.gear }
  }
  return next
}
