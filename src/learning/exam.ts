import { areas, assess, examFailure, type Area, type Grade } from './assessment'
import { newReportId, newestFirst } from './history'
import { generatedRoads,ruralRouteIndex } from '../content/generated-exam-roads'
import { drills } from '../sim/practice'
import { examVariants } from '../content/exam-scenarios'
import { activeExam, roadScenarios, steeredFiles } from '../content/road-scenarios'
import type { Recording, Session } from '../sim/replay'

export const examRoute = examVariants[activeExam]
export const examStages = [
  { id: drills.examInspection.id, title: drills.examInspection.title, instruction: drills.examInspection.brief },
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

export function examStagesFor(kind:ExamKind,seed?:number) {
  if(kind!=='full' || seed===undefined) return examPlans[kind]
  const choices=Math.floor((seed>>>0)/generatedRoads.length)
  const entry=steeredFiles['rural-entry'].scenarios, signs=steeredFiles.signposted.scenarios, parking=steeredFiles.parking.scenarios
  const tasks=[choices&1 ? entry.left : entry.right,steeredFiles['rural-tour'].scenarios.generated,
    choices&2 ? signs.koskela : signs.rantala,choices&4 ? parking.angled : parking.square]
  return [examStages[0],...tasks.map(v=>({id:v.id,title:v.title,instruction:v.brief})),examStages[1]]
}

export function examRoadDescription(seed:number) {
  const road=generatedRoads[ruralRouteIndex(seed)]
  return road.itinerary+' · '+(road.finishDistance/1000).toLocaleString('fi',{maximumFractionDigits:2})+' km'
}

export function nextExamSeed(previous?:number) {
  const candidate=crypto.getRandomValues(new Uint32Array(1))[0]
  return previous!==undefined && ruralRouteIndex(candidate)===ruralRouteIndex(previous) ? (candidate+1)>>>0 : candidate
}

export function examStageTitle(id: string) {
  if(id===drills.inspection.id) return 'Lähtötarkastus'
  const variant = roadScenarios.examById.get(id)
  return variant !== undefined ? examVariants[variant].title : roadScenarios.steeredById.get(id)?.variant.title ?? examPlans.full.find(stage => stage.id === id)?.title
}

export interface ExamStageResult {
  assessment: ReturnType<typeof assess>
  outcome: Session['outcome']
  record: Recording
  replacementCar?: boolean
  missedDirection?: boolean
}

export function finishExamStage(state:Session,record:Recording):ExamStageResult {
  const missedDirection=state.world==='signposted' && state.outcome==='off-route' &&
    state.events.some(e=>e.rule==='direction') && !state.events.some(e=>e.rule==='edge')
  const replacementCar=state.world==='course' && state.cabin.technical?.some(c=>c.fault && c.answer?.hold)
  return {assessment:assess(state),outcome:state.outcome,record,...(replacementCar && {replacementCar:true}),...(missedDirection && {missedDirection:true})}
}

export function examVerdict(stages: readonly ExamStageResult[],kind:ExamKind='short',seed?:number) {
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
  const unsafeDeparture=stages.some(stage=>stage.record.scenarioId===drills.examInspection.id && stage.outcome==='danger')
  const reason = unsafeDeparture ? 'Koe keskeytyi ennen ajoa. Hyväksyit viallisen tarkastuskohteen ajoon.' : examFailure(scores.map(row => row.grade), danger, stages.some(stage => stage.outcome === 'collision'))
    ?? (unfinished ? 'Annettu tehtävä jäi kesken.' : null)
  const interrupted = danger || unfinished
  const plan=examStagesFor(kind,seed)
  const drovePlan=stages.length===plan.length && stages.every((stage,i)=>stage.record.scenarioId===plan[i].id &&
    (seed===undefined || stage.record.scenarioId!==drills.examInspection.id || stage.record.seed===seed) &&
    (stage.record.scenarioId!==steeredFiles['rural-tour'].scenarios.generated.id || stage.record.seed===seed))
  return { scores, reason, complete: interrupted || drovePlan }
}

export type SelfAssessment = ReadonlyMap<Area, Grade | null>
export interface ExamAttempt {
  kind?: ExamKind // Attempts saved before the full exam are short exams.
  id: string
  route?: { seed:number, description:string }
  endedAt: number
  ticks: number
  scores: ReturnType<typeof examVerdict>['scores']
  reason: string | null
  answers?: SelfAssessment
}

export function examAttempt(stages: readonly ExamStageResult[],kind:ExamKind='short',seed?:number): ExamAttempt {
  const { scores, reason, complete } = examVerdict(stages,kind,seed)
  if (!complete) throw new Error('Koeajo on kesken.')
  const route=kind==='full' && seed!==undefined ? {seed,description:examRoadDescription(seed)+' · '+examStagesFor(kind,seed)[3].title} : undefined
  return { kind,...(route && {route}), id: newReportId(), endedAt: Date.now(), scores, reason,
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
