import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {examAttempt,packExamStages} from '../src/learning/exam.ts'
import {keyboardExam} from './keyboard-exam.ts'

// Serve the packed controls with the local Vite development or preview server for browser verification.
export async function writeExamFixture(output, replays) {
  const {results:stages,controls}=await keyboardExam()
  await mkdir(output,{recursive:true})
  await writeFile(new URL('full-exam-controls.json',output),JSON.stringify(controls))
  if (replays) {
    const attempt = examAttempt(stages,'full',controls.seed)
    await writeFile(new URL('full-exam-replays.json',output),JSON.stringify({attempt,stages:packExamStages(stages)}))
  }
  console.log('Full exam controls written for '+stages.length+' stages.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const output=new URL(process.argv.includes('--preview')?'../dist/output/playwright/':'../output/playwright/',import.meta.url)
  await writeExamFixture(output,process.argv.includes('--replays'))
}
