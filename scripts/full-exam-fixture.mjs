import {mkdir,writeFile} from 'node:fs/promises'
import {prepareCollisions} from '../src/sim/collisions.ts'
import {newRecording,startRecording,advanceSession} from '../src/sim/replay.ts'
import {packReplay} from '../src/learning/history.ts'
import {examStagesFor,finishExamStage,examVerdict,examAttempt,packExamStages} from '../src/learning/exam.ts'
import {neutral} from '../src/sim/vehicle.ts'
import driver from './full-exam-driver.ts'

// Serve the packed controls with the local Vite development or preview server for browser verification.
const output=new URL(process.argv.includes('--preview')?'../dist/output/playwright/':'../output/playwright/',import.meta.url)
await prepareCollisions()
const stages=[], fixtures=[]
const seed=61
for(const plan of examStagesFor('full',seed)) {
  const record=newRecording(['koivula-rural-tour-generated-v1','course-inspection-exam'].includes(plan.id)?seed:undefined,plan.id)
  let state=startRecording(record)
  while(state.outcome==='driving'){
    const input={...neutral,...driver(state)}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  stages.push(finishExamStage(state,record))
  fixtures.push({title:plan.title,ticks:state.tick,runs:packReplay(record).runs})
}
const result=examVerdict(stages,'full',seed)
if(!result.complete || result.reason || stages.some(s=>s.assessment.events.length)) throw Error('Reference exam did not pass cleanly')
await mkdir(output,{recursive:true})
await writeFile(new URL('full-exam-controls.json',output),JSON.stringify({seed,stages:fixtures}))
if (process.argv.includes('--replays')) {
  const attempt = examAttempt(stages,'full',seed)
  await writeFile(new URL('full-exam-replays.json',output),JSON.stringify({attempt,stages:packExamStages(stages)}))
}
console.log('Full exam controls written for '+fixtures.length+' stages.')
