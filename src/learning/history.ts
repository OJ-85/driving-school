import { areas, assess, eventsFor, type Grade } from './assessment'
import { supportedReplayVersion, type Recording, type Session } from '../sim/replay'
import type { Input } from '../sim/vehicle'
import type { PracticeState } from '../sim/practice'

export interface DriveReport {
  id: string
  endedAt: number
  scenarioId: string
  title: string
  lesson?: number
  dailyDay?: number
  braking?: Pick<NonNullable<PracticeState['braking']>, 'entryKmh' | 'surface' | 'beforeBrake' | 'afterBrake'>
  ticks: number
  outcome: Exclude<Session['outcome'], 'driving'>
  assessment: ReturnType<typeof assess>
}

/** A drive that reached its goal without a dangerous situation counts as done practice (B-30). */
export function cleanFinish(report: Pick<DriveReport, 'outcome' | 'assessment'>) {
  return report.outcome === 'finished' && !report.assessment.events.some(event => event.severity === 'vaaratilanne')
}

export function newReportId() {
  // getRandomValues is also available on local-network HTTP previews.
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), word => word.toString(16).padStart(8, '0')).join('')
}

export function driveReport(s: Session, scenarioId: string, title: string, lesson?: number): DriveReport {
  if (s.outcome === 'driving') throw new Error('Ajoharjoitus on kesken.')
  const id = newReportId()
  const report: DriveReport = { id, endedAt: Date.now(), scenarioId, title, lesson, ticks: s.tick, outcome: s.outcome, assessment: assess(s) }
  if (report.assessment.events.length) {
    for (const language of ['sv','en'] as const) {
      const translated = eventsFor(s,language)
      report.assessment.events.forEach((event,i) => {
        const title = translated[i]?.title
        if (title && title !== event.title) (event.titles ??= {})[language] = title.slice(0,200)
      })
    }
  }
  if (s.world === 'course' && s.braking && s.outcome === 'finished') {
    const { entryKmh, surface, beforeBrake, afterBrake } = s.braking
    report.braking = { entryKmh, surface, beforeBrake, afterBrake }
  }
  return report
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
    const samples: { report: DriveReport, grade: Grade, practiceId?: string }[] = []
    for (const report of ordered) {
      const row = report.assessment.scores.find(item => item.area === area)
      if (row?.grade) samples.push({ report, grade: row.grade, practiceId: row.practiceId })
      if (samples.length === 5) break
    }
    const average = samples.length ? samples.reduce((sum, item) => sum + item.grade, 0) / samples.length : null
    const practiceId = samples.find(item => item.practiceId)?.practiceId
    return { area, samples: samples.reverse(), average, practiceId }
  })
  const weakest = trends.filter(t => t.average !== null && t.practiceId).sort((a, b) => a.average! - b.average!)[0]
  return { trends, weakest }
}
