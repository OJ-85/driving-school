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

export type DayMark = 'clean' | 'tried' | 'none'

/** Today's attempts, plus a day streak, a first-try mark and the last 14 days for a reason to come back. */
export function dailyProgress(reports: Iterable<DriveReport>, day: number) {
  const byDay = new Map<number, DriveReport[]>()
  for (const report of reports) {
    if (report.dailyDay === undefined || report.dailyDay > day || report.dailyDay < day - 400) continue
    const list = byDay.get(report.dailyDay) ?? []
    list.push(report)
    byDay.set(report.dailyDay, list)
  }
  const clean = (report: DriveReport) => report.outcome === 'finished' && !report.assessment.events.length
  const mark = (d: number): DayMark => byDay.get(d)?.some(clean) ? 'clean' : byDay.has(d) ? 'tried' : 'none'
  const today = byDay.get(day) ?? []
  const completed = today.some(clean)
  // First try: the earliest clean drive has no other attempt before it (or at the same moment).
  const firstClean = today.filter(clean).sort((a, b) => a.endedAt - b.endedAt)[0]
  const firstTry = !!firstClean && !today.some(report => report !== firstClean && report.endedAt <= firstClean.endedAt)
  // A streak still counts today before the challenge is driven, so it starts from yesterday.
  let streak = 0
  for (let d = completed ? day : day - 1; mark(d) === 'clean'; d--) streak++
  const recent = Array.from({ length: 14 }, (_, i) => mark(day - 13 + i))
  return { attempts: today.length, completed, firstTry, streak, recent }
}
