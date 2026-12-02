import junctionFile from './junctions.json'
import crossingFile from './crossings.json'
import course from './practice-course.json'
import drills from './handling-drills.json'
import departure from './curb-departure.json'
import cycleTurn from './cycle-turn.json'
import leftTurn from './left-turn.json'
import roundabout from './roundabout.json'
import narrowStreet from './narrow-street.json'
import school from './school-zone.json'
import exam from './exam-route.json'
import { areas } from '../learning/areas'

export { junctionFile, crossingFile, school as schoolFile }
export const steeredFiles = { departure, 'cycle-turn': cycleTurn, 'left-turn': leftTurn, 'narrow-street': narrowStreet, roundabout }
export type SteeredWorld = keyof typeof steeredFiles

interface RoadScenario {
  id: string
  title: string
  brief: string
  goals: Partial<Record<string, string>>
}
export type FileVariant<F extends { scenarios: Record<string, RoadScenario> }> = F['scenarios'][keyof F['scenarios']]

interface RoadFile<Variants extends Record<string, RoadScenario>> {
  formatVersion: number
  map: { id: string, street: string }
  weather: string
  seed: number
  spawn: { x: number, z: number, speed: number }
  triggers: ({ finishZ: number } | { finishX: number }) & { timeLimitSeconds: number }
  scenarios: Variants
}

function requireField(valid: boolean, field: string) {
  if (!valid) throw new Error('Virhe skenaariotiedostossa: ' + field)
}
const nonnegative = (n: number) => Number.isFinite(n) && n >= 0
const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0

function indexFile<V extends Record<string, RoadScenario>>(file: RoadFile<V>, mapId: string, ids: Set<string>) {
  const { map, spawn, triggers } = file
  requireField(file.formatVersion === 1, mapId + '.formatVersion')
  requireField(map.id === mapId && text(map.street), mapId + '.map')
  requireField(file.weather === 'summer-dry', mapId + '.weather')
  requireField(Number.isSafeInteger(file.seed), mapId + '.seed')
  requireField(Number.isFinite(spawn.x) && Number.isFinite(spawn.z) && nonnegative(spawn.speed), mapId + '.spawn')
  if (mapId === 'koivula-left-turn' || mapId === 'koivula-cycle-turn') {
    const direction = mapId === 'koivula-left-turn' ? -1 : 1
    requireField('finishX' in triggers && Number.isFinite(triggers.finishX) && direction * (triggers.finishX - spawn.x) > 0, mapId + '.triggers.finishX')
  } else {
    requireField('finishZ' in triggers && Number.isFinite(triggers.finishZ) && triggers.finishZ < spawn.z, mapId + '.triggers.finishZ')
  }
  requireField(Number.isFinite(triggers.timeLimitSeconds) && triggers.timeLimitSeconds > 0, mapId + '.triggers.timeLimitSeconds')
  const variants = new Map<string, keyof V>()
  for (const key of Object.keys(file.scenarios)) {
    const variant = file.scenarios[key]
    requireField(text(variant.id) && !ids.has(variant.id), mapId + '.' + key + '.id (' + variant.id + ')')
    requireField(text(variant.title) && text(variant.brief), variant.id + '.title/brief')
    requireField(!!variant.goals && typeof variant.goals === 'object' && !Array.isArray(variant.goals), variant.id + '.goals')
    const goals = Object.entries(variant.goals)
    requireField(goals.length > 0 && goals.every(([area, label]) => areas.some(a => a === area) && text(label)), variant.id + '.goals')
    ids.add(variant.id)
    variants.set(variant.id, key)
  }
  requireField(variants.size > 0, mapId + '.scenarios')
  return variants
}

function steeredEntries<W extends SteeredWorld, V extends RoadScenario & { traffic: { kind: string, speed: number }[] }>(
  world: W, file: RoadFile<Record<string, V>>, ids: Set<string>, validTraffic: (actors: V['traffic']) => boolean,
) {
  indexFile(file, 'koivula-' + world, ids)
  return Object.values(file.scenarios).map(variant => {
    requireField(Array.isArray(variant.traffic) && variant.traffic.every(a => nonnegative(a.speed)) && validTraffic(variant.traffic), variant.id + '.traffic')
    return [variant.id, { world, variant, seed: file.seed }] as const
  })
}

