import { beforeAll, expect, it } from 'vitest'
import { referenceExam } from '../scripts/reference-exam'
import { examAttempt, packExamStages, type ExamAttempt, type ExamKind, type ExamReplayArchive } from '../src/learning/exam'
import { readExamBackup, readResultBackup, repairResult } from '../src/learning/exam-backup'
import { backupExams } from '../src/learning/exam-import'
import { validExamArchive } from '../src/learning/exam-archive'
import { ExamImportError, exportVersion, NewerExportError } from '../src/learning/save-format'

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

it('isolates requested results, skipping ambiguous IDs even when only one copy is valid',()=>{
  const file=backup(attempt,stages)
  const rows=file.progress['exam-attempts']
  const ids=new Set([attempt.id,'corrupt'])
  rows.push({key:'corrupt',value:{...attempt,id:'corrupt',ticks:-1}},{key:'new',value:{...attempt,id:'new'}})
  expect([...readResultBackup(file,ids).keys()]).toEqual([attempt.id])
  rows.push({key:attempt.id,value:{...attempt,ticks:-1}})
  expect(readResultBackup(file,ids).size).toBe(0)
  expect(()=>readResultBackup({...file,version:exportVersion+1},ids)).toThrow(NewerExportError)
})

it('can recover a legacy date but never substitutes answers, verdict, duration or a healthy row',()=>{
  const local={...attempt,kind:undefined,endedAt:NaN,practiceId:'local',answers:{partial:4}}
  expect(repairResult(local,{...attempt,answers:new Map()})).toEqual({...local,endedAt:attempt.endedAt})
  for (const row of [undefined,attempt,{...local,id:'other'},{...local,ticks:attempt.ticks+1},
    {...local,reason:'Other reason'},{...local,kind:'full'},{...local,newField:3}])
    expect(repairResult(row,attempt)).toBeUndefined()
})

it('requires corroborating local stages for missing grades and protects each intact grade',()=>{
  const summaries=stages.map(stage=>stage.summary)
  const missing={...attempt,scores:attempt.scores.slice(1)}
  expect(repairResult(missing,attempt,summaries)).toEqual(attempt)
  expect(repairResult(missing,attempt)).toBeUndefined()
  expect(repairResult(missing,attempt,[])).toBeUndefined()
  expect(repairResult({...missing,endedAt:attempt.endedAt+1},attempt,summaries)).toBeUndefined()
  const conflict=structuredClone(attempt)
  conflict.scores[1].grade=attempt.scores[1].grade===4?5:4
  expect(repairResult({...missing,scores:conflict.scores.slice(1)},attempt,summaries)).toBeUndefined()
  expect(repairResult({...missing,scores:[]},conflict,summaries)).toBeUndefined()
  expect(repairResult({...conflict,endedAt:-1},attempt)).toBeUndefined()
})

it('checks one stage before playback, retaining older summaries without a duration',()=>{
  const summaries=stages.map(stage=>stage.summary)
  const legacy=summaries.map(({ticks: _ticks,...summary})=>summary)
  const replay=structuredClone(stages[1].replay)
  const inputs=new Map([[1,replay]])
  expect(validExamArchive({attempt,summaries:legacy,inputs})).toBe(true)
  expect(validExamArchive({attempt,summaries,inputs})).toBe(true)
  replay.runs[0].ticks++
  expect(validExamArchive({attempt,summaries,inputs})).toBe(false)
  replay.runs[0].ticks=Number.MAX_SAFE_INTEGER
  expect(validExamArchive({attempt,summaries:legacy,inputs})).toBe(false)
  expect(validExamArchive({attempt,summaries:[{...summaries[0],ticks:-1},summaries[1]],inputs:new Map()})).toBe(false)
})

it('imports older results, pending reflections and available stages without inventing missing inputs',()=>{
  const rows = backup(attempt,stages).progress
  const history = rows['exam-attempts'], recordings = rows['exam-replays']
  const older = {...attempt,kind:undefined,evidence:undefined,practiceId:undefined}
  expect(backupExams([{key:attempt.id,value:older}],[]).get(attempt.id)?.attempt).toEqual(older)
  const pending = {...older,answers:{[older.scores[0].area]:4}}
  expect(backupExams([{key:attempt.id,value:pending}],[]).get(attempt.id)?.attempt.answers).toBeUndefined()
  const recovered = backupExams(history,[recordings[2],recordings[0]]).get(attempt.id)!
  expect(recovered.inputs.size).toBe(1)
  expect(recovered.inputs.get(1)).toEqual(stages[1].replay)
  expect(backupExams(history,recordings.reverse()).get(attempt.id)?.inputs.size).toBe(2)
})

it('rejects invalid results and stages even when the file contains unrelated valid rows',()=>{
  const rows = backup(attempt,stages).progress
  const history = rows['exam-attempts'], recordings = rows['exam-replays']
  for (const change of [{id:'wrong'},{ticks:-1},{reason:undefined},{scores:[]},
    {scores:attempt.scores.map(score=>({...score,grade:8}))},
    {scores:attempt.scores.map(score=>({...score,grade:null}))}]) {
    expect(()=>backupExams([{key:attempt.id,value:{...attempt,...change}}],recordings)).toThrow(ExamImportError)
  }
  expect(()=>backupExams([...history,...history],recordings)).toThrow(ExamImportError)
  for (const row of [{key:'other',value:[]},recordings[0],recordings[1],
    ...[-1,0.5,2].map(index=>({key:[attempt.id,index],value:stages[0].replay}))]) {
    expect(()=>backupExams(history,[...recordings,row])).toThrow(ExamImportError)
  }
  expect(()=>backupExams(history,recordings.slice(1))).toThrow(ExamImportError)
  const invalid = structuredClone(stages)
  invalid[0].summary.sv.push({title:'extra',tip:'extra'})
  expect(()=>backupExams(history,[backup(attempt,invalid).progress['exam-replays'][0]])).toThrow(ExamImportError)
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
  const {progress} = file
  const restore = () => backupExams(progress['exam-attempts'],progress['exam-replays'])
  expect(restore().get(full.attempt.id)?.inputs.size).toBe(6)
  expect(readExamBackup(file,{...full.attempt,route:{...full.attempt.route!,seed:62}})).toBeUndefined()
  full.stages[2].replay.seed = 62
  expect(readExamBackup(file,full.attempt)).toBeUndefined()
  expect(restore).toThrow(ExamImportError)
},15000)
