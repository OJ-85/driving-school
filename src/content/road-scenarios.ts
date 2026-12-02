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

export { junctionFile, crossingFile }

interface RoadScenario {
  id: string
  title: string
  brief: string
  goals: Partial<Record<string, string>>
}
interface RoadFile<Variants extends Record<string, RoadScenario>> {
  formatVersion: number
  map: { id: string, street: string }
  weather: string
  seed: number
  spawn: { x: number, z: number, speed: number }
  triggers: { finishZ: number, timeLimitSeconds: number }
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
  requireField(Number.isFinite(triggers.finishZ) && triggers.finishZ < spawn.z, mapId + '.triggers.finishZ')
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

export function readRoadScenarios(junctions = junctionFile, crossings = crossingFile) {
  // Archives address every exercise by ID, including those still using their own format.
  const ids = new Set([course, ...Object.values(drills), departure, cycleTurn, leftTurn, roundabout, narrowStreet, school, exam].map(s => s.id))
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
  return { junctionById, crossingById }
}

export const roadScenarios = readRoadScenarios()