function indexSteered(files: typeof steeredFiles, ids: Set<string>) {
  const { bay } = files.departure.map
  requireField(bay.outerEdge > bay.roadEdge && bay.roadEdge > 0 && bay.farZ > bay.nearZ &&
    [bay.roadEdge, bay.outerEdge, bay.nearZ, bay.farZ].every(Number.isFinite), 'koivula-departure.map.bay')
  requireField(Number.isFinite(files['cycle-turn'].map.trackX), 'koivula-cycle-turn.map.trackX')
  requireField(Number.isFinite(files['left-turn'].map.laneX), 'koivula-left-turn.map.laneX')
  const street = files['narrow-street'].map
  requireField(Number.isFinite(street.roadHalfWidth) && street.roadHalfWidth > 0 &&
    [street.parkedX, street.passingX].every(Number.isFinite) && [street.clearanceTarget, street.meetingClearance].every(nonnegative),
    'koivula-narrow-street.map')
  requireField(street.parkedZ.length > 0 && street.parkedZ.every((z, i, row) => Number.isFinite(z) && (!i || z < row[i - 1])), 'koivula-narrow-street.map.parkedZ')
  const { islandRadius, laneRadius, outerRadius } = files.roundabout.map
  requireField([islandRadius, laneRadius, outerRadius].every(Number.isFinite) && islandRadius > 0 && islandRadius < laneRadius && laneRadius < outerRadius, 'koivula-roundabout.map')

  const movingCar = (car: { kind: string, x: number, z: number }) =>
    car.kind === 'car' && Number.isFinite(car.x) && Number.isFinite(car.z)
  const entries = [
    ...steeredEntries('cycle-turn', files['cycle-turn'], ids, ([bike, ...others]) =>
      !!bike && !others.length && bike.kind === 'bicycle' && Number.isFinite(bike.z) &&
      nonnegative(bike.spawnSpread) && nonnegative(bike.speedSpread)),
    ...steeredEntries('left-turn', files['left-turn'], ids, cars => cars.every((car, i) => {
      if (car.kind !== 'car' || !Number.isFinite(car.z) || !nonnegative(car.spawnSpread)) return false
      // The following model expects front-to-back order at either end of the seeded spread.
      const lead = cars[i - 1]
      return !lead || (car.z < lead.z && car.z - car.spawnSpread < lead.z - lead.spawnSpread)
    })),
    ...steeredEntries('roundabout', files.roundabout, ids, ([car, ...others]) =>
      !!car && !others.length && car.kind === 'car' && nonnegative(car.distance) && nonnegative(car.spawnSpread)),
    ...steeredEntries('narrow-street', files['narrow-street'], ids, cars =>
      cars.length === 1 && movingCar(cars[0]) && nonnegative(cars[0].spawnSpread)),
    ...steeredEntries('departure', files.departure, ids, cars => cars.length === 1 && movingCar(cars[0])),
  ]
  return new Map<string, typeof entries[number][1]>(entries)
}

function indexSchool(file: typeof school, ids: Set<string>) {
  const byId = indexFile(file, 'koivula-school-zone', ids)
  const { entryZ, gateZ, exitZ, outerLimit, schoolLimit, roadHalfWidth, pavementWidth } = file.map
  const { finishZ, cautionSpeed, approachDistance, clearanceDistance } = file.triggers
  requireField([entryZ, gateZ, exitZ, roadHalfWidth, pavementWidth].every(Number.isFinite) && pavementWidth > 0 && file.spawn.z - 2.2 > entryZ &&
    entryZ > gateZ && gateZ > exitZ && exitZ > finishZ && file.spawn.x > 0 && file.spawn.x < roadHalfWidth, file.map.id + '.map')
  requireField([outerLimit, schoolLimit].every(n => Number.isSafeInteger(n) && n > 0), file.map.id + '.map.limits')
  requireField(Number.isFinite(cautionSpeed) && cautionSpeed > 0 && cautionSpeed <= schoolLimit &&
    [approachDistance, clearanceDistance].every(nonnegative), file.map.id + '.triggers.caution')
  for (const variant of Object.values(file.scenarios)) {
    requireField(Array.isArray(variant.traffic) && variant.traffic.length > 0 && variant.traffic.every(child =>
      child?.kind === 'child' && Number.isFinite(child.x) && child.x <= roadHalfWidth + pavementWidth && child.x - child.walkDistance > roadHalfWidth &&
      [child.walkDistance, child.startDelay, child.speed, child.speedSpread].every(nonnegative) &&
      Number.isFinite(child.z) && child.z < entryZ && child.z > exitZ), variant.id + '.traffic')
  }
  return byId
}

export function readRoadScenarios(junctions = junctionFile, crossings = crossingFile, steered = steeredFiles, schoolMap = school) {
  // Archives address every exercise by ID, including those still using their own format.
  const ids = new Set([course, ...Object.values(drills), exam].map(s => s.id))
  const junctionById = indexFile(junctions, 'koivula-junction', ids)
  const crossingById = indexFile(crossings, 'koivula-crosswalk', ids)
  const { lineZ, entryZ } = junctions.map
  requireField(Number.isFinite(lineZ) && Number.isFinite(entryZ) && junctions.spawn.z > lineZ && lineZ >= entryZ && entryZ > junctions.triggers.finishZ, 'koivula-junction.map.lineZ/entryZ')
  for (const variant of Object.values(junctions.scenarios)) {
    requireField(['equal', 'B5', 'B6'].includes(variant.control), variant.id + '.control')
    requireField(typeof variant.obstructed === 'boolean' && typeof variant.checkBothSides === 'boolean', variant.id + '.obstructed/checkBothSides')
    requireField(Array.isArray(variant.traffic), variant.id + '.traffic')
    for (const car of variant.traffic) {
      requireField(car.kind === 'car' && Number.isFinite(car.x) && car.x !== 0 && Number.isFinite(car.z)
        && nonnegative(car.speed) && nonnegative(car.spawnSpread), variant.id + '.traffic')
    }
  }
  const { centerZ, depth, vanX, vanZ, vanLength } = crossings.map
  requireField(Number.isFinite(centerZ) && crossings.spawn.z > centerZ && centerZ > crossings.triggers.finishZ && Number.isFinite(depth) && depth > 0,
    'koivula-crosswalk.map.centerZ/depth')
  requireField(Number.isFinite(vanX) && Number.isFinite(vanZ) && Number.isFinite(vanLength) && vanLength > 0, 'koivula-crosswalk.map.van')
  for (const variant of Object.values(crossings.scenarios)) {
    requireField(Array.isArray(variant.traffic), variant.id + '.traffic')
    const [walker] = variant.traffic
    requireField(variant.traffic.length === 1 && walker.kind === 'pedestrian' && Number.isFinite(walker.x)
      && nonnegative(walker.speed) && nonnegative(walker.speedSpread), variant.id + '.traffic')
    requireField(typeof variant.stoppedVan === 'boolean', variant.id + '.stoppedVan')
  }
  return { junctionById, crossingById, steeredById: indexSteered(steered, ids), schoolById: indexSchool(schoolMap, ids) }
}

export const roadScenarios = readRoadScenarios()
