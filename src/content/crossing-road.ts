import type crossingFile from './crossings.json'
import { containsLanePoint, type importJunction, type Lane, type RoadStrip } from './road-network'
import { nonnegative, requireField } from './scenario-file'

export function crossingConditions(variant: typeof crossingFile.scenarios[keyof typeof crossingFile.scenarios]) {
  if ('weather' in variant) {
    const weather = variant.weather
    requireField(weather === 'fog' || weather === 'snowfall' || weather === 'leaves' || weather === 'slush', variant.id + '.weather')
    return weather
  }
  if (!('timeOfDay' in variant)) return 'day'
  const time = variant.timeOfDay
  requireField(time === 'low-sun' || time === 'dusk' || time === 'night' || time === 'day', variant.id + '.timeOfDay')
  return time
}

export function crossingPaint(left: number, right: number, z: number, depth: number) {
  const stripes: RoadStrip[] = []
  for (let x = left + 0.35; x + 0.23 <= right; x += 0.9) {
    stripes.push({ x, z, width:0.46, length:depth, heading:0 })
  }
  const signs = [{ x:right + 0.45, z:z + depth/2, direction:1 }, { x:left - 0.45, z:z - depth/2, direction:-1 }]
  return { stripes, signs }
}

export function readCrossingRoad(network: ReturnType<typeof importJunction>, mapId: string, file: typeof crossingFile) {
  const { map, spawn } = file
  const lane = network.player
  requireField(map.network === mapId && map.approach === lane.from.id, file.map.id + '.map.approach')
  const nearWalk = network.pavements.find(p => p.lane === lane)
  const farWalk = network.pavements.find(p => p.lane.from === lane.to && p.lane.to === lane.from)
  requireField(!!nearWalk && !!farWalk, file.map.id + '.map.approach')
  requireField([file.triggers.nearMissClearance, file.triggers.nearMissSpeedKmh].every(n => Number.isFinite(n) && n > 0),
    file.map.id + '.triggers.nearMiss')
  const centerZ = lane.to.z + map.distanceFromJunction
  const edge = centerZ + map.depth/2
  const endZ = nearWalk.z + nearWalk.length/2, startZ = nearWalk.z - nearWalk.length/2
  requireField(Number.isFinite(map.depth) && map.depth > 0 && centerZ - map.depth/2 >= startZ && edge <= endZ, file.map.id + '.map.crossing')
  requireField(containsLanePoint(lane, spawn) && spawn.z - 2.2 > edge, file.map.id + '.spawn')
  requireField(containsLanePoint(lane, {x:spawn.x, z:file.triggers.finishZ}) && file.triggers.finishZ < centerZ-map.depth/2,
    file.map.id + '.triggers.finishZ')
  const right = lane.to.x + lane.width, left = lane.to.x - lane.width
  const width = map.adjacentLaneWidth
  const outer = right + width, middle = right + width/2
  const adjacentLane: Lane = { ...lane, width, length:endZ-startZ, start:{x:middle,z:endZ}, end:{x:middle,z:startZ} }
  const vanFront = edge + map.van.gapToCrossing
  const van = { x:middle + map.van.offsetFromLaneCenter, z:vanFront + map.van.length/2,
    width:map.van.width, length:map.van.length, heading:0 }
  requireField(Number.isFinite(width) && width > 0 && Number.isFinite(van.width) && van.width > 0 &&
    Math.abs(map.van.offsetFromLaneCenter) + van.width/2 <= width/2 &&
    nonnegative(map.van.gapToCrossing) && Number.isFinite(van.length) && van.length > 0 &&
    vanFront + van.length <= endZ && spawn.z - 2.2 > vanFront, file.map.id + '.map.van')
  requireField(nonnegative(map.walkEndOffset) && map.walkEndOffset <= farWalk.width, file.map.id + '.map.walkEndOffset')
  const surface: RoadStrip = { x:middle, z:nearWalk.z, width, length:nearWalk.length, heading:0 }
  const divider = network.markings.filter(m => m.x === lane.to.x && m.z >= startZ && m.z <= endZ)
  const clearPaint = (m: RoadStrip) => Math.abs(m.z-centerZ) > (m.length+map.depth)/2
  const markings = network.markings.filter(m => m.x !== lane.to.x || clearPaint(m))
  const open = { surfaces:network.surfaces, pavements:network.pavements, markings, right, van:undefined,
    ...crossingPaint(left,right,centerZ,map.depth) }
  const screened = { surfaces:[...network.surfaces, surface],
    pavements:network.pavements.map(p => p === nearWalk ? { ...p, x:p.x+width, lane:adjacentLane } : p),
    markings:[...markings, ...divider.filter(clearPaint).map(m => ({...m,x:right}))], right:outer,
    van:{...van, cargo:{x:van.x, z:van.z + van.length/8, width:van.width, length:van.length*0.75}},
    ...crossingPaint(left,outer,centerZ,map.depth) }
  for (const variant of Object.values(file.scenarios)) {
    crossingConditions(variant)
    if ('childRun' in variant) {
      const run = variant.childRun
      requireField(!!run && Number.isFinite(run.approachMetres) && run.approachMetres > 0 &&
        run.approachMetres < spawn.z - 2.2 - edge && Number.isFinite(run.maxWaitSeconds) &&
        run.maxWaitSeconds > 0 && run.maxWaitSeconds < file.triggers.timeLimitSeconds, variant.id + '.childRun')
    }
    const [walker] = variant.traffic ?? []
    requireField(typeof variant.stoppedVan === 'boolean' && variant.traffic?.length === 1 && walker?.kind === 'pedestrian' &&
      nonnegative(walker.pavementOffset) && walker.pavementOffset <= nearWalk.width &&
      nonnegative(walker.speed) && nonnegative(walker.speedSpread), variant.id + '.traffic')
  }
  // Round authored kerb-relative positions to micrometres before the deterministic walk begins.
  const walkX = (x: number) => Math.round(x*1e6)/1e6
  const endX = walkX(left - map.walkEndOffset)
  function startX(variant: typeof file.scenarios[keyof typeof file.scenarios], offset = variant.traffic[0].pavementOffset) {
    return walkX((variant.stoppedVan ? outer : right) + offset)
  }
  return { lane, adjacentLane, centerZ, edge, endX, farKerbX:left, startX, vanFront, open, screened }
}
