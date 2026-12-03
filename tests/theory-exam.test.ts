import { describe,expect,it } from 'vitest'
import { examMinutes, gradeTheoryExam, newTheoryExam, packTheoryExam, readTheoryExam, sections } from '../src/learning/theory-exam'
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
