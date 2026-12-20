import {mkdir,writeFile} from 'node:fs/promises'
import {examAttempt,packExamStages} from '../src/learning/exam.ts'
import {keyboardExam} from './keyboard-exam.ts'

// Serve the packed controls with the local Vite development or preview server for browser verification.
const output=new URL(process.argv.includes('--preview')?'../dist/output/playwright/':'../output/playwright/',import.meta.url)
const {results:stages,controls}=await keyboardExam()
await mkdir(output,{recursive:true})
await writeFile(new URL('full-exam-controls.json',output),JSON.stringify(controls))
if (process.argv.includes('--replays')) {
  const attempt = examAttempt(stages,'full',controls.seed)
  await writeFile(new URL('full-exam-replays.json',output),JSON.stringify({attempt,stages:packExamStages(stages)}))
}
console.log('Full exam controls written for '+stages.length+' stages.')
