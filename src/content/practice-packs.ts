import type { DriveReport } from '../learning/history'
import { finlandIds } from './finland-pack'

export const koivulaIds = [
  'koivula-departure', 'koivula-empty', 'koivula-right', 'koivula-yield',
  'koivula-stop', 'koivula-pedestrian', 'koivula-stopped-at-crossing', 'koivula-cycle-turn',
  'koivula-left-turn', 'koivula-roundabout', 'koivula-narrow-street', 'koivula-school-zone',
]
export const practicePacks = { koivula: koivulaIds, finland: finlandIds }
export type PracticePack = keyof typeof practicePacks

// The fourth exercise is specifically about entering a busy street.
export function coreTraffic(id: string) {
  return id === 'koivula-yield' ? 'busy' : 'scripted'
}

export function packProgress(pack: PracticePack, reports: readonly DriveReport[]) {
  const clean = new Set(reports.filter(report => {
    if (report.retryFromTick !== undefined || report.outcome !== 'finished' || report.assessment.events.length) return false
    if (pack === 'finland') return true
    return (report.junctionTraffic ?? 'scripted') === coreTraffic(report.scenarioId)
  }).map(report => report.scenarioId))
  const ids = practicePacks[pack]
  const remaining = ids.filter(id => !clean.has(id))
  return { completed: ids.length - remaining.length, next: remaining[0] }
}
