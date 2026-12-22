import {expect,it} from 'vitest'
import {assistedAt,assistedRoute,assistedTicks,recordAssistance,validAssistance,type AssistedStretch} from '../src/sim/rural-assistance'
import {advanceSession,newRecording,reconstruct,recordInput,retryBeforeEvent,startRecording} from '../src/sim/replay'
import {ruralAutopilot} from '../src/sim/rural-autopilot'
import {neutral} from '../src/sim/vehicle'
import {finishExamStage,packExamStages} from '../src/learning/exam'
import {examStageTicks,validExamSummary} from '../src/learning/exam-replay-sync'
import {savedReplayTicks} from '../src/learning/drive-sync'
import {unpackReplay} from '../src/learning/history'

function ruralStage(assisted?:AssistedStretch[]) {
  const record=newRecording(0,assistedRoute)
  if(assisted) record.assisted=assisted
  let state=startRecording(record)
  for(let tick=1;tick<=600;tick++) {
    if(state.world!=='rural-tour') throw Error('Expected the rural stage')
    const automatic=assisted && (tick<=220 || (tick>=310 && tick<=560))
    const input=automatic ? {...neutral,...ruralAutopilot(state)} : neutral
    if(automatic) recordAssistance(assisted,tick)
    recordInput(record.inputs,input)
    state=advanceSession(state,input,record.version)
  }
  const [stage]=packExamStages([finishExamStage(state,record)])
  return {stage,state,record}
}

it('records only the inputs consumed by the game and clips a retry at the new final frame',()=>{
  const {stage,state,record}=ruralStage([])
  expect(record.assisted).toEqual([[1,220],[310,560]])
  expect(stage.summary.assistedTicks).toBe(471)
  for(const tick of [0,1,220,221,309,310,560,561,600]) {
    expect(assistedAt(record.assisted!,tick)).toBe([1,220,310,560].includes(tick))
  }
  const saved=JSON.parse(JSON.stringify(stage))
  expect(examStageTicks(saved)).toBe(600)
  const restored=unpackReplay(saved.replay)
  expect(restored).toEqual(record)
  expect(reconstruct(restored).at(-1)).toEqual(state)
  expect(reconstruct({...restored,assisted:undefined}).at(-1)).toEqual(state)
  expect(retryBeforeEvent(restored,600).record.assisted).toEqual([[1,220],[310,360]])
  expect(retryBeforeEvent(restored,400).record.assisted).toEqual([[1,160]])
  expect(retryBeforeEvent(restored,240).record.assisted).toEqual([])
  expect(restored.assisted).toEqual([[1,220],[310,560]])
})

it('distinguishes known manual driving from missing tracking in older replays',()=>{
  const {stage:{summary,replay},state,record}=ruralStage()
  expect(assistedTicks(replay.assisted)).toBeUndefined()
  expect(summary).not.toHaveProperty('assistedTicks')
  expect(examStageTicks({summary,replay})).toBe(600)
  expect(examStageTicks({summary:{...summary,ticks:undefined},replay})).toBe(600)
  const [manual]=packExamStages([finishExamStage(state,{...record,assisted:[]})])
  expect(manual.summary.assistedTicks).toBe(0)
  expect(examStageTicks(manual)).toBe(600)
  expect(examStageTicks({summary,replay:manual.replay})).toBeUndefined()
  expect(examStageTicks({summary:manual.summary,replay})).toBeUndefined()
})

it('rejects invalid assistance ranges and mismatched stage totals before unpacking',()=>{
  const {stage:{summary,replay}}=ruralStage([])
  for(const bad of [null,{},'1',[[1]],[[1,2,3]],[[0,1]],[[2,1]],[[1.5,2]],[[1,NaN]],[[1,601]],
    [[2,3],[1,1]],[[1,2],[2,4]],[[1,2],[3,4]]]) {
    expect(validAssistance(bad,assistedRoute,600)).toBe(false)
  }
  expect(validAssistance([[1,1],[3,3]],assistedRoute,3)).toBe(true)
  expect(validAssistance([],'another-route',600)).toBe(false)
  expect(savedReplayTicks({...replay,assisted:[[1,601]]})).toBeUndefined()
  expect(examStageTicks({summary,replay:{...replay,assisted:[[1,470]]}})).toBeUndefined()
  for(const assistedTicks of [-1,0.5,601,NaN]) expect(validExamSummary({...summary,assistedTicks},600)).toBe(false)
  expect(validExamSummary({...summary,ticks:undefined},600)).toBe(false)
  expect(validExamSummary({...summary,scenarioId:'another-route'},600)).toBe(false)
})
