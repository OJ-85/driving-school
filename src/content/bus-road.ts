import type busStop from './bus-stop.json'
import { northboundBay } from './departure-road'
import { straightRoad } from './residential-roads'
import { nonnegative, requireField } from './scenario-file'

export function readBusRoad(file: typeof busStop) {
  const {map, spawn, triggers} = file
  const road = straightRoad(map, [], [map.limit], true)
  const [lane] = road.lanes
  const {bay, stopZ, turnDistance} = map
  requireField(map.limit <= 60 && bay.width >= 3 && turnDistance > 12 &&
    map.northZ < triggers.finishZ && triggers.finishZ < bay.nearZ && map.southZ > bay.farZ &&
    stopZ-turnDistance-6 > bay.nearZ && stopZ+turnDistance+6 < bay.farZ &&
    spawn.x === lane.start.x, map.id+'.map.bay')
  for (const variant of Object.values(file.scenarios)) {
    const [bus] = variant.traffic
    requireField(variant.traffic.length === 1 && bus.kind === 'bus' && nonnegative(bus.dwellSeconds) &&
      variant.startZ < map.southZ && variant.startZ > bus.z+8.2 &&
      (bus.z === stopZ ? bus.speed === 0 : bus.z >= stopZ+turnDistance && bus.speed > 0),
      variant.id+'.traffic')
  }
  return northboundBay(road, lane, bay)
}
