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
  ['A15','E1','A16','A17'], ['A24','D2','A21'], ['B1','B2'], ['B3','B4','A5'],
  ['B5','B6','B7'], ['C1','C2','C17'], ['C18','C19','C20','D1.1'],
  ['C32_2','C32_3','C32_4','C32_5','C34'], ['C37','C38','E2'],
  ['D1.1','D3.1','D2'], ['D4','D5','D6'], ['E22','E23','E24','E25'],
  ['H23.1','H23.2','A18','B7'],
]
function shuffled<T>(items: readonly T[], random: () => number) {
  const copy = [...items]
  for (let i=copy.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1))
    const value = copy[i]
    copy[i] = copy[j]
    copy[j] = value
  }
  return copy
}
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
