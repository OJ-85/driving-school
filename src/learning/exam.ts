import { areas, assess, examFailure, type Area, type Grade } from './assessment'
import { newReportId, newestFirst } from './history'
import { drills } from '../sim/practice'
import { examVariants } from '../content/exam-scenarios'
import { activeExam, roadScenarios, steeredFiles } from '../content/road-scenarios'
import type { Recording, Session } from '../sim/replay'

export const examRoute = examVariants[activeExam]
export const examStages = [
  { id: drills.inspection.id, title: 'Lähtötarkastus', instruction: 'Valmistele auto ajoon ja päätä lähtötarkastus.' },
  { id: examRoute.id, title: examRoute.title, instruction: examRoute.brief },
]

export type ExamKind='short'|'full'
export const examNames={short:'Lyhyt koeajo',full:'Täysi koeajo'}
const drivingTasks=[
  steeredFiles['rural-entry'].scenarios.right,
  steeredFiles['rural-tour'].scenarios.standard,
  steeredFiles.signposted.scenarios.rantala,
  steeredFiles.parking.scenarios.square,
]
export const examPlans={
  short:examStages,
  full:[examStages[0],...drivingTasks.map(v=>({id:v.id,title:v.title,instruction:v.brief})),examStages[1]],
}

export function examStageTitle(id: string) {
  const variant = roadScenarios.examById.get(id)
  return variant !== undefined ? examVariants[variant].title : examPlans.full.find(stage => stage.id === id)?.title
}

export interface ExamStageResult {
  assessment: ReturnType<typeof assess>
  outcome: Session['outcome']
  record: Recording
  missedDirection?: boolean
}

export function finishExamStage(state:Session,record:Recording):ExamStageResult {
  const missedDirection=state.world==='signposted' && state.outcome==='off-route' &&
    state.events.some(e=>e.rule==='direction') && !state.events.some(e=>e.rule==='edge')
  return {assessment:assess(state),outcome:state.outcome,record,...(missedDirection && {missedDirection:true})}
}

export function examVerdict(stages: readonly ExamStageResult[],kind:ExamKind='short') {
  const scores = areas.map(area => {
    let grade: Grade | null = null
    for (const stage of stages) {
      const current = stage.assessment.scores.find(row => row.area === area)?.grade
      if (current != null && (grade === null || current < grade)) grade = current
    }
    return { area, grade }
  })
  const danger = stages.some(stage => stage.assessment.events.some(event => event.severity === 'vaaratilanne'))
  const unfinished=stages.some(stage=>stage.outcome!=='finished' && !(kind==='full' && stage.missedDirection))
  const reason = examFailure(scores.map(row => row.grade), danger, stages.some(stage => stage.outcome === 'collision'))
    ?? (unfinished ? 'Annettu tehtävä jäi kesken.' : null)
  const interrupted = danger || unfinished
  const plan=examPlans[kind]
  const drovePlan=stages.length===plan.length && stages.every((stage,i)=>stage.record.scenarioId===plan[i].id)
  return { scores, reason, complete: interrupted || drovePlan }
}

export type SelfAssessment = ReadonlyMap<Area, Grade | null>
export interface ExamAttempt {
  kind?: ExamKind // Attempts saved before the full exam are short exams.
  id: string
  endedAt: number
  ticks: number
  scores: ReturnType<typeof examVerdict>['scores']
  reason: string | null
  answers?: SelfAssessment
}

export function examAttempt(stages: readonly ExamStageResult[],kind:ExamKind='short'): ExamAttempt {
  const { scores, reason, complete } = examVerdict(stages,kind)
  if (!complete) throw new Error('Koeajo on kesken.')
  return { kind, id: newReportId(), endedAt: Date.now(), scores, reason,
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
