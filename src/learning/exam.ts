import { areas, assess, examFailure, translateSavedAssessment, type Area, type Grade } from './assessment'
import type { LessonLanguage } from '../content/lesson-translations'
import { newReportId, newestFirst, packReplay } from './history'
import { readBackupAnswers } from './save-format'
import { generatedRoads,ruralRouteIndex } from '../content/generated-exam-roads'
import { drills } from '../sim/practice'
import { examVariants } from '../content/exam-scenarios'
import { activeExam, roadScenarios, steeredFiles } from '../content/road-scenarios'
import type { Recording, Session } from '../sim/replay'
import { failurePacks, isFailurePack, type FailurePackId } from '../content/failure-packs'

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

export function examRoadDescription(seed:number, language:LessonLanguage = 'fi') {
  const road=generatedRoads[ruralRouteIndex(seed)]
  return road.itinerary+' · '+(road.finishDistance/1000).toLocaleString(language,{maximumFractionDigits:2})+' km'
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
  end?: Session

  replacementCar?: boolean
  missedDirection?: boolean
  interruptedPack?: FailurePackId
}

export function finishExamStage(state:Session,record:Recording):ExamStageResult & {end:Session} {
  const missedDirection=state.world==='signposted' && state.outcome==='off-route' &&
    state.events.some(e=>e.rule==='direction') && !state.events.some(e=>e.rule==='edge')
  const replacementCar=state.world==='course' && state.cabin.technical?.some(c=>c.fault && c.answer?.hold)
  const assessment = assess(state)
  let interruptedPack: FailurePackId | undefined
  if (state.outcome !== 'finished' && !missedDirection) {
    if (state.world === 'exam-road' && (state.parking || state.outcome === 'off-route')) interruptedPack = 'parking'
    else if (state.outcome === 'off-route') interruptedPack = assessment.events.find(event => event.tick === state.tick && event.practicePack)?.practicePack
  }
  return { assessment, outcome:state.outcome, record, end:state,
    ...(replacementCar && {replacementCar:true}),
    ...(missedDirection && {missedDirection:true}), ...(interruptedPack && {interruptedPack}) }
}

export function packExamStages(stages: readonly ReturnType<typeof finishExamStage>[]) {
  return stages.map(({record,end,assessment}) => {
    const eventText = (language: 'sv' | 'en') => translateSavedAssessment(assessment,end,language).events.map(({title,tip}) => ({title,tip}))
    return {
      summary:{scenarioId:record.scenarioId,ticks:record.inputs.length,assessment,sv:eventText('sv'),en:eventText('en')},
      replay:packReplay(record),
    }
  })
}
type PackedStage = ReturnType<typeof packExamStages>[number]
// Older summaries predate per-stage durations.
export type ExamReplaySummary = Omit<PackedStage['summary'],'ticks'> & {ticks?:number}
export type ExamReplayArchive = {summary:ExamReplaySummary,replay:PackedStage['replay']}[]

export function matchesExamStage(record:Pick<Recording,'scenarioId'|'seed'>,id:string,seed?:number) {
  return record.scenarioId === id &&
    (seed === undefined || id !== drills.examInspection.id || record.seed === seed) &&
    (id !== steeredFiles['rural-tour'].scenarios.generated.id || record.seed === seed)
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
  const reason = unsafeDeparture ? unsafeDepartureReason : examFailure(scores.map(row => row.grade), danger, stages.some(stage => stage.outcome === 'collision'))
    ?? (unfinished ? unfinishedReason : null)
  const interrupted = danger || unfinished
  const plan=examStagesFor(kind,seed)
  const drovePlan=stages.length===plan.length && stages.every((stage,i)=>matchesExamStage(stage.record,plan[i].id,seed))
  return { scores, reason, complete: interrupted || drovePlan }
}

export type SelfAssessment = ReadonlyMap<Area, Grade | null>
export interface ExamEvidence {
  area: Area
  kind: 'strength' | 'improvement'
  scenarioId: string
  fi: string
  sv?: string
  en?: string
}

