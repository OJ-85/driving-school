import { finlandIds } from '../content/finland-pack'
import { roadScenarios } from '../content/road-scenarios'
import { newRecording } from '../sim/replay'
import type { DriveReport } from './history'

const helsinkiDate = new Intl.DateTimeFormat('fi-FI', {
  timeZone: 'Europe/Helsinki', year: 'numeric', month: 'numeric', day: 'numeric',
})

export function dailyChallenge(now = new Date()) {
  const parts = Object.fromEntries(helsinkiDate.formatToParts(now).map(part => [part.type, part.value]))
  const day = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86_400_000
  // Seven steps visit all twenty exercises before repeating, alternating between settings.
  const index = ((day * 7) % finlandIds.length + finlandIds.length) % finlandIds.length
  return { day, scenarioId: finlandIds[index], seed: Math.imul(day, 0x9e3779b1) >>> 0 }
}

export type DailyChallenge = ReturnType<typeof dailyChallenge>

export function dailyRecording({ scenarioId, seed }: DailyChallenge) {
  const braking = roadScenarios.courseById.get(scenarioId)?.task === 'braking'
  return newRecording(seed, scenarioId, undefined, braking ? 30 : undefined)
}

export function dailyProgress(reports: Iterable<DriveReport>, day: number) {
  let attempts = 0, completed = false
  for (const report of reports) {
    if (report.dailyDay !== day) continue
    attempts++
    if (report.outcome === 'finished' && !report.assessment.events.length) completed = true
  }
  return { attempts, completed }
}
