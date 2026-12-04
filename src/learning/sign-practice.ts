import { shuffled } from './shuffle'
import cards from '../content/sign-practice.json'
import names from '../content/traffic-signs.json'
import type { SignId } from '../content/traffic-signs'

export const signCards: Record<SignId,{alt:string,explanation:string}> = cards
export const signIds = Object.keys(names) as SignId[]
export const signPassKey = (id: SignId) => 'liikennemerkki/' + id
export function answerLabel(id: SignId) {
  if (id === 'H23.1') return 'Risteävä pyörätie on kaksisuuntainen'
  if (id === 'H23.2') return 'Tämä pyörätie on kaksisuuntainen'
  return names[id]
}
export function signReference(id: SignId) {
  const annex = {A:'3.1',B:'3.2',C:'3.3',D:'3.4',E:'3.5',H:'3.8'} as const
  return 'Tieliikennelaki 729/2018, liite ' + annex[id[0] as keyof typeof annex] + ', ' + id.split('_')[0]
}

const similar: SignId[][] = [
  ['A1.1','A1.2','A2.1','A2.2'], ['A3.1','A3.2'], ['A6','A7'],
  ['A9','A10','A12','A13','A14'], ['A20.1','A20.2','A20.3'],
  ['A21','A22.1','A22.2','A22.3','A22.4'], ['A25','A26','A27'],
  ['A28.1','A28.2','A28.3'], ['A29.1','A29.2'],
  ['A15','E1','A16','A17'], ['A24','D2','A21'], ['B1','B2'], ['B3','B4','A5'],
  ['B5','B6','B7'], ['C1','C2','C17'], ['C18','C19','C20','D1.1'],
  ['C32_2','C32_3','C32_4','C32_5','C34'], ['C37','C38','E2'], ['E6','E7'],
  ['D1.1','D3.1','D2'], ['D4','D5','D6'], ['E22','E23','E24','E25'],
  ['H23.1','H23.2','A18','B7'],
  ['E9.1','E10.1','E6','E7'],
]

export interface SignQuestion {
  id: SignId
  choices: SignId[]
  answer?: SignId
}
export function signRound(pool: SignId[], passed: ReadonlySet<string>, random = Math.random): SignQuestion[] {
  const deck = shuffled([...new Set(pool)],random)
  const learned = (id: SignId) => passed.has(signPassKey(id))
  const questions = [...deck.filter(id => !learned(id)),...deck.filter(learned)].slice(0,8)
  return questions.map(id => {
    const near = similar.flatMap(group => group.includes(id) ? group : [])
    const category = signIds.filter(other => other[0] === id[0])
    const candidates = new Set([...shuffled(near,random),...shuffled(category,random),...shuffled(signIds,random)])
    candidates.delete(id)
    return {id,choices:shuffled([id,...[...candidates].slice(0,3)],random)}
  })
}