export interface ExamAttempt {
  kind?: ExamKind // Attempts saved before the full exam are short exams.
  id: string
  route?: { seed:number, description:string }
  endedAt: number
  ticks: number
  scores: ReturnType<typeof examVerdict>['scores']
  reason: string | null
  practicePacks?: FailurePackId[]
  evidence?: ExamEvidence[]
  practiceId?: string
  answers?: SelfAssessment
}

export const unsafeDepartureReason = 'Koe keskeytyi ennen ajoa. Hyväksyit viallisen tarkastuskohteen ajoon.'
export const unfinishedReason = 'Annettu tehtävä jäi kesken.'

function stagePack(stage: ExamStageResult): FailurePackId {
  const id = stage.record.scenarioId
  if (id === drills.examInspection.id || id === drills.inspection.id) return 'inspection'
  switch (roadScenarios.steeredById.get(id)?.world) {
    case 'rural-entry': case 'rural-tour': return 'rural'
    case 'parking': return 'parking'
    default: return 'route'
  }
}

function failedStagePacks(stages: readonly ExamStageResult[], reason: string): FailurePackId[] {
  if (reason === unsafeDepartureReason) return ['inspection']
  const packs = new Set<FailurePackId>()
  if (reason === unfinishedReason) {
    for (const stage of stages) {
      if (stage.outcome !== 'finished' && !stage.missedDirection) packs.add(stage.interruptedPack ?? stagePack(stage))
    }
    return [...packs]
  }
  const danger = stages.some(stage => stage.assessment.events.some(event => event.severity === 'vaaratilanne'))
  for (const stage of stages) {
    const fallback = stagePack(stage)
    const severe = stage.assessment.events.filter(event => event.severity === (danger ? 'vaaratilanne' : 'vakava virhe'))
    for (const event of severe) packs.add(event.practicePack ?? fallback)
  }
  return [...packs]
}

export function recommendedExamPacks(attempt: ExamAttempt): FailurePackId[] {
  if (!attempt.reason) return []
  const stored = attempt.practicePacks?.filter(isFailurePack)
  if (stored?.length) return stored
  // Earlier attempts retained only the verdict and area grades.
  if (attempt.reason === unsafeDepartureReason) return ['inspection']
  const byArea: Record<Area, FailurePackId> = {
    [areas[0]]: 'handling', [areas[1]]: 'yielding', [areas[2]]: 'observation', [areas[3]]: 'route',
  }
  const packs = attempt.scores.filter(row => row.grade !== null && row.grade <= 2).map(row => byArea[row.area])
  if (attempt.reason === unfinishedReason || !packs.length) packs.push('route')
  return [...new Set(packs)]
}

function weakestExamArea(scores: ExamAttempt['scores']) {
  // Keep the first area in assessment order when grades are tied.
  return scores.filter((row): row is {area:Area,grade:Grade} => row.grade !== null && row.grade < 5)
    .sort((a,b) => a.grade - b.grade || areas.indexOf(a.area) - areas.indexOf(b.area))[0]
}

export function examRecommendation(attempt: ExamAttempt) {
  const weakest = weakestExamArea(attempt.scores)
  if (!weakest) return
  const defaults: Record<Area,FailurePackId> = {
    [areas[0]]:'handling', [areas[1]]:'yielding', [areas[2]]:'observation', [areas[3]]:'inspection',
  }
  return {area:weakest.area,grade:weakest.grade,practiceId:attempt.practiceId ?? failurePacks[defaults[weakest.area]].exercises[0]}
}

