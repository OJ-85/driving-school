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
