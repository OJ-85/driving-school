import { theoryBank, type TheoryKind } from '../content/theory'
import { answers, theoryItem, theoryKinds, type TheoryItem } from './theory'
import { shuffled } from './shuffle'

import { theoryExamKey } from './theory-exam-key'
export { theoryExamKey }
export const examMinutes = 30
export const sections: Record<TheoryKind,{count:number,minimum:number}> = {
  text:{count:15,minimum:11}, picture:{count:50,minimum:43}, risk:{count:5,minimum:4},
}
export interface TheoryExam {
  ended?: 'expired' | 'submitted'
  items: TheoryItem[]
  marked?: number[]
  deadline: number
  index: number
}

export interface ExamRetryItem {
  index:number
  item:TheoryItem
}

// Keep practice out of the timed attempt and its backup. Try mistakes first,
// then skipped questions, retaining the original numbers within each group.
export function examRetryRound(exam:TheoryExam, previous:ExamRetryItem[] = []):ExamRetryItem[] {
  if (!exam.ended) return []
  const source = previous.length ? previous : exam.items.map((item,index)=>({item,index}))
  const missed = source.filter(({item})=>item.answer !== item.question.correct)
  return missed.sort((a,b)=>Number(a.item.answer === undefined)-Number(b.item.answer === undefined))
    .map(({item,index})=>({index,item:theoryItem(item.question,Math.random)}))
}

export function examRetryProgress(round:ExamRetryItem[],total:number) {
  const pending = round.findIndex(({item})=>item.answer === undefined)
  const remaining = round.length ? round.filter(({item})=>item.answer !== item.question.correct).length : total
  return {pending,remaining,correct:total-remaining}
}
export function newTheoryExam(now: number, random = Math.random): TheoryExam {
  const items = theoryKinds.flatMap(kind => {
    const pool = theoryBank.filter(q => q.kind === kind)
    const {count} = sections[kind]
    if (pool.length < count) throw Error('Kysymyksiä ei ole tarpeeksi.')
    return shuffled(pool,random).slice(0,count).map(q => theoryItem(q,random))
  })
  return {items,deadline:now + examMinutes*60000,index:0}
}
// Completion is independent of correctness. Keep the original question numbers.
export function examProgress(items: TheoryItem[]) {
  return theoryKinds.map(kind => {
    const remaining = items.flatMap((item,i) => item.question.kind === kind && item.answer === undefined ? [i] : [])
    return {kind, count:sections[kind].count, remaining}
  })
}
export function nextUnanswered({items,index}: TheoryExam) {
  for (let offset=1; offset<items.length; offset++) {
    const next = (index+offset)%items.length
    if (items[next].answer === undefined) return next
  }
}
// Marks belong to this attempt, independently of answers and spaced review.
export function markCurrentQuestion(exam:TheoryExam,checked:boolean) {
  if(exam.ended) return
  const marks=new Set(exam.marked)
  if(checked) marks.add(exam.index)
  else marks.delete(exam.index)
  if(marks.size) exam.marked=[...marks].sort((a,b)=>a-b)
  else delete exam.marked
}
export function nextMarked({marked,index}:TheoryExam) {
  return marked?.find(i=>i>index) ?? marked?.find(i=>i<index)
}
export function gradeTheoryExam(items: TheoryItem[]) {
  return theoryKinds.map(kind => {
    const correct = items.filter(item => item.question.kind === kind && item.answer === item.question.correct).length
    return {kind,correct,...sections[kind],passed:correct >= sections[kind].minimum}
  })
}
export function theoryExamRecord({items,deadline,index,ended,marked}: TheoryExam) {
  return {deadline,index,ended,...(!ended && marked?.length && {marked:[...marked]}),
    items:items.map(({question,order,answer}) => ({id:question.id,order,answer}))}
}
export function packTheoryExam(exam: TheoryExam, reset?: string | null) {
  return JSON.stringify({...theoryExamRecord(exam), ...(reset && {reset})})
}
export function readTheoryExam(raw: string | null): TheoryExam | undefined {
  if (!raw) return
  try {
    const record = JSON.parse(raw)
    const slots = theoryKinds.flatMap(kind => Array<TheoryKind>(sections[kind].count).fill(kind))
    if (!Array.isArray(record.items) || record.items.length !== slots.length || !Number.isSafeInteger(record.deadline)
      || !Number.isInteger(record.index) || record.index < 0 || record.index >= slots.length) return
    const seen = new Set<string>(), items: TheoryItem[] = []
    for (const [i,row] of record.items.entries()) {
      const question = theoryBank.find(q => q.id === row.id)
      if (!question || question.kind !== slots[i] || seen.has(row.id)) return
      const count = answers(question).length
      if (!Array.isArray(row.order) || row.order.length !== count || new Set(row.order).size !== count ||
        !row.order.every((v: number) => Number.isInteger(v) && v >= 0 && v < count) ||
        (row.answer !== undefined && !row.order.includes(row.answer))) return
      seen.add(row.id)
      items.push({question,order:row.order,answer:row.answer})
    }
    if (record.ended !== undefined && record.ended !== 'submitted' && record.ended !== 'expired') return
    const marked=record.marked
    if(marked!==undefined && (!Array.isArray(marked) || marked.length>items.length ||
      !marked.every((i:number,j:number)=>Number.isInteger(i) && i>=0 && i<items.length && (j===0 || i>marked[j-1])))) return
    return {items,deadline:record.deadline,index:record.index,...(record.ended && {ended:record.ended}),
      ...(!record.ended && marked?.length && {marked})}
  } catch { return }
}
