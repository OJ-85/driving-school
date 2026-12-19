import {expect,it} from 'vitest'
import {stationId,stationLights} from '../src/content/kamppi-station'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {junctionRules} from '../src/sim/intersection'
import {stationFront,stationPhase,type KamppiState} from '../src/sim/kamppi'
import {newRecording} from '../src/sim/replay'
import {kamppiGuide,stationLine} from '../src/view/kamppi-guide'
import {replayUnits} from '../src/view/replay-units'
import {stationDrive} from './kamppi-controller'
import {checkRulePair,replayDrive} from './rule-pair'

function drive(departAt:number,speed?:number,skipLight?:number) {
  const {state,inputs}=stationDrive({departAt,speed,skipLight})
  expect(state).toMatchObject({outcome:'finished',nextLight:3,passedFork:true})
  return {state,record:{...newRecording(85,stationId),inputs}}
}

const languages=['fi','sv','en'] as const
const onsetLabels={fi:'Juuri ennen keltaista',sv:'precis före gult',en:'just before amber'}
function checkDecision(frames:KamppiState[],index:number,cross:number,accepted:boolean) {
  let onset=cross
  while(onset>0 && stationPhase(index,onset-1)==='amber') onset--
  const before=frames[onset-1],gap=stationLights[index].at-stationFront(before)
  const estimate=before.speed+before.speed**2/10
  expect(gap<estimate).toBe(accepted)
  expect(before.nextLight).toBe(index)
  expect(frames[cross].committed).toBe(false)
  const guide=kamppiGuide(frames,'en',[])!
  const {distance,speed}=replayUnits('en')
  const decision='Distance to the line just before amber '+distance(gap)+' ('+speed(before.speed)+') · '+
    'Estimated stopping distance in the game '+distance(estimate)
  expect(guide.describe(before).message).not.toContain(onsetLabels.en)
  expect(guide.describe(frames[onset]).message).toContain(decision)
  expect(guide.describe(frames[cross]).message).toContain(decision)
  expect(guide.describe(frames[cross]).message).toContain(accepted?'accepted the crossing':'marked this crossing as an error')
  expect(guide.describe(frames[cross+1]).message).not.toContain(decision)
  expect(guide.timeline.some(m=>m.tick===onset && m.key.startsWith(onset===cross?'line-':'light-'))).toBe(true)
  return onset
}

// Wait on the brake at the actual spawn. For each pair the controller
// changes only whether it obeys the specified signal, never the light cycle.
it.each([
  [0,'red',0,5.3], [1,'red',0,3], [2,'red',0,3.7],
  [0,'red-amber',144,5.3], [1,'red-amber',312,7.3], [2,'red-amber',0,7.5],
  [0,'amber',792,5.3], [1,'amber',690,5.3], [2,'amber',660,5.3],
] as const)('grades only stop line index %i on %s', (index,phase,departAt,speed)=>{
  const good=drive(departAt,speed),bad=drive(departAt,speed,index)
  const key=phase==='amber'?'amberLight':'redLight'
  const rule=junctionRules[key]
  const {cleanFrames,faultFrames,feedback}=checkRulePair(good,bad,key,rule,key==='redLight'?2:3)
  expect(assess(good.state).scores.find(s=>s.area===rule.area)?.grade).toBe(5)
  const {tick}=feedback
  expect(feedback).toMatchObject({practiceId:stationId,lawCheckedOn:'2026-12-04'})
  expect(feedback.title).toContain(index===2?'Asema-aukio':'Kaivokatu')
  expect(bad.state.events[0]).toMatchObject({light:stationLights[index].id})
  expect(stationLine(faultFrames[tick-1])!.remaining).toBeGreaterThan(0)
  expect(stationLine(faultFrames[tick])).toMatchObject({index,phase})
  expect(stationLine(faultFrames[tick])!.remaining).toBeLessThanOrEqual(0)
  expect(faultFrames[tick].crossedLight).toBe(index)
  const waited=cleanFrames.find(f=>f.crossedLight===index)!
  expect(waited.tick).toBeGreaterThan(tick)
  expect(stationPhase(index,waited.tick)).toBe('green')
  if(phase==='amber') {
    const onset=checkDecision(faultFrames,index,tick,false)
    expect(cleanFrames[onset-1]).toEqual(faultFrames[onset-1])
    expect(cleanFrames.slice(onset,waited.tick).some(f=>f.speed===0)).toBe(true)
  }
  for(const lang of languages) {
    const saved=translateSavedAssessment(assess(bad.state),bad.state,lang)
    expect(saved.events).toEqual(assess(faultFrames[tick],lang).events)
    const guide=kamppiGuide(faultFrames,lang,bad.record.inputs)!
    const crossing=guide.describe(faultFrames[tick])
    expect(crossing.message).toContain(saved.events[0].tip)
    expect(crossing.message.includes(onsetLabels[lang])).toBe(phase==='amber')
    expect(guide.timeline.filter(m=>m.key.startsWith('line-'))[index]).toMatchObject({tick,view:'above'})
  }
})

it.each([[0,768],[1,612],[2,546]])('explains an accepted amber crossing at index %i', (index,departAt)=>{
  const run=drive(departAt)
  const frames=replayDrive(run)
  expect(assess(run.state).events).toEqual([])
  const tick=frames.findIndex(f=>f.crossedLight===index)
  expect(stationPhase(index,tick)).toBe('amber')
  const onset=checkDecision(frames,index,tick,true)
  if(index===2) expect(onset).toBe(tick)
  else expect(frames[tick-1].committed).toBe(true)
})
