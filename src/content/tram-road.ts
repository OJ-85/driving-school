import type { importJunction } from './road-network'
import { requireField } from './scenario-file'
import type junctions from './junctions.json'

export type TramService = typeof junctions.scenarios.tramCrossing.tram
export const tramHalfLength = 9
export const tramHalfWidth = 1.15

export function readTramRoad(network: ReturnType<typeof importJunction>, service: TramService) {
  const approach = network.crossTraffic.find(lane => lane.dx === 1)!
  const exit = network.outgoing.get(approach.to.id)!.get(network.crossTraffic.find(lane => lane.dx === -1)!.from.id)!
  const {startX, spread, speed, stopX, dwellSeconds} = service
  requireField([startX, spread, speed, stopX, dwellSeconds].every(Number.isFinite) &&
    spread >= 0 && speed > 0 && dwellSeconds > 0 &&
    startX - spread - tramHalfLength >= approach.start.x && startX + tramHalfLength < network.player.to.x - network.player.street.width / 2 &&
    stopX - tramHalfLength > network.player.to.x + network.player.street.width / 2 && stopX + tramHalfLength < exit.end.x,
    'tramCrossing.tram')
  return {start:approach.start.x, end:exit.end.x, z:approach.end.z, kerbZ:exit.start.z + exit.width/2, speedLimit:approach.street.limit / 3.6, stopX}
}
