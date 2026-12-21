import { lawReviewLabel,signGroupReviewDates,trafficActEditions } from '../content/law-reviews'
import { shuffled } from './shuffle'
import cards from '../content/sign-practice.json'
import names from '../content/traffic-signs.json'
import { signName, type SignId } from '../content/traffic-signs'
import { libraryText, signStudyCard } from '../content/sign-library-text'
import type { LessonLanguage } from '../content/lesson-translations'

export const signCards: Record<SignId,{alt:string,explanation:string}> = cards
export const signIds = Object.keys(names) as SignId[]
export const signPassKey = (id: SignId) => 'liikennemerkki/' + id
export function answerLabel(id: SignId, language: LessonLanguage = 'fi') {
  if (language !== 'fi') return signName(id, language)
  if (id === 'H23.1') return 'Risteävä pyörätie on kaksisuuntainen'
  if (id === 'H23.2') return 'Tämä pyörätie on kaksisuuntainen'
  return names[id]
}
export function signReference(id: SignId, language: LessonLanguage = 'fi') {
  const annex = {A:'3.1',B:'3.2',C:'3.3',D:'3.4',E:'3.5',F:'3.6',G:'3.7',H:'3.8',I:'3.9'} as const
  const source = trafficActEditions[language].title + ', ' + libraryText[language].annex + ' ' + annex[id[0] as keyof typeof annex] + ', ' + id.split('_')[0]
  const checked = signGroupReviewDates.get(id[0])
  return checked ? source + ' · ' + lawReviewLabel(checked,language) : source
}

const similar: SignId[][] = [
  ['A1.1','A1.2','A2.1','A2.2'], ['A3.1','A3.2'], ['A6','A7'],
  ['A9','A10','A12','A13','A14'], ['A20.1','A20.2','A20.3'],
  ['A21','A22.1','A22.2','A22.3','A22.4'], ['A25','A26','A27'],
  ['A28.1','A28.2','A28.3'], ['A29.1','A29.2'],
  ['A15','E1','A16','A17'], ['A24','D2','A21'], ['B1','B2'], ['B3','B4','A5'],
  ['B5','B6','B7'], ['C1','C2','C17'], ['C18','C19','C20','D1.1'],
  ['C3','C4','C5','C8','C9'], ['C6','C10','C11','C12'], ['C13','C14','C15','C16'],
  ['C21','C22','C23'], ['C24','C25','C26','C27'], ['C28','C29','C30','C31'],
  ['C32_2','C32_3','C32_4','C32_5','C32','C32_6','C32_7','C32_8','C32_9'],
  ['C32_4','C33','C34','C35','C36'], ['C37','C38','C39','C40','E2'],
  ['C41','C42','C43'], ['C44.1','C44.2','C38'], ['C45','C46'], ['E6','E7'],
  ['D1.1','D1.2','D1.3','D1.4','D1.5','D1.6','D1.7','D1.8','D1.9'],
  ['D3.1','D3.2','D3.3','D2'], ['D4','D5','D6','D7.1','D7.2'],
  ['C32_5','D10','D11'], ['D10_2','D11_2','D10_3','D11_3','D10_4','D11_4'], ['E22','E23','E24','E25'],
  ['H1','H2.1','H2.2','H2.3','H10'], ['H3','H4','H5'], ['H6','H7','H8'],
  ['H9.1','H9.2','H10','H11'], ['H12.1','H12.2','H12.3','H12.4','H12.5','H12.6'],
  ['H12.7','H12.13','H21'], ['H12.8','H12.9','H12.10','H12.11','H12.12','H12.14'],
  ['H13.1','H13.2','E2'], ['H17.1','H17.2','H17.3','H18'], ['H18','H19.1','H19.2','H20','H21'],
  ['H22.1','H22.2','B1','B2'], ['H23.1','H23.2','H27','A18','B7'], ['H24','H25'], ['H26','G21','G22'],
  ['E2','E3.1','E3.2','E3.3','E3.4','E3.5'], ['E4.1','E4.2','E4.3','E2'],
  ['E5','B3','B4'], ['E8','C41','C42'], ['E9.1','E9.2','E10.1','E10.2'],
  ['E11.1','E11.2','E12.1','E12.2','E7'], ['E13.1','E13.2','D5','E28'],
  ['E14.1','E14.2','D1.1','D1.3'], ['E15','E16','E17','E18'],
  ['F1.1','F1.2','F1.3','F2.1','F2.2','F2.3','F4.1','F4.2','F6','F9'],
  ['F3','F7.1','F7.2','F7.3','F7.4','F7.5','F7.6','F8.1','F8.2','F10','F11'],
  ['F4.1','F4.2','F5','F6','F15'], ['F10','F11','F12','F13','F14'],
  ['F13','F15','F16','F17'], ['F18.1','F18.2','F18.3','F18.4','F18.5'],
  ['F19','F20.1','F20.2','F21.1','F21.2','F22','F23'],
  ['F24.1','F24.2','F24.3','F25','F26','F27.1','F27.2'],
  ['F28','F29','F30','F31','F32','F33','F34','F35','F36'],
  ['F37','F38','F50','F51'], ['F39','F40','F41','F42','F47','F48'],
  ['F43','F44','F45','F49'], ['F46.1','F46.2','F47','F48'],
  ['F52','F53','F54.1','F54.2','F55.1','F55.2','F55.3','F55.4','F56.1','F56.2','F57.1','F57.2'],
  ['I1','I2.1','I2.2','I3.1','I3.2','I3.3','I4'],
  ['I5','I6','I7.1','I7.2','I8','I9','I11'],
  ['I10.1','I10.2','I12.1','I12.2','I3.3'], ['I13','I14','I15','I16','I17.1','I17.2','I18','I19'],
  ['G1','G2','G3','G4','G5','G42'], ['G7','G8','G6'], ['G9','G21','G22','E21'],
  ['G10','G11.1','G11.2','G11.3','G11.4'], ['G12','G16','G17','G18','G35','G36'],
  ['G13','G14','G15'], ['G19','G20','E2','E21'], ['G23','G24','G25','G26','G28'],
  ['G27','G39','G40','D9'], ['G29','G30','G31','G32','G33'], ['G37','G38'],
  ['G41.1','G41.2','G42','G4'],
  ['E19','E20','E21'], ['E24','E25','E26','E27','E28','E29'],
]

