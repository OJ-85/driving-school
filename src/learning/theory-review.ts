export interface TheoryReview {
  id: string
  dueDay: number
  step: number
}

const dayMs = 86_400_000
export const reviewIntervals = [1,3,7] as const
export const theoryPassKey = (id: string) => 'teoria/' + id

// Encode local calendar dates as whole days, including across daylight-saving changes.
export function reviewDay(date = new Date()) {
  return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()) / dayMs
}

export function reviewDateLabel(day: number, language = 'fi-FI') {
  return new Date(day*dayMs).toLocaleDateString(language,{timeZone:'UTC'})
}

export function nextTheoryReview(id: string, previous: TheoryReview | undefined, correct: boolean, day: number): TheoryReview | undefined {
  if (!correct) return {id,step:0,dueDay:day+reviewIntervals[0]}
  if (!previous || day < previous.dueDay) return previous
  const step = previous.step+1
  if (step === reviewIntervals.length) return undefined
  return {id,step,dueDay:day+reviewIntervals[step]}
}

export interface TheoryCard {
  id: string
  passed: boolean
  updated: number
  step: number | null
  dueDay: number
}

export function validTheorySchedule(card: TheoryCard) {
  return Number.isSafeInteger(card.updated) && card.updated >= 0 && card.updated <= 8.64e15 &&
    Number.isSafeInteger(card.dueDay) && Math.abs(card.dueDay) <= 1e8 &&
    (card.step === null ? card.dueDay === 0 : Number.isInteger(card.step) && card.step >= 0 && card.step < reviewIntervals.length)
}

// Prefer an active, earlier review on a tie. A correct answer earns a permanent mark.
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
