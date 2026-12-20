import { isPlainObject } from '../sim/drive-input'
import { examFailure } from './assessment'
import type { ExamAttempt } from './exam'
import { validExamArchive, type ExamArchive } from './exam-archive'
import { validSharedExam } from './exam-sync'
import type { SavedReplay } from './history'
import { ExamImportError, readBackupAnswers } from './save-format'

type Row = {key: IDBValidKey, value: unknown}

function sameExam(value:unknown,attempt:ExamAttempt) {
  return isPlainObject(value) && value.id === attempt.id && value.endedAt === attempt.endedAt &&
    value.ticks === attempt.ticks && (value.kind ?? 'short') === (attempt.kind ?? 'short') &&
    (isPlainObject(value.route) ? value.route.seed : undefined) === attempt.route?.seed
}

export function backupExams(attempts: Row[], recordings: Row[]) {
  const exams = new Map<string,ExamArchive>()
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
  for (const exam of exams.values()) if (!validExamArchive(exam)) throw new ExamImportError()
  return exams
}

// The file may only supply some stages. Check the combined duration and
// grades against the actual locally stored summaries before filling gaps.
export function mergeExamRecordings(saved: IDBObjectStore, exam: ExamArchive, conflict: () => void, repair = false) {
  const {attempt,summaries,inputs} = exam
  if (!summaries) return
  const id = attempt.id
  const header = saved.get(id)
  const stages = summaries.map((_,i)=>saved.get([id,i]))
  stages[stages.length-1].onsuccess = () => {
    // Only an explicit restore from a complete, matching file can replace
    // damaged data. A general import must still roll back on a conflict.
    const replaceIndex = repair && header.result !== undefined &&
      !validExamArchive({attempt,summaries:header.result,inputs:new Map()})
    const index = replaceIndex || header.result === undefined ? summaries : header.result
    if (index?.length !== summaries.length) return conflict()
    const combined = new Map(inputs)
    const writes = new Map(inputs)
    stages.forEach((stage,i)=>{
      if (stage.result === undefined) return
      if (repair && !validExamArchive({attempt,summaries:index,inputs:new Map([[i,stage.result]])})) return
      combined.set(i,stage.result)
      writes.delete(i)
    })
    if (!validExamArchive({attempt,summaries:index,inputs:combined})) return conflict()
    try {
      if (header.result === undefined) saved.add(summaries,id)
      else if (replaceIndex) saved.put(summaries,id)
      for (const [i,replay] of writes) {
        if (stages[i].result === undefined) saved.add(replay,[id,i])
        else saved.put(replay,[id,i])
      }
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
