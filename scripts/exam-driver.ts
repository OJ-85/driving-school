import {exitCyclistZ} from '../src/sim/vehicle-exit'
import { route, streetIndex } from '../src/sim/exam-road'
import type { RouteState } from '../src/sim/exam-route'
import type { Input } from '../src/sim/vehicle'

// Reference agent for the residential exam route, including the final parking task.
export default function routeDriver(s: RouteState): Partial<Input> {
  if (s.parking) {
    const p = s.parking
    if(p.exit){
      const exit=p.exit
      if(!exit.parkingBrake) return {cabin:'parking-brake'}
      if(!exit.engineOff) return {cabin:'stop-engine'}
      if(exitCyclistZ(exit,p.tick)> -3 || exit.mirrorTick===null) return {check:'mirror-left'}
      if(exit.shoulderTick===null) return {check:'shoulder-left'}
      return {cabin:exit.openedAt===null?'open-driver-door':'leave-vehicle'}
    }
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
  const stops = route.stopLines.filter(at => !s.stopsMade.includes(at)).map(at => at - 3.2)
  for (const walker of s.walkers) if (walker.x > 0.3) stops.push(walker.at - 8)
  stops.push(route.finish)
  for (const stop of stops) {
    if (stop < d - 2) continue
    const remaining = stop - d
    target = Math.min(target, remaining < 0.32 ? 0 : Math.sqrt(6 * remaining))
  }
  return { gas: s.speed < target, brake: target === 0 || s.speed > target + 0.12 }
}
