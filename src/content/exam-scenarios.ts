import examFile from './exam-route.json'
import routeVoice from './route-voice.json'
import { indexScenarios, nonnegative, requireField, text } from './scenario-file'
import { course } from './course-scenarios'

export { examFile }
export const examVariants = examFile.scenarios
export type ExamVariant = keyof typeof examVariants
export type VoiceCue = keyof typeof routeVoice
export function isVoiceCue(cue: string): cue is VoiceCue { return Object.hasOwn(routeVoice, cue) }

export function readExamScenarios(file: typeof examFile, ids: Set<string>, yard = course) {
  const keys = indexScenarios(file, 'koivula-exam-route', ids)
  const { map, spawn, triggers } = file
  const finish = triggers.depotAt
  const beforeDepot = (at: number) => nonnegative(at) && at < finish
  const ordered = (values: number[]) => values.every((at, i) => beforeDepot(at) && (!i || values[i - 1] < at))
  requireField(Number.isFinite(finish) && finish > 0, map.id + '.triggers.depotAt')
  requireField(beforeDepot(-spawn.z) && spawn.x > 0.9 && spawn.x < 4.1 - 0.9, map.id + '.spawn')
  requireField(map.streets[0]?.at === 0 && ordered(map.streets.map(s => s.at)) && map.streets.every(s =>
    text(s.name) && Number.isSafeInteger(s.limit) && s.limit > 0 && (s.cue === '' || isVoiceCue(s.cue))), map.id + '.map.streets')
  const yardEntry = finish + yard.stopBay.z - yard.length / 2
  requireField(map.bends.every((b, i, bends) => beforeDepot(b.at) && Number.isFinite(b.length) && b.length > 0 &&
    Number.isFinite(b.degrees) && b.at + b.length <= yardEntry && (!i || bends[i - 1].at + bends[i - 1].length <= b.at)), map.id + '.map.bends')
  requireField(ordered(map.crosswalks) && ordered(map.stopLines) && beforeDepot(map.schoolGate), map.id + '.map.encounters')
  requireField([triggers.approachDistance, triggers.clearanceDistance, triggers.schoolWalkDistance, triggers.walkStartDistance, triggers.walkClearDistance].every(nonnegative) &&
    Number.isFinite(triggers.cautionSpeed) && triggers.cautionSpeed > 0, map.id + '.triggers')
  for (const [id, key] of keys) {
    const variant = file.scenarios[key]
    requireField(text(variant.overview), id + '.overview')
    const { pedestrians, children, oncoming } = variant.traffic
    requireField(Array.isArray(pedestrians) && pedestrians.every(p => map.crosswalks.includes(p.at) &&
      Number.isFinite(p.x) && p.x >= 4.1 && p.x <= 6.5 && nonnegative(p.speed) && nonnegative(p.speedSpread)), id + '.traffic.pedestrians')
    requireField(Array.isArray(children) && children.every(c => Number.isFinite(c.x) && c.x <= 6.5 && c.x - c.walkDistance > 4.1 &&
      Number.isFinite(c.z) && beforeDepot(map.schoolGate - c.z) && [c.startDelay, c.walkDistance, c.speed].every(nonnegative)), id + '.traffic.children')
    requireField(Array.isArray(oncoming) && oncoming.every(c => Number.isFinite(c.firstAt) && Number.isFinite(c.spacing) && c.spacing > 4.4 &&
      Number.isFinite(c.x) && c.x < -0.9 && c.x > -4.1 + 0.9 && nonnegative(c.speed)), id + '.traffic.oncoming')
  }
  requireField(keys.has(file.activeScenarioId), map.id + '.activeScenarioId')
  return keys
}
