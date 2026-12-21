import { describe,expect,it } from 'vitest'
import { theoryBank } from '../src/content/theory'
import { theoryRound } from '../src/learning/theory'
import { nextTheoryReview, reviewDay, reviewDateLabel, theoryPassKey, type TheoryReview } from '../src/learning/theory-review'

describe('spaced theory review',() => {
  const id = 'turvavali'
  it('schedules a miss, retains it after immediate correction, then graduates after three due recalls',() => {
    expect(nextTheoryReview(id,undefined,true,100)).toBeUndefined()
    const first = nextTheoryReview(id,undefined,false,100)
    expect(first).toEqual({id,step:0,dueDay:101})
    expect(nextTheoryReview(id,first,true,100)).toBe(first)
    const second = nextTheoryReview(id,first,true,101)
    expect(second).toEqual({id,step:1,dueDay:104})
    expect(nextTheoryReview(id,second,true,101)).toBe(second)
    const third = nextTheoryReview(id,second,true,110)
    expect(third).toEqual({id,step:2,dueDay:117})
    expect(nextTheoryReview(id,third,true,117)).toBeUndefined()
    expect(nextTheoryReview(id,third,false,117)).toEqual({id,step:0,dueDay:118})
  })
  it('uses the local date at midnight and round-trips the scheduling day to a Finnish date',() => {
    const day = reviewDay(new Date(2026,2,28,23,59))
    expect(reviewDay(new Date(2026,2,29,0,1))).toBe(day+1)
    expect(reviewDateLabel(day+2)).toBe('30.3.2026')
  })
  it('serves the oldest due card before new and previously learned cards of its format',() => {
    const [a,b,c] = theoryBank.filter(q => q.kind === 'picture')
    const reviews = new Map<string,TheoryReview>([
      [a.id,{id:a.id,step:0,dueDay:3}], [b.id,{id:b.id,step:1,dueDay:2}], [c.id,{id:c.id,step:1,dueDay:1}],
    ])
    const round = theoryRound(new Set([theoryPassKey(c.id)]),{reviews,day:4,random:() => 0})
    expect(round.filter(item => item.question.kind === 'picture').map(item => item.question.id)).toEqual([c.id,b.id])
  })
  it('reviews overdue questions across formats in date order without filling the round with new cards',()=>{
    const pictures=theoryBank.filter(q=>q.kind==='picture').slice(0,8)
    const text=theoryBank.find(q=>q.kind==='text')!,risk=theoryBank.find(q=>q.kind==='risk')!
    const ordered=[text,risk,...pictures]
    const reviews=new Map(ordered.map((q,i)=>[q.id,{id:q.id,step:1,dueDay:i+1}]))
    reviews.set('retired',{id:'retired',step:0,dueDay:0})
    const passed=new Set([theoryPassKey(text.id),theoryPassKey(pictures[2].id)])
    const due=(day:number)=>theoryRound(passed,{reviews,day,dueOnly:true,random:()=>0.42}).map(item=>item.question)
    expect(due(0)).toEqual([])
    expect(due(1)).toEqual([text])
    expect(due(8)).toEqual(ordered.slice(0,6))
    for(const q of due(8)) reviews.delete(q.id)
    expect(due(8)).toEqual(pictures.slice(4,6))
    expect(due(9)).toEqual(pictures.slice(4,7))
    expect(reviews.size).toBe(5)
  })
  it('keeps waiting cards out of ordinary rounds and admits them to an explicit immediate retry',() => {
    const pool = theoryBank.filter(q => q.kind === 'risk')
    const reviews = new Map(pool.map(q => [q.id,{id:q.id,step:0,dueDay:11}]))
    const round = theoryRound(new Set(),{reviews,day:10})
    expect(round).toHaveLength(6)
    expect(new Set(round.map(item => item.question.id)).size).toBe(6)
    expect(round.every(item => item.question.kind !== 'risk')).toBe(true)
    expect(theoryRound(new Set(),{pool,reviews,day:10})).toEqual([])
    const retryPool = pool.slice(0,3)
    expect(theoryRound(new Set(),{pool:retryPool}).map(item => item.question.id).sort()).toEqual(retryPool.map(q => q.id).sort())
  })
})
