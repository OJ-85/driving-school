import { tramHalfLength, tramHalfWidth, type TramService } from '../content/tram-road'
import { tramRoad } from '../content/road-scenarios'
import { HZ } from './vehicle'

export function startTram(service: TramService, sample: number) {
  const cruise = Math.min(service.speed, tramRoad.speedLimit)
  return {x:service.startX - sample * service.spread, z:tramRoad.z, speed:cruise, cruise,
    dwellTicks:Math.round(service.dwellSeconds * HZ), arrivedAt:null as number | null, yielding:false}
}

export function advanceTram(tram: ReturnType<typeof startTram>, tick: number, x: number, z: number, speed: number) {
  if (tram.arrivedAt !== null && tick < tram.arrivedAt + tram.dwellTicks) return tram
  const gap = x - 0.9 - (tram.x + tramHalfLength)
  const onRails = Math.abs(z - tram.z) <= 2.2 + tramHalfWidth
  const clearDistance = z - tram.z + 2.2 + tramHalfWidth
  const clearTime = speed > 0 ? clearDistance / speed : Infinity
  const arrivalTime = gap / Math.max(0.01,tram.speed)
  const yielding = onRails && gap >= 0 && (tram.yielding ||
    gap <= tram.speed ** 2 / (2 * 2.5) + 1.5 && clearTime + 0.4 >= arrivalTime)
  const remaining = tramRoad.stopX - tram.x
  const brakeStep = 1.4 / HZ
  const stationSpeed = tram.arrivedAt === null ? Math.sqrt(brakeStep ** 2 + 2 * 1.4 * Math.max(0,remaining)) - brakeStep : Infinity
  const velocity = yielding ? Math.max(0,tram.speed - 2.5/HZ) : Math.min(tram.cruise,tram.speed + 1.2/HZ,stationSpeed)
  const nextX = tram.x + velocity/HZ
  if (tram.arrivedAt === null && tramRoad.stopX - nextX < 0.005)
    return {...tram, x:tramRoad.stopX, speed:0, yielding:false, arrivedAt:tick}
  const end = tramRoad.end + tramHalfLength
  return {...tram, x:Math.min(end,nextX), speed:nextX >= end ? 0 : velocity, yielding}
}

export function tramEntering(tram: ReturnType<typeof startTram>, x: number) {
  return tram.x + tramHalfLength >= x - 0.9
}

export function tramCleared(tram: ReturnType<typeof startTram>, x: number) {
  return tram.x - tramHalfLength > x + 0.9
}
