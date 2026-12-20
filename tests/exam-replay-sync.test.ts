import {beforeAll,beforeEach,expect,it,vi} from 'vitest'
import {referenceExam} from '../scripts/reference-exam'
import {examAttempt,packExamStages,type ExamAttempt,type ExamReplayArchive} from '../src/learning/exam'
import {readExamReplay,readExamReplaySummaries,saveExamReplays} from '../src/learning/progress'
import {syncExamReplay} from '../src/view/sync-exam-replays'

vi.mock('../src/learning/progress',()=>({
  readExamReplaySummaries:vi.fn(), readExamReplay:vi.fn(), saveExamReplays:vi.fn(),
}))

let attempt:ExamAttempt, stages:ExamReplayArchive
const complete={saved:2,total:2}
beforeAll(async()=>{
  const results=await referenceExam('short',61)
  attempt=examAttempt(results)
  stages=packExamStages(results)
})
beforeEach(()=>{
  vi.clearAllMocks()
  vi.mocked(readExamReplaySummaries).mockResolvedValue(stages.map(stage=>stage.summary))
  vi.mocked(readExamReplay).mockImplementation(async(_,index)=>stages[index].replay)
})

it('requires the actual stage indices and validates the whole repair before committing',async()=>{
  const send=vi.fn(async(_resource:string,body:unknown)=>Response.json(stages[(body as {index:number}).index]))
  const hole=new Set([0,2])
  expect(await syncExamReplay(send,{...attempt,ticks:attempt.ticks-1},hole,complete)).toBe('skipped')
  expect(saveExamReplays).not.toHaveBeenCalled()
  expect(await syncExamReplay(send,attempt,hole,complete)).toBe('shared')
  expect(saveExamReplays).toHaveBeenCalledExactlyOnceWith(attempt.id,stages)
})

it('never commits a malformed download or starts sending a known incomplete archive',async()=>{
  const send=vi.fn(async()=>Response.json({}))
  expect(await syncExamReplay(send,attempt,new Set([1]),complete)).toBe('skipped')
  expect(saveExamReplays).not.toHaveBeenCalled()
  send.mockClear()
  expect(await syncExamReplay(send,attempt,new Set([0]))).toBe('skipped')
  expect(send).not.toHaveBeenCalled()
  expect(readExamReplay).not.toHaveBeenCalled()
})

it('leaves complete archives alone and rejects invalid server counts before transfer',async()=>{
  const send=vi.fn()
  const local=new Set([0,1])
  expect(await syncExamReplay(send,attempt,local,complete)).toBe('shared')
  await expect(syncExamReplay(send,attempt,local,{saved:7,total:7})).rejects.toThrow('Invalid exam replay status')
  expect(send).not.toHaveBeenCalled()
  expect(readExamReplaySummaries).not.toHaveBeenCalled()
  expect(readExamReplay).not.toHaveBeenCalled()
  expect(saveExamReplays).not.toHaveBeenCalled()
})

it('checks the route even if the transfer has a plausible total duration',async()=>{
  const reversed=[...stages].reverse()
  const send=vi.fn(async(_resource:string,body:unknown)=>Response.json(reversed[(body as {index:number}).index]))
  expect(await syncExamReplay(send,attempt,undefined,complete)).toBe('skipped')
  expect(saveExamReplays).not.toHaveBeenCalled()
  send.mockClear()
  vi.mocked(readExamReplaySummaries).mockResolvedValue(reversed.map(stage=>stage.summary))
  vi.mocked(readExamReplay).mockImplementation(async(_,i)=>reversed[i].replay)
  expect(await syncExamReplay(send,attempt,new Set([0,1]))).toBe('skipped')
  expect(send).not.toHaveBeenCalled()
})

it('repairs unreadable stages on request without downloading valid copies again',async()=>{
  const send=vi.fn(async(_resource:string,body:unknown)=>Response.json(stages[(body as {index:number}).index]))
  const local=new Set([0,1])
  expect(await syncExamReplay(send,attempt,local,complete,true)).toBe('shared')
  expect(send).not.toHaveBeenCalled()
  const broken=structuredClone(stages[0].replay)
  broken.runs[0].ticks=Number.MAX_SAFE_INTEGER
  vi.mocked(readExamReplay).mockResolvedValueOnce(broken)
  expect(await syncExamReplay(send,attempt,local,complete,true)).toBe('shared')
  expect(saveExamReplays).toHaveBeenCalledExactlyOnceWith(attempt.id,stages)
})
