import { areas } from './areas'

export type ObservationTitles = Partial<Record<'sv' | 'en', string>>

// The order of areas in version 1 is part of the shared-link format.
export interface InstructorSnapshot {
  version: 1
  created: number
  drives: number
  grades: number[][]
  observations: { area: number, title: string, count: number, titles?: ObservationTitles }[]
}

const fragmentLimit = 12000

function encode(snapshot: InstructorSnapshot) {
  const bytes = new TextEncoder().encode(JSON.stringify(snapshot))
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function snapshotFragment(snapshot: InstructorSnapshot) {
  const full = encode(snapshot)
  if (full.length <= fragmentLimit) return full
  // Keep the original report readable by existing version 1 readers.
  return encode({ ...snapshot, observations: snapshot.observations.map(({area,title,count}) => ({area,title,count})) })
}

function validTitle(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 200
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
      if (note.titles !== undefined && (!note.titles || typeof note.titles !== 'object' || Array.isArray(note.titles) ||
          Object.entries(note.titles).some(([lang, title]) => (lang !== 'sv' && lang !== 'en') || !validTitle(title)))) return
    }
    return row
  } catch { return }
}
