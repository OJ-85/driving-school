import {mkdir,writeFile} from 'node:fs/promises'
import {prepareCollisions} from '../src/sim/collisions.ts'
import {newRecording,startRecording,advanceSession} from '../src/sim/replay.ts'
import {packReplay} from '../src/learning/history.ts'
import {examPlans,finishExamStage,examVerdict} from '../src/learning/exam.ts'
import {neutral} from '../src/sim/vehicle.ts'
import driver from './full-exam-driver.ts'

// Serve the packed controls with the local Vite development or preview server for browser verification.
const output=new URL(process.argv.includes('--preview')?'../dist/output/playwright/':'../output/playwright/',import.meta.url)
await prepareCollisions()
const stages=[], fixtures=[]
for(const plan of examPlans.full) {
  const record=newRecording(undefined,plan.id)
  let state=startRecording(record)
  while(state.outcome==='driving'){
    const input={...neutral,...driver(state)}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  stages.push(finishExamStage(state,record))
  fixtures.push({title:plan.title,ticks:state.tick,runs:packReplay(record).runs})
}
const result=examVerdict(stages,'full')
if(!result.complete || result.reason || stages.some(s=>s.assessment.events.length)) throw Error('Reference exam did not pass cleanly')
await mkdir(output,{recursive:true})
await writeFile(new URL('full-exam-controls.json',output),JSON.stringify(fixtures))
console.log('Full exam controls written for '+fixtures.length+' stages.')
