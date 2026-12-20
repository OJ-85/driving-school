import { theoryBank } from '../content/theory'
import { validTheorySchedule, type TheoryCard } from './theory-review'
export { mergeTheoryCard, type TheoryCard } from './theory-review'

export const theoryIds = new Set(theoryBank.map(question => question.id))

export function validTheoryCards(value: unknown): value is TheoryCard[] {
  if (!Array.isArray(value) || value.length > theoryIds.size) return false
  const seen = new Set<string>()
  return value.every(card => {
    if (!card || Object.keys(card).length !== 5 || !theoryIds.has(card.id) || seen.has(card.id) || typeof card.passed !== 'boolean' ||
        !validTheorySchedule(card)) return false
    seen.add(card.id)
    return true
  })
}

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
