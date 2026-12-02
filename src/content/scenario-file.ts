import { areas } from '../learning/areas'

export interface RoadScenario {
  id: string
  title: string
  brief: string
  goals: Partial<Record<string, string>>
}
export type FileVariant<F extends { scenarios: Record<string, RoadScenario> }> = F['scenarios'][keyof F['scenarios']]

export interface ScenarioFile<Variants extends Record<string, RoadScenario>> {
  formatVersion: number
  map: { id: string, street: string }
  weather: string
  seed: number
  spawn: { x: number, z: number, speed: number }
  triggers: { timeLimitSeconds: number }
  scenarios: Variants
}

export function requireField(valid: boolean, field: string): asserts valid {
  if (!valid) throw new Error('Virhe skenaariotiedostossa: ' + field)
}
export const nonnegative = (n: number) => Number.isFinite(n) && n >= 0
export const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0

export function indexScenarios<V extends Record<string, RoadScenario>>(file: ScenarioFile<V>, mapId: string, ids: Set<string>) {
  const { map, spawn, triggers } = file
  requireField(file.formatVersion === 1, mapId + '.formatVersion')
  requireField(map.id === mapId && text(map.street), mapId + '.map')
  requireField(file.weather === 'summer-dry', mapId + '.weather')
  requireField(Number.isSafeInteger(file.seed), mapId + '.seed')
  requireField(Number.isFinite(spawn.x) && Number.isFinite(spawn.z) && nonnegative(spawn.speed), mapId + '.spawn')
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
