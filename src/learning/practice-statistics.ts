import type { DriveReport } from './history'
import { HZ } from '../sim/vehicle'

export function practiceStatistic(report: DriveReport, afterTick = report.retryFromTick || -1) {
  let first: DriveReport['assessment']['events'][number] | undefined
  for (const event of report.assessment.events) {
    if (event.tick > afterTick && event.severity !== 'huomio' && (!first || event.tick < first.tick)) first = event
  }
  const result = report.outcome === 'finished' && first ? 'mistake' : report.outcome
  const tick = first?.tick ?? report.ticks
  return {
    scenario: report.scenarioId, result, area: first?.area ?? null,
    seconds: result === 'finished' ? null : Math.min(300, Math.floor(tick / (10 * HZ)) * 10),
  }
}
