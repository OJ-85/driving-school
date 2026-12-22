import { areas } from './areas'

export type ReportTitles = Partial<Record<'sv' | 'en', string>>

// The order of areas in version 1 is part of the shared-link format.
export interface InstructorSnapshot {
  version: 1
  created: number
  drives: number
  grades: number[][]
  observations: { area: number, title: string, count: number, titles?: ReportTitles }[]
  /** Added later and optional, so older links stay readable. Newest first, at most five. */
  recent?: RecentDrive[]
  /** Opt-in on dated links only. No replay, drive identifier or practice settings. */
  recommendation?: PracticeRecommendation
  /** Also optional: lessons finished on the learning path and the latest driving test. */
  lessons?: LessonProgress
  exam?: ExamSummary
}

export interface LessonProgress { done: number, total: number }
export interface ExamSummary { ended: number, kind: 'short' | 'full', passed: boolean | null, attempts: number }

export interface RecentDrive { title: string, titles?: ReportTitles, ended: number, outcome: string, faults: number, lesson?: number, retry?:true, partial?:true }
export interface PracticeRecommendation { area: number, title: string, titles?: ReportTitles, lesson?: number }

const fragmentLimit = 12000

function encode(snapshot: InstructorSnapshot) {
  const bytes = new TextEncoder().encode(JSON.stringify(snapshot))
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function snapshotFragment(snapshot: InstructorSnapshot) {
  const full = encode(snapshot)
  if (full.length <= fragmentLimit) return full
  // Keep the original report readable by existing version 1 readers.
  const plain = { ...snapshot, observations: snapshot.observations.map(({area,title,count}) => ({area,title,count})),
    recent: snapshot.recent?.map(({titles: _titles, ...drive}) => drive) }
  if (plain.recommendation) {
    const { titles: _titles, ...practice } = plain.recommendation
    plain.recommendation = practice
  }
  const shorter = encode(plain)
  if (shorter.length <= fragmentLimit) return shorter
  const { recent: _recent, ...core } = plain
  return encode(core)
}

function validTitle(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 200
}

function validTranslations(titles: unknown) {
  return titles === undefined || (titles !== null && typeof titles === 'object' && !Array.isArray(titles) &&
    Object.entries(titles).every(([lang, title]) => (lang === 'sv' || lang === 'en') && validTitle(title)))
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
}

export function readSnapshot(fragment: string): InstructorSnapshot | undefined {
  if (!fragment.length || fragment.length > fragmentLimit || !/^[A-Za-z0-9_-]+$/.test(fragment)) return
  try {
    const binary = atob(fragment.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
    const row = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (row?.version !== 1 || !integer(row.created, 0, 8640000000000000) ||
        !integer(row.drives, 1, Number.MAX_SAFE_INTEGER)) return
    const limit = Math.min(row.drives, 5)
    if (!Array.isArray(row.grades) || row.grades.length !== areas.length ||
        !row.grades.every((sample: unknown) => Array.isArray(sample) && sample.length <= limit &&
          sample.every(grade => integer(grade, 1, 5)))) return
    if (!Array.isArray(row.observations) || row.observations.length > 5) return
    for (const note of row.observations) {
      if (!integer(note?.area, 0, areas.length - 1) || !integer(note.count, 2, limit) ||
          !validTitle(note.title)) return
      if (!validTranslations(note.titles)) return
    }
    if (row.recent !== undefined && (!Array.isArray(row.recent) || row.recent.length > 5 || !row.recent.every((drive: RecentDrive) =>
      validTitle(drive?.title) && validTranslations(drive.titles) && (drive.retry === undefined || drive.retry === true) &&
      (drive.partial === undefined || drive.partial === true && drive.retry === undefined) &&
      integer(drive.ended, 0, 8640000000000000) && typeof drive.outcome === 'string' &&
      /^[a-z-]{1,30}$/.test(drive.outcome) && integer(drive.faults, 0, 999) && (drive.lesson === undefined || integer(drive.lesson, 1, 99))))) return
    const practice = row.recommendation
    if (practice !== undefined && (!integer(practice?.area, 0, areas.length - 1) || !row.grades[practice.area].length ||
        !validTitle(practice.title) || !validTranslations(practice.titles) ||
        (practice.lesson !== undefined && !integer(practice.lesson, 1, 99)))) return
    if (row.lessons !== undefined && !(integer(row.lessons?.total, 1, 99) && integer(row.lessons.done, 0, row.lessons.total))) return
    if (row.exam !== undefined && !(integer(row.exam?.ended, 0, 8640000000000000) && (row.exam.kind === 'short' || row.exam.kind === 'full') &&
      (row.exam.passed === null || typeof row.exam.passed === 'boolean') && integer(row.exam.attempts, 1, 9999))) return
    return row
  } catch { return }
}