/** Match the saved advice to its graded event, even after JSON separated the score and event objects. */
export function examImprovement(attempt: ExamAttempt, advice: ExamEvidence,
  stages: readonly Pick<ExamReplaySummary, 'scenarioId' | 'assessment'>[]) {
  if (!attempt.answers || advice.kind !== 'improvement') return
  const grade = attempt.scores.find(row => row.area === advice.area)?.grade
  if (!grade || grade === 5) return
  const matches = stages.flatMap(({scenarioId,assessment}, index) => {
    if (scenarioId !== advice.scenarioId) return []
    const score = assessment.scores.find(row => row.area === advice.area)
    const worst = score?.worst
    if (!worst || score.grade !== grade || worst.area !== advice.area || worst.tip !== advice.fi) return []
    return assessment.events.flatMap((event, eventIndex) =>
      event.area === worst.area && event.tick === worst.tick && event.severity === worst.severity &&
      event.title === worst.title && event.tip === worst.tip && event.section === worst.section
        ? [{index, eventIndex, event, practiceId:score.practiceId}] : [])
  })
  // A stale summary or ambiguous event must never send the learner to a different finding.
  return matches.length === 1 ? matches[0] : undefined
}

function examEvidence(stages: readonly ExamStageResult[]): ExamEvidence[] {
  const selected = new Map<string,{grade:Grade, evidence:ExamEvidence}>()
  for (const {assessment,record,end} of stages) {
    const translated = end && {
      sv:translateSavedAssessment(assessment,end,'sv'), en:translateSavedAssessment(assessment,end,'en'),
    }
    for (const [i,row] of assessment.scores.entries()) {
      if (row.grade === null) continue
      const kind = row.worst ? 'improvement' : 'strength'
      const fi = row.worst?.tip ?? row.strength
      const key = row.area + '|' + kind
      const prior = selected.get(key)
      // Strengths tie at grade five. For mistakes a lower grade means a more severe event.
      if (!fi || (prior && prior.grade <= row.grade)) continue
      const item: ExamEvidence = {area:row.area,kind,scenarioId:record.scenarioId,fi}
      for (const language of ['sv','en'] as const) {
        const score = translated?.[language].scores[i]
        const text = score?.worst?.tip ?? score?.strength
        if (text && text !== fi) item[language] = text
      }
      selected.set(key,{grade:row.grade,evidence:item})
    }
  }
  return Array.from(selected.values(),row => row.evidence)
}

export function examAttempt(stages: readonly ExamStageResult[],kind:ExamKind='short',seed?:number): ExamAttempt {
  const { scores, reason, complete } = examVerdict(stages,kind,seed)
  if (!complete) throw new Error('Koeajo on kesken.')
  const route=kind==='full' && seed!==undefined ? {seed,description:examRoadDescription(seed)+' · '+examStagesFor(kind,seed)[3].title} : undefined
  const weakest = weakestExamArea(scores)
  const practiceId = weakest && stages.flatMap(stage => stage.assessment.scores)
    .find(row => row.area === weakest.area && row.grade === weakest.grade)?.practiceId
  return { kind,...(route && {route}), id: newReportId(), endedAt: Date.now(), scores, reason, evidence:examEvidence(stages),
    ...(practiceId && {practiceId}),
    ...(reason && {practicePacks: failedStagePacks(stages, reason)}),
    ticks: stages.reduce((total, stage) => total + stage.record.inputs.length, 0) }
}

export function examReadiness(attempts: readonly ExamAttempt[], latestDamage?: number) {
  return examReadinessDetails(attempts, latestDamage).streak
}

export function examReadinessDetails(attempts: readonly ExamAttempt[], latestDamage?: number) {
  const ids: string[] = []
  const result = (streak: number | null | 'damaged') => ({streak, ids})
  let passed = 0
  for (const attempt of [...attempts].sort(newestFirst)) {
    // A missing result cannot be counted as either a pass or a failure.
    // A newer failure or three newer passes settle the count independently.
    if (latestDamage !== undefined && attempt.endedAt <= latestDamage) return result('damaged')
    ids.push(attempt.id)
    if (!readBackupAnswers(attempt.answers)) return result(null)
    if (attempt.reason !== null) return result(passed)
    if (++passed === 3) return result(passed)
  }
  return result(latestDamage === undefined ? passed : 'damaged')
}