export interface SignQuestion {
  id: SignId
  choices: SignId[]
  answer?: SignId
}

function questionFor(id: SignId, random: () => number, language: LessonLanguage, confusedWith?: SignId): SignQuestion {
  const near = similar.flatMap(group => group.includes(id) ? group : [])
  const category = signIds.filter(other => other[0] === id[0])
  const choices = [id], labels = new Set([answerLabel(id, language)])
  const descriptions = new Set([signStudyCard(id,language).alt])
  for (const other of [confusedWith,...shuffled(near,random),...shuffled(category,random),...shuffled(signIds,random)]) {
    if (!other) continue
    const label = answerLabel(other, language), description = signStudyCard(other,language).alt
    if (labels.has(label) || descriptions.has(description)) continue
    choices.push(other)
    labels.add(label)
    descriptions.add(description)
    if (choices.length === 4) break
  }
  return {id,choices:shuffled(choices,random)}
}

export function signRound(pool: SignId[], passed: ReadonlySet<string>, random = Math.random, language: LessonLanguage = 'fi'): SignQuestion[] {
  const deck = shuffled([...new Set(pool)],random)
  const learned = (id: SignId) => passed.has(signPassKey(id))
  const questions = [...deck.filter(id => !learned(id)),...deck.filter(learned)].slice(0,8)
  return questions.map(id => questionFor(id,random,language))
}

export function retrySigns(previous: readonly SignQuestion[], language: LessonLanguage, random = Math.random) {
  const missed = previous.filter(q => q.answer && q.answer !== q.id)
  return shuffled(missed,random).map(q => questionFor(q.id,random,language,q.answer))
}
