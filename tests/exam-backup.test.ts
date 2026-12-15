import { beforeAll, expect, it } from 'vitest'
import { referenceExam } from '../scripts/reference-exam'
import { examAttempt, packExamStages, type ExamAttempt, type ExamKind, type ExamReplayArchive } from '../src/learning/exam'
import { readExamBackup } from '../src/learning/exam-backup'
import { exportVersion, NewerExportError } from '../src/learning/save-format'

async function recording(kind:ExamKind) {
  const results = await referenceExam(kind,61)
  return { attempt:examAttempt(results,kind,kind==='full' ? 61 : undefined), stages:packExamStages(results) }
}

function backup(attempt:ExamAttempt,stages:ExamReplayArchive) {
  return {format:'ajovuoro',version:exportVersion,progress:{
    'exam-attempts':[{key:attempt.id,value:attempt}],
    'exam-replays':[
      {key:attempt.id,value:stages.map(stage=>stage.summary)},
      ...stages.map((stage,index)=>({key:[attempt.id,index],value:stage.replay})),
    ],
  }}
}

let attempt:ExamAttempt, stages:ExamReplayArchive
beforeAll(async()=>{
  const short = await recording('short')
  attempt = short.attempt
  stages = short.stages
})

it('accepts a complete two-stage export without needing the original self-assessment',()=>{
  const file = JSON.parse(JSON.stringify(backup(attempt,stages)))
  file.progress['exam-replays'].reverse()
  expect(readExamBackup(file,{...attempt,answers:new Map()})).toEqual(stages)
})

it('selects by exam identity and duration, never by position or filename',()=>{
  const file = backup(attempt,stages)
  for (const change of [{id:'different'},{endedAt:attempt.endedAt+1},{ticks:attempt.ticks-1},{kind:'full' as const}])
    expect(readExamBackup(file,{...attempt,...change})).toBeUndefined()
  expect(()=>readExamBackup({...file,version:exportVersion+1},attempt)).toThrow(NewerExportError)
})

it('rejects duplicate, missing, reordered or invalid stages and altered replay durations',()=>{
  const duplicate = backup(attempt,stages)
  duplicate.progress['exam-replays'].push(duplicate.progress['exam-replays'][1])
  expect(readExamBackup(duplicate,attempt)).toBeUndefined()
  const partial = backup(attempt,stages)
  partial.progress['exam-replays'].pop()
  expect(readExamBackup(partial,attempt)).toBeUndefined()
  expect(readExamBackup(backup(attempt,[...stages].reverse()),attempt)).toBeUndefined()
  for (const ticks of [0,1.5,stages[1].replay.runs[0].ticks+1]) {
    const changed = structuredClone(stages)
    changed[1].replay.runs[0].ticks = ticks
    expect(readExamBackup(backup(attempt,changed),attempt)).toBeUndefined()
  }
})

it('checks the six-stage route and seed of a full test',async()=>{
  const full = await recording('full')
  const file = backup(full.attempt,full.stages)
  expect(readExamBackup(file,full.attempt)).toHaveLength(6)
  expect(readExamBackup(file,{...full.attempt,route:{...full.attempt.route!,seed:62}})).toBeUndefined()
  full.stages[2].replay.seed = 62
  expect(readExamBackup(file,full.attempt)).toBeUndefined()
},15000)
