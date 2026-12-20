import { schoolRoad } from '../content/road-scenarios'
import schoolZone from '../content/school-zone.json'
import { gazeTarget } from './observation'
import { followLane, HZ, type DriveFrame, type Input } from './vehicle'

export { schoolZone }
export type SchoolVariant = keyof typeof schoolZone.scenarios
type SchoolChild = (typeof schoolZone.scenarios)[SchoolVariant]['traffic'][number]
const { triggers, scenarios } = schoolZone
type Rule = keyof typeof schoolZone.rules
export interface SchoolState extends DriveFrame {
  world: 'school'
  pedal: number
  brake: number
  variant: SchoolVariant
  children: SchoolChild[]
  walkingTicks: number
  events: { tick: number, rule: Rule, limit: number, segment: number, speed: number }[]
}

export function schoolText(text: string, cautionSpeed = triggers.cautionSpeed) {
  return text.replaceAll('{cautionSpeed}', String(cautionSpeed))
}

// Compare in the simulator's units. Converting 30 / 3.6 back to km/h
// produces 30.000000000000004, which would mark the limit itself as speeding.
export function exceedsSchoolSpeed(speed:number,limit:number) {
  return speed>limit/3.6
}

export function postedLimit(z: number) {
  return schoolRoad.lanes[schoolRoad.sectionAt(z - 2.2)].street.limit
}

export function childrenAt(tick: number, children: ReadonlyArray<Pick<SchoolChild, 'x' | 'z' | 'walkDistance' | 'startDelay' | 'speed'>>) {
  return children.map(child => {
    const distance = Math.min(child.walkDistance, Math.max(0, tick / HZ - child.startDelay) * child.speed)
    return {
      x: child.x - distance, z: child.z,
      stride: distance > 0 && distance < child.walkDistance ? Math.sin(distance * 7) : 0,
    }
  })
}

type ChildDistances = Pick<typeof triggers, 'approachDistance' | 'clearanceDistance'>

function childRange(z:number, limits:ChildDistances) {
  return {start:z + limits.approachDistance,finish:z - limits.clearanceDistance}
}

export function nearChildren(z: number, children: ReadonlyArray<{ z: number }> = scenarios.standard.traffic, limits: ChildDistances = triggers) {
  return children.some(child => {
    const {start,finish} = childRange(child.z,limits)
    return z - 2.2 <= start && z + 2.2 >= finish
  })
}

// The front reaches a range first, and the rear must pass its far end.
// Group children only when there is no car-length gap between their ranges.
export function schoolChildRanges(children:ReadonlyArray<{z:number}>) {
  const ranges:{start:number,finish:number}[] = []
  for (const range of children.map(c=>childRange(c.z,triggers)).sort((a,b)=>b.start-a.start)) {
    const last = ranges.at(-1)
    if (last && last.finish - range.start <= 4.4) last.finish = Math.min(last.finish,range.finish)
    else ranges.push(range)
  }
  return ranges
}

export function startSchool(seed = schoolZone.seed, variant: SchoolVariant = 'standard'): SchoolState {
  const sample = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  return {
    world: 'school', variant, tick: 0, ...schoolZone.spawn, heading: 0,
    pedal: 0, brake: 0, gaze: 'forward', signal: 'off', outcome: 'driving', eventTick: null,
    children: scenarios[variant].traffic.map(child => ({ ...child, speed: child.speed + sample * child.speedSpread })),
    walkingTicks: 0, events: [],
  }
}

export function stepSchool(previous: SchoolState, input: Input): SchoolState {
  if (previous.outcome !== 'driving') return previous
  const motion = followLane(previous, input)
  const tick = previous.tick + 1
  const segment = schoolRoad.sectionAt(motion.z - 2.2)
  const limit = schoolRoad.lanes[segment].street.limit
  let events = previous.events
  function record(rule: Rule) {
    if (!events.some(event => event.rule === rule && event.segment === segment)) {
      events = [...events, { tick, rule, segment, limit, speed:motion.speed }]
    }
  }
  if (exceedsSchoolSpeed(motion.speed,limit)) record('limit')
  if (nearChildren(motion.z, previous.children) && exceedsSchoolSpeed(motion.speed,triggers.cautionSpeed)) record('children')
  return {
    ...previous, ...motion, tick, events, eventTick: events[0]?.tick ?? null,
    walkingTicks: previous.walkingTicks + Number(segment > 0),
    gaze: gazeTarget(input), signal: input.signal ?? previous.signal,
    outcome: motion.z <= triggers.finishZ ? 'finished' : tick >= triggers.timeLimitSeconds * HZ ? 'timeout' : 'driving',
  }
}
