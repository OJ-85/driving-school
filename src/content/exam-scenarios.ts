import { shortestPath } from './shortest-path'
import source from './exam-route.json'
import routeVoice from './route-voice.json'
import { indexScenarios, nonnegative, requireField, text } from './scenario-file'
import { course } from './course-scenarios'

interface ExamStreet {
  from: string
  to: string
  length: number
  name: string
  limit: number
  cue: string
  signAt: number
  bends: {at:number,length:number,degrees:number}[]
  crosswalks: {id:string,at:number}[]
  stopLines: number[]
  schoolGate?: number
}
type ExamMap = Omit<typeof source.map,'streets'> & { streets:ExamStreet[] }
export const examFile: Omit<typeof source,'map'> & {map:ExamMap} = source
export const examVariants = examFile.scenarios
export type ExamVariant = keyof typeof examVariants
export type VoiceCue = keyof typeof routeVoice
export function isVoiceCue(cue: string): cue is VoiceCue { return Object.hasOwn(routeVoice, cue) }

export function readExamNetwork(map: typeof examFile.map, yard = course) {
  const field = map.id+'.map.'
  const crossingIds = new Set<string>()
  for (const street of map.streets) {
    const within = (n: number) => nonnegative(n) && n < street.length
    const ordered = (values: number[]) => values.every((at,i) => within(at) && (!i || values[i-1]<at))
    requireField(text(street.from) && text(street.to) && street.from !== street.to &&
      Number.isFinite(street.length) && street.length > 0, field+'streets.connections')
    requireField(text(street.name) && Number.isSafeInteger(street.limit) && street.limit > 0 &&
      within(street.signAt) && (street.cue === '' || isVoiceCue(street.cue)), field+'streets')
    requireField(street.bends.every((b,i,bends) => within(b.at) && Number.isFinite(b.length) && b.length > 0 &&
      Number.isFinite(b.degrees) && b.at+b.length <= street.length && (!i || bends[i-1].at+bends[i-1].length <= b.at)), field+'bends')
    requireField(ordered(street.stopLines) && ordered(street.crosswalks.map(c => c.at)) &&
      (street.schoolGate === undefined || within(street.schoolGate)),field+'encounters')
    for (const crosswalk of street.crosswalks) {
      requireField(text(crosswalk.id) && !crossingIds.has(crosswalk.id),field+'crosswalks')
      crossingIds.add(crosswalk.id)
    }
  }

  const legs = shortestPath(map.streets,map.origin,map.destination)
  requireField(!!legs?.length,field+'destination')
  const streets: {at:number,name:string,limit:number,cue:string}[] = []
  const bends: {at:number,length:number,degrees:number}[] = []
  const stopLines: number[] = []
  const crosswalkAt = new Map<string,number>()
  let finish = 0, schoolGate: number | undefined
  for (const leg of legs) {
    const {name,limit,cue} = leg
    streets.push({at:finish+leg.signAt,name,limit,cue})
    for (const bend of leg.bends) bends.push({...bend,at:finish+bend.at})
    for (const line of leg.stopLines) stopLines.push(finish+line)
    for (const crossing of leg.crosswalks) crosswalkAt.set(crossing.id,finish+crossing.at)
    if (leg.schoolGate !== undefined) {
      requireField(schoolGate === undefined,field+'schoolGate')
      schoolGate = finish+leg.schoolGate
    }
    finish += leg.length
  }
  requireField(streets[0].at === 0,field+'origin')
  requireField(schoolGate !== undefined,field+'schoolGate')
  const yardEntry = finish + yard.stopBay.z - yard.length/2
  requireField(yardEntry >= 0 && bends.every(b => b.at+b.length <= yardEntry),field+'bends')
  return {streets,bends,crosswalkAt,crosswalks:[...crosswalkAt.values()],stopLines,schoolGate,finish}
}

export const examNetwork = readExamNetwork(examFile.map)

export function readExamScenarios(file: typeof examFile, ids: Set<string>, yard = course) {
  const keys = indexScenarios(file, 'koivula-exam-route', ids)
  const { map, spawn, triggers } = file
  const road = file === examFile && yard === course ? examNetwork : readExamNetwork(map,yard)
  const beforeDepot = (at: number) => nonnegative(at) && at < road.finish
  requireField(beforeDepot(-spawn.z) && spawn.x > 0.9 && spawn.x < 4.1-0.9,map.id+'.spawn')
  requireField([triggers.approachDistance, triggers.clearanceDistance, triggers.schoolWalkDistance, triggers.walkStartDistance, triggers.walkClearDistance].every(nonnegative) &&
    Number.isFinite(triggers.cautionSpeed) && triggers.cautionSpeed > 0, map.id + '.triggers')
  for (const [id, key] of keys) {
    const variant = file.scenarios[key]
    requireField(text(variant.overview), id + '.overview')
    const { pedestrians, children, oncoming } = variant.traffic
    requireField(Array.isArray(pedestrians) && pedestrians.every(p => road.crosswalkAt.has(p.crosswalk) &&
      Number.isFinite(p.x) && p.x >= 4.1 && p.x <= 6.5 && nonnegative(p.speed) && nonnegative(p.speedSpread)), id + '.traffic.pedestrians')
    requireField(Array.isArray(children) && children.every(c => Number.isFinite(c.x) && c.x <= 6.5 && c.x - c.walkDistance > 4.1 &&
      Number.isFinite(c.z) && beforeDepot(road.schoolGate - c.z) && [c.startDelay, c.walkDistance, c.speed].every(nonnegative)), id + '.traffic.children')
    requireField(Array.isArray(oncoming) && oncoming.every(c => Number.isFinite(c.firstAt) && Number.isFinite(c.spacing) && c.spacing > 4.4 &&
      Number.isFinite(c.x) && c.x < -0.9 && c.x > -4.1 + 0.9 && nonnegative(c.speed)), id + '.traffic.oncoming')
  }
  requireField(keys.has(file.activeScenarioId), map.id + '.activeScenarioId')
  return keys
}
