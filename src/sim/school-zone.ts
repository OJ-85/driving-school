import schoolZone from '../content/school-zone.json'
import { gazeTarget } from './observation'
import { followLane, HZ, type DriveFrame, type Input } from './vehicle'

export { schoolZone }
type Rule = keyof typeof schoolZone.rules
export interface SchoolState extends DriveFrame {
  world: 'school'
  pedal: number
  brake: number
  walkingSpeed: number
  walkingTicks: number
  events: { tick: number, rule: Rule, limit: number, segment: number }[]
}

// The three signed sections run northward, in decreasing world z.
function sectionAt(z: number) {
  const frontZ = z - 2.2
  return frontZ > schoolZone.entryZ ? 0 : frontZ > schoolZone.exitZ ? 1 : 2
}

export function postedLimit(z: number) {
  return sectionAt(z) === 1 ? schoolZone.schoolLimit : schoolZone.outerLimit
}

export function childrenAt(tick: number, walkingSpeed: number) {
  // Both walk from the school gate towards the kerb, then wait on the pavement.
  return [0, 1].map(index => {
    const distance = Math.min(1.7, Math.max(0, tick / HZ - index * 1.2) * walkingSpeed)
    return {
      x: schoolZone.roadHalfWidth + 2.3 - distance, z: schoolZone.gateZ + index * 1.4,
      stride: distance > 0 && distance < 1.7 ? Math.sin(distance * 7) : 0,
    }
  })
}

export function nearChildren(z: number) {
  // Approach starts eight metres before the nearer child and ends once the rear clears both.
  return z - 2.2 <= schoolZone.gateZ + 1.4 + 8 && z + 2.2 >= schoolZone.gateZ - 1
}

export function startSchool(seed: number): SchoolState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  return {
    world: 'school', tick: 0, x: 1.7, z: schoolZone.startZ, heading: 0, speed: 10,
    pedal: 0, brake: 0, gaze: 'forward', signal: 'off', outcome: 'driving', eventTick: null,
    walkingSpeed: 0.47 + sample * 0.15, walkingTicks: 0, events: [],
  }
}

export function stepSchool(previous: SchoolState, input: Input): SchoolState {
  if (previous.outcome !== 'driving') return previous
  const motion = followLane(previous, input)
  const tick = previous.tick + 1
  const limit = postedLimit(motion.z)
  const segment = sectionAt(motion.z)
  let events = previous.events
  function record(rule: Rule) {
    if (!events.some(event => event.rule === rule && event.segment === segment)) {
      events = [...events, { tick, rule, segment, limit }]
    }
  }
  if (motion.speed * 3.6 > limit) record('limit')
  if (nearChildren(motion.z) && motion.speed * 3.6 > schoolZone.cautionSpeed) record('children')
  return {
    ...previous, ...motion, tick, events, eventTick: events[0]?.tick ?? null,
    walkingTicks: previous.walkingTicks + Number(segment > 0),
    gaze: gazeTarget(input), signal: input.signal ?? previous.signal,
    outcome: motion.z <= schoolZone.finishZ ? 'finished' : tick >= 90 * HZ ? 'timeout' : 'driving',
  }
}
