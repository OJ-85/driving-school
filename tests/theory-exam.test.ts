import { describe,expect,it } from 'vitest'
import { examMinutes, examProgress, gradeTheoryExam, newTheoryExam, nextUnanswered, packTheoryExam, readTheoryExam, sections } from '../src/learning/theory-exam'
import { theoryKinds } from '../src/learning/theory'

describe('B-category timed theory exam',()=>{
  it('draws 70 distinct questions and preserves the deadline, choices and current position on restore',()=>{
    const exam = newTheoryExam(123456,()=>0.42)
    expect(exam.deadline).toBe(123456+examMinutes*60000)
    expect(exam.items).toHaveLength(70)
    expect(new Set(exam.items.map(i=>i.question.id)).size).toBe(70)
    expect(theoryKinds.map(kind=>exam.items.filter(i=>i.question.kind===kind).length)).toEqual([15,50,5])
    exam.index = 65
    exam.items[65].answer = exam.items[65].order[2]
    expect(readTheoryExam(packTheoryExam(exam))).toEqual(exam)
    const bad = JSON.parse(packTheoryExam(exam))
    bad.items[0] = bad.items[1]
    expect(readTheoryExam(JSON.stringify(bad))).toBeUndefined()
    expect(readTheoryExam('[]')).toBeUndefined()
  })
  it('finds unanswered items across sections without exposing scores or changing the attempt',()=>{
    const exam = newTheoryExam(123)
    expect(examProgress(exam.items).map(row=>row.remaining.length)).toEqual([15,50,5])
    for (const item of exam.items) item.answer = 0
    for (const i of [0,14,15,64,69]) delete exam.items[i].answer
    const before = packTheoryExam(exam)
    expect(examProgress(exam.items)).toEqual([
      {kind:'text',count:15,remaining:[0,14]},
      {kind:'picture',count:50,remaining:[15,64]},
      {kind:'risk',count:5,remaining:[69]},
    ])
    expect(nextUnanswered(exam)).toBe(14)
    expect(nextUnanswered({...exam,index:14})).toBe(15)
    expect(nextUnanswered({...exam,index:69})).toBe(0)
    expect(packTheoryExam(exam)).toEqual(before)
    for (const i of [14,15,64,69]) exam.items[i].answer = 0
    expect(nextUnanswered(exam)).toBeUndefined()
    expect(nextUnanswered({...exam,index:1})).toBe(0)
    exam.items[0].answer = 0
    expect(nextUnanswered(exam)).toBeUndefined()
    expect(examProgress(exam.items).every(row=>!row.remaining.length)).toBe(true)
  })
  it.each(theoryKinds)('requires the exact minimum in %s even with every other section perfect',kind=>{
    const {items} = newTheoryExam(0)
    for (const item of items) item.answer = item.question.correct
    const section = items.filter(item=>item.question.kind===kind)
    for (const item of section.slice(sections[kind].minimum)) delete item.answer
    expect(gradeTheoryExam(items).every(s=>s.passed)).toBe(true)
    const last = section[sections[kind].minimum-1]
    last.answer = last.order.find(i=>i!==last.question.correct)
    expect(gradeTheoryExam(items).filter(s=>!s.passed).map(s=>s.kind)).toEqual([kind])
  })
})
