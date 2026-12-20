import { areas, type Area } from './areas'
import type { Grade } from './assessment'
import type { DriveReport } from './history'

/**
 * Version of the "Lataa omat tiedot" export file. Bump it when the file shape changes and add a
 * step to `exportMigrations` that turns version N-1 into version N, so older files still import.
 */
export const exportVersion = 1
type ExportFile = { format: 'ajovuoro', version: number, [key: string]: unknown }
const exportMigrations: Record<number, (file: ExportFile) => ExportFile> = {}

export class NewerExportError extends Error {}
export class DriveImportError extends Error {}
export class ExamImportError extends Error {}

// A blank or partial legacy object is still a pending reflection. Only an
// explicit null means that the learner chose "unable to assess" for an area.
export function readBackupAnswers(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return
  const answers = new Map<Area,Grade | null>()
  for (const area of areas) {
    const grade: unknown = value instanceof Map ? value.get(area) : (value as Record<string,unknown>)[area]
    if (grade !== null && grade !== 1 && grade !== 2 && grade !== 3 && grade !== 4 && grade !== 5) return
    answers.set(area,grade)
  }
  return answers
}

export function migrateExport(value: unknown): ExportFile {
  const file = value as ExportFile
  if (!file || typeof file !== 'object' || file.format !== 'ajovuoro' || !Number.isSafeInteger(file.version) || file.version < 1)
    throw new Error('Tuntematon tiedostomuoto.')
  if (file.version > exportVersion) throw new NewerExportError('Tiedosto on tehty uudemmalla versiolla.')
  let current = file
  while (current.version < exportVersion) {
    const step = exportMigrations[current.version + 1]
    if (!step) throw new Error('Tiedostomuotoa ei voi päivittää.')
    current = { ...step(current), version: current.version + 1 }
  }
  return current
}

type Assessment = DriveReport['assessment']
type Score = Assessment['scores'][number]

/**
 * Saved and synced drives store one score per assessment area. A drive saved before an area was
 * added lacks that row: give it an ungraded row so the drive stays readable after the area list grows.
 */
export function withAllAreas(assessment: Assessment): Assessment {
  if (assessment.scores.length === areas.length && assessment.scores.every((score, i) => score.area === areas[i])) return assessment
  const scores = areas.map(area => assessment.scores.find(score => score.area === area) ?? ({ area, grade: null } as Score))
  return { ...assessment, scores }
}
