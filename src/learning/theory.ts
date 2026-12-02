import { theoryBank, type TheoryQuestion, type TheoryKind } from '../content/theory'
import { hazardClips } from './hazard-clips'
import { shuffled } from './shuffle'

export const theoryPassKey = (id: string) => 'teoria/' + id
export const theoryKinds: TheoryKind[] = ['text','picture','risk']
export const answers = (q: TheoryQuestion) => q.kind === 'picture' ? ['Kyllä','Ei'] : q.choices

export function recommendedTheoryDrive(q: TheoryQuestion) {
  if (q.kind === 'text') return {id:q.driveId,goal:q.driveGoal}
  const clip = hazardClips.find(entry => entry.id === q.scene.clip)
  if (!clip) throw Error('Teoriakysymyksen ajo puuttuu: ' + q.id)
  return {id:clip.scenarioId,goal:'Aja sama liikennetilanne itse kuljettajan paikalta.'}
}

export interface TheoryItem {
  question: TheoryQuestion
  order: number[]
  answer?: number
}

export function theoryRound(passed: ReadonlySet<string>, pool = theoryBank, random = Math.random): TheoryItem[] {
  const decks = theoryKinds.map(kind => {
    const deck = shuffled(pool.filter(q => q.kind === kind),random)
    const learned = (q: TheoryQuestion) => passed.has(theoryPassKey(q.id))
    return [...deck.filter(q => !learned(q)),...deck.filter(learned)].slice(0,2)
  })
  // Each half of a full round contains one question in each format.
  return [0,1].flatMap(i => shuffled(decks.flatMap(deck => deck[i] ? [deck[i]] : []),random)).map(question => {
    const indices = answers(question).map((_,i) => i)
    return {question,order:question.kind === 'picture' ? indices : shuffled(indices,random)}
  })
}

export function submitTheory(item: TheoryItem, answer: number) {
  if (item.answer !== undefined || !item.order.includes(answer)) return false
  item.answer = answer
  return true
}
