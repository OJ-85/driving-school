import type { AssistSettings } from '../sim/driver-assists'
import type { LessonLanguage } from '../content/lesson-translations'
import type { EntrySpeed } from '../content/braking-surfaces'
import { theoryBank, type TheoryQuestion, type TheoryKind } from '../content/theory'
import { hazardClips } from './hazard-clips'
import { defaultSeed } from '../sim/replay'
import { shuffled } from './shuffle'
import { reviewDay, theoryPassKey, type TheoryReview } from './theory-review'

export const theoryKinds: TheoryKind[] = ['text','picture','risk']
export const answers = (q: TheoryQuestion) => q.kind === 'picture' ? ['Kyllä','Ei'] : q.choices

export interface TheoryDrive {
  id:string
  goal:string
  assists?:AssistSettings
  entryKmh?:EntrySpeed
  seed?:number
}

const pictureDriveGoal = {
  fi:'Aja kuvan liikennetilanne itse kuljettajan paikalta.',
  sv:'Kör själv trafiksituationen som visas på bilden.',
  en:'Drive through the situation shown in the picture.',
}

export function recommendedTheoryDrive(q: TheoryQuestion, language:LessonLanguage = 'fi'):TheoryDrive {
  if (q.kind === 'text') return {id:q.driveId,goal:q.driveGoal,seed:q.inspectionSeed}
  if (q.kind === 'picture' && q.scene.inspectionSeed !== undefined) {
    const goal = {fi:'Tee kuvan kuntotarkastus ja päätä, vaatiiko havainto korjausta ennen ajoa.',
      sv:'Gör kontrollen på bilden och avgör om något måste åtgärdas före körning.',
      en:'Inspect the component shown and decide whether it needs attention before driving.'}
    return {id:q.scene.scenarioId, seed:q.scene.inspectionSeed, goal:goal[language]}
  }
  if (q.kind === 'picture') {
    const {scenarioId:id, assists, entryKmh, sourceClip} = q.scene
    // A picture normally uses the authored scene. A still taken from a different
    // traffic variant must use that clip's timing, even on a repeated attempt.
    const clip = sourceClip && hazardClips.find(entry => entry.id === sourceClip)
    if (sourceClip && (!clip || clip.scenarioId !== id)) throw Error('Kuvan lähdeajo puuttuu: ' + q.id)
    return {id,assists,entryKmh,seed:clip ? clip.seed : defaultSeed(id),goal:pictureDriveGoal[language]}
  }
  const clip = hazardClips.find(entry => entry.id === q.scene.clip)
  if (!clip) throw Error('Teoriakysymyksen ajo puuttuu: ' + q.id)
  const goal = {fi:'Aja sama liikennetilanne itse kuljettajan paikalta.',sv:'Kör själv trafiksituationen som visas i klippet.',en:'Drive through the situation shown in the clip.'}
  return {id:clip.scenarioId,seed:clip.seed,goal:goal[language]}
}

export interface TheoryItem {
  question: TheoryQuestion
  order: number[]
  answer?: number
}

interface RoundOptions {
  pool?: TheoryQuestion[]
  reviews?: ReadonlyMap<string,TheoryReview>
  dueOnly?: boolean
  day?: number
  random?: () => number
}

export function theoryRound(passed: ReadonlySet<string>, {
  pool = theoryBank, reviews = new Map<string,TheoryReview>(), day = reviewDay(), random = Math.random, dueOnly = false,
}: RoundOptions = {}): TheoryItem[] {
  const eligible = shuffled(pool,random).filter(q => {
    const review=reviews.get(q.id)
    return review ? review.dueDay<=day : !dueOnly
  })
  eligible.sort((a,b) => {
    const first = reviews.get(a.id), second = reviews.get(b.id)
    if (first && second) return first.dueDay-second.dueDay
    if (first || second) return first ? -1 : 1
    return Number(passed.has(theoryPassKey(a.id)))-Number(passed.has(theoryPassKey(b.id)))
  })
  // A review session can consist entirely of one format. Keep the oldest
  // appointments first, with random order only among questions due on the same day.
  if(dueOnly) return eligible.slice(0,6).map(question=>theoryItem(question,random))
  const decks = theoryKinds.map(kind => eligible.filter(q => q.kind === kind).slice(0,2))
  const selected = [0,1].flatMap(i => shuffled(decks.flatMap(deck => deck[i] ? [deck[i]] : []),random))
  // Fill a missing format's places with eligible cards instead of showing an upcoming review early.
  if (selected.length < 6) selected.push(...eligible.filter(q => !selected.includes(q)).slice(0,6-selected.length))
  return selected.map(question => theoryItem(question,random))
}

export function theoryItem(question: TheoryQuestion, random: () => number): TheoryItem {
  const indices = answers(question).map((_,i) => i)
  return {question,order:question.kind === 'picture' ? indices : shuffled(indices,random)}
}

export function submitTheory(item: TheoryItem, answer: number) {
  if (item.answer !== undefined || !item.order.includes(answer)) return false
  item.answer = answer
  return true
}
