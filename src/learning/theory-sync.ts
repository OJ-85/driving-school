import { theoryBank } from '../content/theory'
import { reviewIntervals } from './theory-review'

export const theoryIds = new Set(theoryBank.map(question => question.id))

export interface TheoryCard {
  id: string
  passed: boolean
  updated: number
  step: number | null
  dueDay: number
}

export function validTheoryCards(value: unknown): value is TheoryCard[] {
  if (!Array.isArray(value) || value.length > theoryIds.size) return false
  const seen = new Set<string>()
  return value.every(card => {
    if (!card || Object.keys(card).length !== 5 || !theoryIds.has(card.id) || seen.has(card.id) || typeof card.passed !== 'boolean' ||
        !Number.isSafeInteger(card.updated) || card.updated < 0 || card.updated > 8.64e15 ||
        !Number.isSafeInteger(card.dueDay) || Math.abs(card.dueDay) > 1e8) return false
    seen.add(card.id)
    return card.step === null ? card.dueDay === 0 : Number.isInteger(card.step) && card.step >= 0 && card.step < reviewIntervals.length
  })
}

// Independent devices may make changes at the same instant. Prefer an active,
/**
 * Cards for questions this build no longer has are dropped one by one, so removing or
 * renaming a question never blocks sync. Malformed or duplicated cards still reject the list.
 */
export function knownTheoryCards(value: unknown): TheoryCard[] | undefined {
  if (!Array.isArray(value) || value.length > 20000) return undefined
  if (!value.every(card => card && typeof card === 'object' && typeof card.id === 'string' && card.id.length <= 200)) return undefined
  const known = value.filter(card => theoryIds.has(card.id))
  return validTheoryCards(known) ? known : undefined
}

// earlier review on a tie. Passing a question is a separate, permanent mark.
export function mergeTheoryCard(local: TheoryCard | undefined, incoming: TheoryCard): TheoryCard {
  if (!local) return incoming
  // Older profiles only recorded the scheduled day and interval.
  const legacyOrder = !incoming.updated && !local.updated && incoming.step !== null && local.step !== null
    ? (incoming.dueDay - reviewIntervals[incoming.step]) - (local.dueDay - reviewIntervals[local.step]) : 0
  const order = incoming.updated - local.updated || legacyOrder ||
    Number(incoming.step !== null) - Number(local.step !== null) ||
    local.dueDay - incoming.dueDay || (local.step ?? 0) - (incoming.step ?? 0)
  return {...(order > 0 ? incoming : local), passed: local.passed || incoming.passed}
}
