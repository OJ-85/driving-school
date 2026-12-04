import { reviews } from './finlex-reviews.json'

export const trafficAct = {title:'Tieliikennelaki 729/2018', url:'https://www.finlex.fi/fi/lainsaadanto/2018/729'}

function reviewDates(kind:'rules'|'questions'|'signGroups') {
  return new Map<string,string>(reviews.flatMap(review =>
    Object.keys(review[kind] ?? {}).map(id=>[id,review.checked] as const)))
}
export const signGroupReviewDates = reviewDates('signGroups')
export const questionReviewDates = reviewDates('questions')
export const ruleReviewDates = reviewDates('rules')

export function lawReviewLabel(isoDate:string) {
  const day = new Date(isoDate+'T00:00:00Z').toLocaleDateString('fi-FI',{timeZone:'UTC'})
  return 'Lakiviite tarkistettu '+day
}
