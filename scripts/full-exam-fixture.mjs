import {mkdir,writeFile} from 'node:fs/promises'
import {packReplay} from '../src/learning/history.ts'
import {examStagesFor,examAttempt,packExamStages} from '../src/learning/exam.ts'
import {referenceExam} from './reference-exam.ts'

// Serve the packed controls with the local Vite development or preview server for browser verification.
const output=new URL(process.argv.includes('--preview')?'../dist/output/playwright/':'../output/playwright/',import.meta.url)
const seed=61
const stages=await referenceExam('full',seed)
const plans=examStagesFor('full',seed)
const fixtures=stages.map(({end,record},i)=>({title:plans[i].title,ticks:end.tick,runs:packReplay(record).runs}))
await mkdir(output,{recursive:true})
await writeFile(new URL('full-exam-controls.json',output),JSON.stringify({seed,stages:fixtures}))
if (process.argv.includes('--replays')) {
  const attempt = examAttempt(stages,'full',seed)
  await writeFile(new URL('full-exam-replays.json',output),JSON.stringify({attempt,stages:packExamStages(stages)}))
}
console.log('Full exam controls written for '+fixtures.length+' stages.')
