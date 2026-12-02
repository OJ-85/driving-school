import { areas, assess, examFailure, type Area, type Grade } from './assessment'
import { newReportId, newestFirst } from './history'
import { drills } from '../sim/practice'
import { examVariants } from '../content/exam-scenarios'
import { activeExam, roadScenarios } from '../content/road-scenarios'
import type { Recording, Session } from '../sim/replay'

export const examRoute = examVariants[activeExam]
export const examStages = [
  { id: drills.inspection.id, title: 'Lähtötarkastus', instruction: 'Valmistele auto ajoon ja päätä lähtötarkastus.' },
  { id: examRoute.id, title: examRoute.title, instruction: examRoute.brief },
]

export function examStageTitle(id: string) {
  const variant = roadScenarios.examById.get(id)
  return variant !== undefined ? examVariants[variant].title : examStages.find(stage => stage.id === id)?.title
}

export interface ExamStageResult {
  assessment: ReturnType<typeof assess>
  outcome: Session['outcome']
  record: Recording
}

export function examVerdict(stages: readonly ExamStageResult[]) {
  const scores = areas.map(area => {
    let grade: Grade | null = null
    for (const stage of stages) {
      const current = stage.assessment.scores.find(row => row.area === area)?.grade
      if (current != null && (grade === null || current < grade)) grade = current
    }
    return { area, grade }
  })
  const danger = stages.some(stage => stage.assessment.events.some(event => event.severity === 'vaaratilanne'))
  const reason = examFailure(scores.map(row => row.grade), danger, stages.some(stage => stage.outcome === 'collision'))
    ?? (stages.some(stage => stage.outcome !== 'finished') ? 'Annettu tehtävä jäi kesken.' : null)
  const interrupted = danger || stages.some(stage => stage.outcome !== 'finished')
  return { scores, reason, complete: interrupted || stages.length === examStages.length }
}

export type SelfAssessment = ReadonlyMap<Area, Grade | null>
export interface ExamAttempt {
  id: string
  endedAt: number
  ticks: number
  scores: ReturnType<typeof examVerdict>['scores']
  reason: string | null
  answers?: SelfAssessment
}

export function examAttempt(stages: readonly ExamStageResult[]): ExamAttempt {
  const { scores, reason, complete } = examVerdict(stages)
  if (!complete) throw new Error('Koeajo on kesken.')
  return { id: newReportId(), endedAt: Date.now(), scores, reason,
    ticks: stages.reduce((total, stage) => total + stage.record.inputs.length, 0) }
}

export function examReadiness(attempts: readonly ExamAttempt[]) {
  let passed = 0
  for (const attempt of [...attempts].sort(newestFirst)) {
    if (!attempt.answers) return null
    if (attempt.reason !== null) break
    if (++passed === 3) break
  }
  return passed
}
