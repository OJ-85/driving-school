import {expect,it} from 'vitest'
import {replayMoments} from '../src/view/replay-moments'

it('steps chronologically from any position and keeps simultaneous findings and the guide camera together',()=>{
  const {step}=replayMoments(240,'en',
    [{tick:217,label:'Braking'},{tick:192,label:'Missing check'}],
    [{tick:192,label:'Entry',view:'above'},{tick:217,label:'Braking'}],
    [{tick:192,label:'Signal'},{tick:191,label:'Mirror',view:'driver'}])
  expect(step(0,-1)).toBeUndefined()
  expect(step(0,1)).toMatchObject({tick:191,label:'Mirror',view:'driver'})
  expect(step(191,1)).toEqual({tick:192,label:'Missing check · Entry · Signal',view:'above'})
  expect(step(192,1)).toMatchObject({tick:217,label:'Braking'})
  expect(step(207,-1)?.tick).toBe(192)
  expect(step(207,1)?.tick).toBe(217)
  expect(step(217,1)).toMatchObject({tick:240,label:'End of drive'})
  expect(step(240,1)).toBeUndefined()
  expect(step(240,-1)?.tick).toBe(217)
  expect(step(1,-1)).toMatchObject({tick:0,label:'Start of drive'})
})

it('clamps navigation to a partial recording and skips unavailable or fractional timestamps',()=>{
  const {step}=replayMoments(12,'fi',[-1,NaN,0.5,13,800].map(tick=>({tick,label:'Outside'})))
  expect(step(0,1)).toMatchObject({tick:12,label:'Ajon loppu'})
  expect(step(12,-1)).toMatchObject({tick:0,label:'Ajon alku'})
  const empty=replayMoments(0,'sv')
  expect(empty.step(0,-1)).toBeUndefined()
  expect(empty.step(0,1)).toBeUndefined()
})

it('retains individual frame precision near the end of a 45 minute recording',()=>{
  const last=45*60*60
  const {step}=replayMoments(last,'sv',Array.from({length:5000},(_,i)=>({tick:last-i-1,label:String(i)})))
  expect(step(last,-1)?.tick).toBe(last-1)
  expect(step(last-1,-1)?.tick).toBe(last-2)
  expect(step(last-1,1)?.tick).toBe(last)
  expect(step(0,1)?.tick).toBe(last-5000)
})
