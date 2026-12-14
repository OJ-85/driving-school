import {prepareCollisions} from '../src/sim/collisions'
import {newRecording,startRecording,advanceSession} from '../src/sim/replay'
import {examStagesFor,finishExamStage,examVerdict,type ExamKind} from '../src/learning/exam'
import {neutral} from '../src/sim/vehicle'
import driver from './full-exam-driver'

/** Drive the real stages once for the controls fixture and saved exam tests. */
export async function referenceExam(kind:ExamKind,seed:number) {
  await prepareCollisions()
  const stages=examStagesFor(kind,seed).map(plan=>{
    const seeded=['koivula-rural-tour-generated-v1','course-inspection-exam'].includes(plan.id)
    const record=newRecording(seeded?seed:undefined,plan.id)
    let state=startRecording(record)
    while(state.outcome==='driving'){
      const input={...neutral,...driver(state)}
      record.inputs.push(input)
      state=advanceSession(state,input,record.version)
    }
    return finishExamStage(state,record)
  })
  const result=examVerdict(stages,kind,seed)
  if(!result.complete || result.reason || stages.some(s=>s.assessment.events.length)) throw Error('Reference exam did not pass cleanly')
  return stages
}
