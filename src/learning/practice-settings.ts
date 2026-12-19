import { isEntrySpeed, type EntrySpeed } from '../content/braking-surfaces'
import { roadScenarios } from '../content/road-scenarios'
import { standardAssists, validAssists, type AssistSettings } from '../sim/driver-assists'
import { isJunctionTraffic, type JunctionTraffic } from '../sim/junction-flow'
import { hasAdjustableTraffic } from '../sim/replay'
import type { DriveReport, SavedReplay } from './history'

export interface PracticeSettings {
  entryKmh?: EntrySpeed
  traffic?: JunctionTraffic
  assists?: AssistSettings
}

// Without a matching report use the exercise defaults. An undefined result
// means a matching older report needs its recording to recover the setting.
export function practiceSettings(id: string, report?: DriveReport, replay?: SavedReplay): PracticeSettings | undefined {
  const source = report?.scenarioId === id ? report : undefined
  const saved = replay?.scenarioId === id ? replay : undefined
  if (hasAdjustableTraffic(id)) {
    if (!source) return {traffic:'scripted'}
    const traffic = source.junctionTraffic ?? (saved && (saved.trafficDensity ?? 'scripted'))
    return isJunctionTraffic(traffic) ? {traffic} : undefined
  }
  const course = roadScenarios.courseById.get(id)
  if (course?.task === 'braking') {
    if (!source) return {entryKmh:30}
    const entryKmh = source.braking?.entryKmh ?? source.brakingEntryKmh ?? (saved && (saved.entryKmh ?? 30))
    return isEntrySpeed(entryKmh) ? {entryKmh} : undefined
  }
  if (course?.key === 'assistComparison') {
    if (!source) return {assists:standardAssists}
    const assists = source.assists ?? saved?.assists
    return validAssists(assists) ? {assists:{abs:assists.abs,esc:assists.esc}} : undefined
  }
  return {}
}
