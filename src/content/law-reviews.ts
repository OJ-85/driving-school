import { reviews } from './finlex-reviews.json'
import type { LessonLanguage } from './lesson-translations'

export const trafficAct = {title:'Tieliikennelaki 729/2018', url:'https://www.finlex.fi/fi/lainsaadanto/2018/729'}

export const trafficActEditions = {
  fi: {...trafficAct, language:'fi'},
  sv: {title:'Vägtrafiklag 729/2018', url:'https://www.finlex.fi/sv/lagstiftning/2018/729', language:'sv'},
  en: {title:'Road Traffic Act 729/2018 (in Finnish)', url:trafficAct.url, language:'fi'},
}

const sections: Record<string, {sv:string, en:string}> = {
  '24 §': {sv:'24 §', en:'section 24'},
  '27 §': {sv:'27 §', en:'section 27'},
  '27 §, 1 mom.': {sv:'27 § 1 mom.', en:'section 27, subsection 1'},
  '27 §, 2 mom.': {sv:'27 § 2 mom.', en:'section 27, subsection 2'},
  '24 §, 2 mom., 1 kohta': {sv:'24 § 2 mom. 1 punkten', en:'section 24, subsection 2, point 1'},
  '48 §': {sv:'48 §', en:'section 48'},
  '3 §': {sv:'3 §', en:'section 3'},
  '21 ja 22 §': {sv:'21 och 22 §', en:'sections 21 and 22'},
  '21, 22, 24 ja 48 § sekä merkinnät K3, L4 ja M1': {sv:'21, 22, 24 och 48 § samt vägmarkeringarna K3, L4 och M1', en:'sections 21, 22, 24 and 48 and road markings K3, L4 and M1'},
  '48 § sekä merkit B5 ja D2': {sv:'48 § samt märkena B5 och D2', en:'section 48 and signs B5 and D2'},
  'Merkki B5': {sv:'Märke B5', en:'Sign B5'},
  'Merkki D2': {sv:'Märke D2', en:'Sign D2'},
  'Harjoituksen havainnointitavoite': {sv:'Övningens observationsmål', en:'Observation objective in this exercise'},
  'Harjoituksen ajolinja': {sv:'Övningens körlinje', en:'Driving line in this exercise'},
  'Harjoituksen reitti': {sv:'Övningens rutt', en:'Route in this exercise'},
  '24 §, 1 mom.': {sv:'24 § 1 mom.', en:'section 24, subsection 1'},
  '24 ja 25 §': {sv:'24 och 25 §', en:'sections 24 and 25'},
  '25 § ja liite 3.2, B5': {sv:'25 § och bilaga 3.2, B5', en:'section 25 and Annex 3.2, B5'},
  '25 § ja liite 3.2, B6': {sv:'25 § och bilaga 3.2, B6', en:'section 25 and Annex 3.2, B6'},
  '28 § 1 mom.': {sv:'28 § 1 mom.', en:'section 28, subsection 1'},
  'Liite 3.2, B6': {sv:'Bilaga 3.2, B6', en:'Annex 3.2, B6'},
  'liite 3.2, B5 ja liite 4.2, L2': {sv:'bilaga 3.2, B5 och bilaga 4.2, L2', en:'Annex 3.2, B5 and Annex 4.2, L2'},
  'liite 3.2, B6 ja liite 4.2, L1': {sv:'bilaga 3.2, B6 och bilaga 4.2, L1', en:'Annex 3.2, B6 and Annex 4.2, L1'},
  'Harjoituksen havainnointitehtävä': {sv:'Övningens observationsuppgift', en:'Observation task in this exercise'},
  'Harjoituksen turvaväli risteyksessä': {sv:'Övningens säkerhetsavstånd i korsningen', en:'Junction clearance in this exercise'},
}

export function sectionLabel(section:string, language:LessonLanguage) {
  return language === 'fi' ? section : sections[section]?.[language] ?? section
}

function reviewDates(kind:'rules'|'questions'|'signGroups') {
  return new Map<string,string>(reviews.flatMap(review =>
    Object.keys(review[kind] ?? {}).map(id=>[id,review.checked] as const)))
}
export const signGroupReviewDates = reviewDates('signGroups')
export const questionReviewDates = reviewDates('questions')
export const ruleReviewDates = reviewDates('rules')

export function lawReviewLabel(isoDate:string, language:LessonLanguage = 'fi') {
  const day = new Date(isoDate+'T00:00:00Z').toLocaleDateString({fi:'fi-FI',sv:'sv-FI',en:'en-GB'}[language],{timeZone:'UTC'})
  return {fi:'Lakiviite tarkistettu ',sv:'Laghänvisningen kontrollerad ',en:'Legal reference checked '}[language] + day
}
