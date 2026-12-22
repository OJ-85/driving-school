import { describe,expect,it } from 'vitest'
import { examMinutes, examProgress, examRetryProgress, examRetryRound, gradeTheoryExam, markCurrentQuestion, newTheoryExam, nextMarked, nextUnanswered, packTheoryExam, readTheoryExam, sections } from '../src/learning/theory-exam'
import { submitTheory, theoryKinds } from '../src/learning/theory'

describe('B-category timed theory exam',()=>{
  it.each(['submitted','expired'] as const)('practises only mistakes and skips without editing a %s exam',ended=>{
    const exam=newTheoryExam(123)
    expect(examRetryRound(exam)).toEqual([])
    exam.ended=ended
    for (const item of exam.items) item.answer=item.question.correct
    expect(examRetryRound(exam)).toEqual([])
    for (const i of [1,26,69]) delete exam.items[i].answer
    for (const i of [2,35,65]) exam.items[i].answer=exam.items[i].order.find(value=>value!==exam.items[i].question.correct)
    const saved=packTheoryExam(exam)
    const practice=examRetryRound(exam)
    expect(practice.map(entry=>entry.index)).toEqual([2,35,65,1,26,69])
    expect(examRetryProgress(practice,6)).toEqual({pending:0,correct:0,remaining:6})
    for(const [position,{item,index}] of practice.entries()){
      expect(item.answer).toBeUndefined()
      expect(item.question).toBe(exam.items[index].question)
      expect(item.order).not.toBe(exam.items[index].order)
      expect(examRetryProgress(practice,6).pending).toBe(position)
      const answer=index===26 ? item.order.find(n=>n!==item.question.correct)! : item.question.correct
      expect(submitTheory(item,answer)).toBe(true)
      expect(submitTheory(item,answer)).toBe(false)
    }
    expect(examRetryProgress(practice,6)).toEqual({pending:-1,correct:5,remaining:1})
    const last=examRetryRound(exam,practice)
    expect(last.map(entry=>entry.index)).toEqual([26])
    expect(examRetryProgress(last,6)).toEqual({pending:0,correct:5,remaining:1})
    submitTheory(last[0].item,last[0].item.question.correct)
    expect(examRetryProgress(last,6)).toEqual({pending:-1,correct:6,remaining:0})
    expect(examRetryRound(exam,last)).toEqual([])
    expect(packTheoryExam(exam)).toBe(saved)
  })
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
  it('keeps marks in question order across sections and restores them independently of answers and scoring',()=>{
    const exam=newTheoryExam(123)
    exam.items[0].answer=0
    const before=packTheoryExam(exam),grades=gradeTheoryExam(exam.items),progress=examProgress(exam.items)
    expect(nextMarked(exam)).toBeUndefined()
    for(const index of [69,15,0,0]) {
      exam.index=index
      markCurrentQuestion(exam,true)
    }
    expect(exam.marked).toEqual([0,15,69])
    const saved=packTheoryExam(exam)
    expect(readTheoryExam(saved)).toEqual(exam)
    expect(gradeTheoryExam(exam.items)).toEqual(grades)
    expect(examProgress(exam.items)).toEqual(progress)
    expect(nextUnanswered(exam)).toBe(1)
    expect(nextMarked(exam)).toBe(15)
    expect(nextMarked({...exam,index:15})).toBe(69)
    expect(nextMarked({...exam,index:69})).toBe(0)
    for(const index of [69,15]) {
      exam.index=index
      markCurrentQuestion(exam,false)
    }
    expect(nextMarked(exam)).toBe(0)
    exam.index=0
    expect(nextMarked(exam)).toBeUndefined()
    markCurrentQuestion(exam,false)
    expect(packTheoryExam(exam)).toBe(before)
    for(const ended of ['submitted','expired'] as const) {
      const completed=readTheoryExam(JSON.stringify({...JSON.parse(saved),ended}))!
      expect(completed.ended).toBe(ended)
      markCurrentQuestion(completed,true)
      expect(completed.marked).toBeUndefined()
      expect(JSON.parse(packTheoryExam({...exam,marked:[0],ended}))).not.toHaveProperty('marked')
    }
  })
  it('rejects invalid review marks in imported attempts',()=>{
    const record=JSON.parse(packTheoryExam(newTheoryExam(0)))
    for(const marked of [null,1,'1',{},[-1],[70],[1.5],['1'],[1,1],[4,2]]) {
      expect(readTheoryExam(JSON.stringify({...record,marked}))).toBeUndefined()
    }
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
