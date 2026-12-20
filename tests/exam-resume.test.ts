import { beforeAll, expect, it } from 'vitest'
import { referenceExam } from '../scripts/reference-exam'
import { examStages, examVerdict } from '../src/learning/exam'
import { examProgress, readExamProgress, resumeExam, type ExamProgress } from '../src/learning/exam-resume'
import { newRecording } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

const seed = 61
let driven: Awaited<ReturnType<typeof referenceExam>>
let full: ExamProgress
beforeAll(async()=>{
  driven = await referenceExam('full',seed)
  full = examProgress('full',seed,driven.slice(0,-1).map(stage=>stage.record),1000)
},30000)

const read = (progress:unknown) => readExamProgress(JSON.stringify(progress),2000)

it('restores every completed stage before the depot drive with its original assessment and route',async()=>{
  for (let count=1;count<driven.length;count++) {
    expect(read({...full,stages:full.stages.slice(0,count)})?.stages).toHaveLength(count)
  }
  const seen = new Set<number>()
  const restored = await resumeExam(read(full)!,async index=>{ seen.add(index) })
  expect([...seen]).toEqual([0,1,2,3,4])
  for (const [index,stage] of restored.entries()) {
    expect(stage.end.tick).toBe(driven[index].end.tick)
    expect(stage.end.outcome).toBe('finished')
    expect(stage.assessment).toEqual(driven[index].assessment)
    expect(stage.record.scenarioId).toBe(driven[index].record.scenarioId)
    expect(stage.record.seed).toBe(driven[index].record.seed)
  }
  expect(examVerdict([...restored,driven[5]],'full',seed)).toEqual(examVerdict(driven,'full',seed))
},30000)

it('resumes a short test after the inspection, but never after the final road stage',async()=>{
  const short = {...full,kind:'short',stages:full.stages.slice(0,1)}
  const [restored] = await resumeExam(read(short)!)
  expect(restored.record.inputs).toEqual(driven[0].record.inputs)
  expect(restored.assessment).toEqual(driven[0].assessment)
  expect(read({...short,stages:[...short.stages,full.stages[1]]})).toBeUndefined()
  expect(read(examProgress('short',seed,[driven[5].record],1000))).toBeUndefined()
})

it('rejects invalid input runs, expired saves, mixed routes and misplaced stages before expansion',()=>{
  const [inspection,entry,road] = full.stages
  for (const change of [{kind:'long'},{savedAt:-1},{savedAt:62001},{seed:1.5},{seed:-1},{seed:2**32},
    {seed:seed+1},{stages:[]},{stages:[null]},{stages:[entry]},{stages:[inspection,road,entry]},
    {stages:[inspection,entry,{...road,seed:seed+1}]},{stages:[{...inspection,version:-1}]},
    ...[[],[{ticks:Number.MAX_SAFE_INTEGER,input:neutral}],[{ticks:1,input:{...neutral,look:42}}]]
      .map(runs=>({stages:[{...inspection,runs}]}))]) {
    expect(read({...full,...change})).toBeUndefined()
  }
  expect(readExamProgress(JSON.stringify(full),25*60*60*1000)).toBeUndefined()
  expect(readExamProgress('{')).toBeUndefined()
  expect(readExamProgress(null)).toBeUndefined()
})

it('rejects truncated or padded stages and an inspection that already ended the exam',async()=>{
  const record=driven[0].record
  for (const inputs of [record.inputs.slice(0,-1),[...record.inputs,neutral]]) {
    await expect(resumeExam(read(examProgress('short',seed,[{...record,inputs}],1000))!)).rejects.toThrow()
  }
  const unsafe = newRecording(60,examStages[0].id)
  for (const cabin of ['inspect-component','approve-component','finish'] as const) unsafe.inputs.push({...neutral,cabin})
  const interrupted = read(examProgress('full',60,[unsafe],1000))
  await expect(resumeExam(interrupted!)).rejects.toThrow('Exam already ended')
})
