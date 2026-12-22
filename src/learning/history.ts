import { areas, assess, eventsFor, severityGrades, worstFinding, type Grade, type RatedEvent } from './assessment'
import { hasAdjustableTraffic, supportedReplayVersion, type Recording, type Session } from '../sim/replay'
import type { JunctionTraffic } from '../sim/junction-flow'
import type { AssistSettings } from '../sim/driver-assists'
import type { EntrySpeed } from '../content/braking-surfaces'
import type { Input } from '../sim/vehicle'
import type { PracticeState } from '../sim/practice'

export interface DriveReport {
  id: string
  endedAt: number
  scenarioId: string
  title: string
  lesson?: number
  dailyDay?: number
  /** Older reports lack this field even when a density was selected. */
  junctionTraffic?: JunctionTraffic
  /** A collision can end the exercise before a stopping distance exists. */
  brakingEntryKmh?: EntrySpeed
  assists?: AssistSettings
  braking?: Pick<NonNullable<PracticeState['braking']>, 'entryKmh' | 'surface' | 'beforeBrake' | 'afterBrake'>
  ticks: number
  /** Last tick restored from a recording before the learner took control. */
  retryFromTick?: number
  /** Only a direct clip handoff, including a whole exercise started from clip feedback. */
  clipId?: string
  outcome: Exclude<Session['outcome'], 'driving'>
  assessment: ReturnType<typeof assess>
}

/** Event retries are practice only, even when the rewind reaches tick zero. */
export function cleanFinish(report: Pick<DriveReport, 'outcome' | 'assessment' | 'retryFromTick'>) {
  return report.retryFromTick === undefined && report.outcome === 'finished' &&
    !report.assessment.events.some(event => event.severity === 'vaaratilanne')
}

export function newReportId() {
  // getRandomValues is also available on local-network HTTP previews.
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), word => word.toString(16).padStart(8, '0')).join('')
}

export function driveReport(s: Session, scenarioId: string, title: string, lesson?: number, retryFromTick = -1): DriveReport {
  if (s.outcome === 'driving') throw new Error('Ajoharjoitus on kesken.')
  const id = newReportId()
  const report: DriveReport = { id, endedAt: Date.now(), scenarioId, title, lesson, ticks: s.tick, outcome: s.outcome, assessment: assess(s, 'fi', retryFromTick) }
  if (retryFromTick >= 0) report.retryFromTick = retryFromTick
  if (s.world === 'street' && hasAdjustableTraffic(scenarioId)) report.junctionTraffic = s.flow?.density ?? 'scripted'
  if (report.assessment.events.length) {
    for (const language of ['sv','en'] as const) {
      const translated = eventsFor(s,language)
      report.assessment.events.forEach((event,i) => {
        const title = translated[i]?.title
        if (title && title !== event.title) (event.titles ??= {})[language] = title.slice(0,200)
      })
    }
  }
  if (s.world === 'course' && s.assists) report.assists = {abs:s.assists.abs, esc:s.assists.esc}
  if (s.world === 'course' && s.braking) {
    const { entryKmh, surface, beforeBrake, afterBrake } = s.braking
    if (s.outcome === 'finished') report.braking = { entryKmh, surface, beforeBrake, afterBrake }
    else report.brakingEntryKmh = entryKmh
  }
  return report
}

// Keep the full assessment for seeking, grades and translations. Repetition
// counts use only evidence from the part driven during this attempt.
export function attemptEvents(report: Pick<DriveReport,'retryFromTick'|'assessment'>) {
  const start = report.retryFromTick ?? 0
  return start > 0 ? report.assessment.events.filter(event => event.tick > start) : report.assessment.events
}

/** Leave the saved drive intact. Only replace a grade based on a carried-over finding. */
export function attemptScore(row: DriveReport['assessment']['scores'][number], events: readonly RatedEvent[], start = 0) {
  if (start <= 0 || !row.worst || row.worst.tick > start) return row
  const worst = worstFinding(events.filter(event => event.area === row.area && event.tick > start))
  const practiceId = worst?.practiceId ?? (worst && worst.title === row.worst.title && worst.severity === row.worst.severity
    ? row.practiceId : undefined)
  return { area: row.area, grade: worst ? severityGrades[worst.severity] : null, worst, practiceId }
}

export interface SavedReplay extends Omit<Recording,'inputs'> {
  runs: { input: Input, ticks: number }[]
}

export function packReplay(record: Recording): SavedReplay {
  const runs: SavedReplay['runs'] = []
  let previous = ''
  for (const input of record.inputs) {
    const key = JSON.stringify(input)
    if (key === previous) runs[runs.length - 1].ticks++
    else runs.push({ input, ticks: 1 })
    previous = key
  }
  const {inputs:_, ...metadata} = record
  return {...metadata,runs}
}

export function unpackReplay(saved: SavedReplay): Recording {
  if (!supportedReplayVersion(saved.version)) throw new Error('Uusinnan versio ei ole tuettu.')
  const {runs,...metadata} = saved
  return {...metadata,inputs:runs.flatMap(run => Array<Input>(run.ticks).fill(run.input))}
}

type DatedReport = Pick<DriveReport, 'endedAt' | 'id'>
export function newestFirst(a: DatedReport, b: DatedReport) {
  return b.endedAt - a.endedAt || b.id.localeCompare(a.id)
}

export function progressByArea(reports: readonly DriveReport[]) {
  const ordered = [...reports].sort(newestFirst)
  const trends = areas.map(area => {
    const samples: { report: DriveReport, grade: Grade, practiceId?: string, event?: RatedEvent }[] = []
    for (const report of ordered) {
      const row = report.assessment.scores.find(item => item.area === area)
      if (!row?.grade) continue
      const score = attemptScore(row, report.assessment.events, report.retryFromTick)
      if (!score.grade) continue
      samples.push({ report, grade: score.grade, practiceId: score.practiceId, event: score.worst })
      if (samples.length === 5) break
    }
    const average = samples.length ? samples.reduce((sum, item) => sum + item.grade, 0) / samples.length : null
    const practice = samples.find(item => item.practiceId)
    // JSON restores the score and event list as separate objects. Several rules
    // can fire on the same tick, so match the finding as well as the timestamp.
    const evidence = practice?.event
    const practiceEvent = evidence && practice.report.assessment.events.find(event =>
      event.area === area && event.tick === evidence.tick && event.severity === evidence.severity && event.title === evidence.title)
    return { area, samples: samples.reverse(), average, practiceId:practice?.practiceId, practiceReport:practice?.report, practiceEvent }
  })
  const weakest = trends.filter(t => t.average !== null && t.practiceId).sort((a, b) => a.average! - b.average!)[0]
  return { trends, weakest }
}
