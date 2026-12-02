import { route, streetIndex } from '../src/sim/exam-road'
import type { RouteState } from '../src/sim/exam-route'
import type { Input } from '../src/sim/vehicle'

// A test driver obeys signs, waits for pedestrians and brakes before each stop.
export function routeDriver(s: RouteState): Partial<Input> {
  if (s.parking) {
    const p = s.parking
    if (p.tick < 2) return { check: p.tick === 0 ? 'mirror-center' : 'shoulder-right' }
    if (p.gear !== 'R') return { brake: true, selectGear: 'R' }
    if (p.speed === 0 && p.reverseEntry) return { brake: true, selectGear: 'P' }
    return { brake: p.z >= 5, gas: p.z < 5 }
  }
  const d = s.distance
  const street = route.streets[streetIndex(d + 2.2)]
  const ahead = route.streets[streetIndex(d + 42)]
  let target = (Math.min(street.limit, ahead.limit) - 1.5) / 3.6
  if (Math.abs(d-route.schoolGate) < 40) target = 5
  const crossing = route.crosswalks[s.crossing]
  const stops = route.stopLines.filter(at => !s.stopsMade.includes(at)).map(at => at - 3.2)
  if (crossing !== undefined && s.walkerX > 0.3) stops.push(crossing - 8)
  stops.push(route.finish)
  for (const stop of stops) {
    if (stop < d - 2) continue
    const remaining = stop - d
    target = Math.min(target, remaining < 0.32 ? 0 : Math.sqrt(6 * remaining))
  }
  return { gas: s.speed < target, brake: target === 0 || s.speed > target + 0.12 }
}
