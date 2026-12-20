import type { ExamAttempt, ExamEvidence } from './exam'
import type { Grade } from './assessment'
import { areas, failingExamGrade } from './areas'
import { readBackupAnswers } from './save-format'
import { isFailurePack } from '../content/failure-packs'

export type SharedExam = Omit<ExamAttempt,'answers'> & { answers?: (Grade | null)[] }
export const examPageSize = 40
export const validExamId = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(id)
export const validExamGrade = (n: unknown) => n === null || (typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 5)
const bounded = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max
export const validExamTime = (n: unknown): n is number => bounded(n,8.64e15)
const shortText = (s: unknown) => typeof s === 'string' && s.length <= 512

export function validEvidence(items: ExamEvidence[]) {
  if (!Array.isArray(items) || items.length > 2 * areas.length) return false
  const keys = new Set<string>()
  for (const item of items) {
    if (!item || typeof item !== 'object' || Object.keys(item).some(k => !['area','kind','scenarioId','fi','sv','en'].includes(k)) ||
      !areas.includes(item.area) || !['strength','improvement'].includes(item.kind) || !validExamId(item.scenarioId) ||
      !shortText(item.fi) || !item.fi || [item.sv,item.en].some(t => t !== undefined && (!t || !shortText(t)))) return false
    const key = item.area+'|'+item.kind
    if (keys.has(key)) return false
    keys.add(key)
  }
  return true
}

export function validSharedExam(value: unknown): value is SharedExam {
  if (!value || typeof value !== 'object') return false
  const row = value as SharedExam
  if (Object.keys(row).some(key => !['id','kind','endedAt','ticks','scores','reason','route','practicePacks','answers','evidence','practiceId'].includes(key)) ||
      !validExamId(row.id) || !validExamTime(row.endedAt) || !bounded(row.ticks,Number.MAX_SAFE_INTEGER) ||
      !(row.reason === null || (shortText(row.reason) && row.reason.trim())) || ![undefined,'short','full'].includes(row.kind)) return false
  if (!Array.isArray(row.scores) || row.scores.length !== areas.length ||
      !areas.every(area => row.scores.some(score => score && Object.keys(score).length === 2 && score.area === area && validExamGrade(score.grade)))) return false
  if (row.reason === null && failingExamGrade(row.scores.map(score=>score.grade))) return false
  return (row.route === undefined || (!!row.route && Object.keys(row.route).length === 2 && bounded(row.route.seed,0xffffffff) && shortText(row.route.description))) &&
    (row.practicePacks === undefined || (Array.isArray(row.practicePacks) && row.practicePacks.every(pack => typeof pack === 'string' && isFailurePack(pack)) && new Set(row.practicePacks).size === row.practicePacks.length)) &&
    (row.practiceId === undefined || validExamId(row.practiceId)) &&
    (row.evidence === undefined || validEvidence(row.evidence)) &&
    (row.answers === undefined || (Array.isArray(row.answers) && row.answers.length === areas.length && row.answers.every(validExamGrade)))
}

// Keep damaged rows in IndexedDB and in the raw export. A missing timestamp
// could fall anywhere in the sequence, including after the newest valid test.
export function readableExamHistory(rows: readonly unknown[]) {
  const attempts: ExamAttempt[] = []
  const damagedIds = new Set<string>()
  let latestDamage: number | undefined
  for (const value of rows) {
    const raw = value as Partial<ExamAttempt> | null
    const row = {...raw,answers:undefined}
    if (validSharedExam(row)) {
      attempts.push({...row,answers:readBackupAnswers(raw?.answers)})
    } else {
      const time = raw?.endedAt
      if (validExamId(raw?.id)) damagedIds.add(raw.id)
      latestDamage = validExamTime(time) ? Math.max(latestDamage ?? 0,time) : Infinity
    }
  }
  return {attempts,latestDamage,damagedIds}
}

export function packExam(attempt: ExamAttempt, includeEvidence = true, includePractice = includeEvidence): SharedExam {
  const {id,kind,endedAt,ticks,scores,reason,route,practicePacks} = attempt
  const answers = readBackupAnswers(attempt.answers)
  return {id,kind,endedAt,ticks,scores,reason,route,practicePacks,...(includeEvidence && attempt.evidence && {evidence:attempt.evidence}),
    ...(includePractice && attempt.practiceId && {practiceId:attempt.practiceId}),
    answers:answers && Array.from(answers.values())}
}

// The server accepts at most 40 attempts and 256 KiB of UTF-8 JSON per upload.
export function* examUploads(attempts: readonly ExamAttempt[], includeEvidence: boolean, includePractice = includeEvidence) {
  const encoder = new TextEncoder()
  const envelope = JSON.stringify(includePractice ? {attempts:[],withPractice:true} : {attempts:[]}).length
  let batch: SharedExam[] = [], bytes = envelope
  for (const attempt of attempts) {
    const row = packExam(attempt,includeEvidence,includePractice)
    const size = encoder.encode(JSON.stringify(row)).length
    if (batch.length && (batch.length === examPageSize || bytes + 1 + size > 256 * 1024)) {
      yield batch
      batch = []
      bytes = envelope
    }
    bytes += size + (batch.length ? 1 : 0)
    batch.push(row)
  }
  if (batch.length) yield batch
}

export function unpackExam(row: SharedExam): ExamAttempt {
  const {answers,...rest} = row
  return {...rest,...(answers && {answers:new Map(areas.map((area,i) => [area,answers[i]]))})}
}
