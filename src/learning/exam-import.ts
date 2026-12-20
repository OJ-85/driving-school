import { isPlainObject } from '../sim/drive-input'
import { examFailure } from './assessment'
import { examStagesFor, matchesExamStage, type ExamAttempt, type ExamReplaySummary } from './exam'
import { examStageTicks, validExamSummary } from './exam-replay-sync'
import { validSharedExam } from './exam-sync'
import type { SavedReplay } from './history'
import { ExamImportError, readBackupAnswers } from './save-format'

type Row = {key: IDBValidKey, value: unknown}
type BackupExam = {attempt: ExamAttempt, summaries?: ExamReplaySummary[], inputs: Map<number,SavedReplay>}

function sameExam(value:unknown,attempt:ExamAttempt) {
  return isPlainObject(value) && value.id === attempt.id && value.endedAt === attempt.endedAt &&
    value.ticks === attempt.ticks && (value.kind ?? 'short') === (attempt.kind ?? 'short') &&
    (isPlainObject(value.route) ? value.route.seed : undefined) === attempt.route?.seed
}

// A backup can predate recording support or lack individual inputs. Never
// interpret a missing stage as a zero-length drive or let an extra one slip in.
function validArchive({attempt,summaries,inputs}: BackupExam) {
  if (summaries === undefined) return !inputs.size
  const plan = examStagesFor(attempt.kind ?? 'short',attempt.route?.seed)
  if (!Array.isArray(summaries) || !summaries.length || summaries.length > plan.length ||
      (!attempt.reason && summaries.length !== plan.length)) return false
  let duration = 0, present = 0
  for (const [index,summary] of summaries.entries()) {
    if (summary?.scenarioId !== plan[index].id) return false
    if (!inputs.has(index)) {
      if (!validExamSummary(summary,attempt.ticks)) return false
      continue
    }
    const replay = inputs.get(index)!
    const ticks = examStageTicks({summary,replay})
    if (ticks === undefined || !matchesExamStage(replay,summary.scenarioId,attempt.route?.seed)) return false
    duration += ticks
    present++
  }
  if (present !== inputs.size || duration > attempt.ticks || (present === summaries.length && duration !== attempt.ticks)) return false
  if (!attempt.reason && summaries.some(s=>s.assessment.events.some(event=>event.severity === 'vaaratilanne'))) return false
  // The result records the lowest observed grade for each area, across all stages.
  return attempt.scores.every(({area,grade}) => {
    const grades = summaries.map(s => s.assessment.scores.find(score => score.area === area)?.grade)
      .filter(n => n != null)
    return grade === (grades.length ? Math.min(...grades) : null)
  })
}

export function backupExams(attempts: Row[], recordings: Row[]) {
  const exams = new Map<string,BackupExam>()
  for (const {key,value} of attempts) {
    if (!isPlainObject(value)) throw new ExamImportError()
    const row = {...value,answers:undefined}
    if (!validSharedExam(row) || key !== row.id || exams.has(key) || row.reason === '' ||
        (row.route && row.kind !== 'full') || (row.reason === null && examFailure(row.scores.map(s=>s.grade),false,false)))
      throw new ExamImportError()
    exams.set(key,{attempt:{...row,answers:readBackupAnswers(value.answers)},inputs:new Map()})
  }
  for (const {key,value} of recordings) {
    const id = Array.isArray(key) ? key[0] : key
    const exam = typeof id === 'string' && exams.get(id)
    if (!exam) throw new ExamImportError()
    if (Array.isArray(key)) {
      const index = key[1]
      if (key.length !== 2 || typeof index !== 'number' || !Number.isInteger(index) || exam.inputs.has(index))
        throw new ExamImportError()
      exam.inputs.set(index,value as SavedReplay)
    } else {
      if (exam.summaries || !Array.isArray(value)) throw new ExamImportError()
      exam.summaries = value
    }
  }
  for (const exam of exams.values()) if (!validArchive(exam)) throw new ExamImportError()
  return exams
}

// The file may only supply some stages. Check the combined duration and
// grades against the actual locally stored summaries before filling gaps.
export function mergeExamRecordings(saved: IDBObjectStore, exam: BackupExam, conflict: () => void) {
  const {attempt,summaries,inputs} = exam
  if (!summaries) return
  const id = attempt.id
  const header = saved.get(id)
  const stages = summaries.map((_,i)=>saved.get([id,i]))
  stages[stages.length-1].onsuccess = () => {
    const combined = new Map(inputs)
    stages.forEach((stage,i)=>{ if (stage.result !== undefined) combined.set(i,stage.result) })
    if (header.result !== undefined && header.result?.length !== summaries.length) return conflict()
    if (!validArchive({attempt,summaries:header.result ?? summaries,inputs:combined})) return conflict()
    try {
      if (header.result === undefined) saved.add(summaries,id)
      for (const [i,replay] of inputs) if (stages[i].result === undefined) saved.add(replay,[id,i])
    } catch { saved.transaction.abort() }
  }
}

export function sameResult(local: ExamAttempt, attempt: ExamAttempt) {
  return sameExam(local,attempt) && local.reason === attempt.reason && Array.isArray(local.scores) &&
    local.scores.length === attempt.scores.length &&
    attempt.scores.every(score=>local.scores.some(s=>s?.area === score.area && s.grade === score.grade))
}

// A concurrent self-assessment in another tab must survive the restore.
export function prepareExamImport(attempts: Row[], recordings: Row[]) {
  const exams = backupExams(attempts,recordings)
  return (history: IDBObjectStore, saved: IDBObjectStore, conflict: () => void) => {
    for (const [id,exam] of exams) {
      const {attempt} = exam
      const prior: IDBRequest<ExamAttempt | undefined> = history.get(id)
      prior.onsuccess = () => {
        const local = prior.result
        if (local && !sameResult(local,attempt)) return conflict()
        try {
          history.put(local ? {
            ...attempt,...local,
            answers:readBackupAnswers(local.answers) ?? attempt.answers,
            evidence:local.evidence ?? attempt.evidence,
            practiceId:local.practiceId ?? attempt.practiceId,
          } : attempt)
        } catch { history.transaction.abort() }
      }
      mergeExamRecordings(saved,exam,conflict)
    }
  }
}
