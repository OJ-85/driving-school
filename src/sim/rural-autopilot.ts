import { ruralRoad, ruralTour, type RuralTourState } from './rural-tour'

const laneCentre = ruralTour.map.width / 4
const leadIn = 250

/**
 * Where "skip to the next situation" stops on the full exam's rural leg: shortly before the
 * next speed-limit change, or before the finish. Undefined when the next one is already near.
 */
export function ruralSkipTarget(s: RuralTourState) {
  if (s.economy || s.thaw || s.routeIndex === undefined || s.gear !== 'D' || s.parkingBrake) return
  const { sections, sectionAt, finishDistance } = ruralRoad(s)
  const here = sectionAt(s.distance)
  const next = sections.slice(here + 1).find((section, i) => section.limit !== sections[here + i].limit)
  const target = (next?.at ?? finishDistance) - leadIn
  return target - s.distance > 150 ? target : undefined
}

/** Keyboard-style inputs that hold the right-hand lane just under the limit; used only while skipping. */
export function ruralAutopilot(s: RuralTourState) {
  const { pose, sections, sectionAt } = ruralRoad(s)
  const road = pose(s.distance)
  const ahead = pose(s.distance + Math.max(8, s.speed * 0.6))
  const side = (s.x - road.x) * Math.cos(road.heading) + (s.z - road.z) * Math.sin(road.heading)
  const desired = ahead.heading + Math.max(-0.2, Math.min(0.2, (laneCentre - side) * 0.2))
  const predicted = s.heading + 0.3 * s.speed * Math.tan(s.steering) / 2.65
  const steer: -1 | 0 | 1 = predicted > desired + 0.015 ? -1 : predicted < desired - 0.015 ? 1 : 0
  // Aim under the lower of this limit and the next one within 120 m.
  const limit = Math.min(sections[sectionAt(s.distance)].limit, sections[sectionAt(s.distance + 120)].limit)
  const target = 0.9 * limit / 3.6
  return { gas: s.speed < target - 0.4, brake: s.speed > target + 1.5, steer, look: 0 as const }
}
