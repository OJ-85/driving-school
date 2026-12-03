import { areas } from './areas'

// The order of areas in version 1 is part of the shared-link format.
export interface InstructorSnapshot {
  version: 1
  created: number
  drives: number
  grades: number[][]
  observations: { area: number, title: string, count: number }[]
}

export function snapshotFragment(snapshot: InstructorSnapshot) {
  const bytes = new TextEncoder().encode(JSON.stringify(snapshot))
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
}

export function readSnapshot(fragment: string): InstructorSnapshot | undefined {
  if (!fragment.length || fragment.length > 12000 || !/^[A-Za-z0-9_-]+$/.test(fragment)) return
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
          typeof note.title !== 'string' || !note.title.trim() || note.title.length > 200) return
    }
    return row
  } catch { return }
}
