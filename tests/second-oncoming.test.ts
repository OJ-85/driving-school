import {beforeAll,expect,it} from 'vitest'
import {secondCarText} from '../src/content/second-car-text'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {driveReport} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {overtaking,overtakingSteering,secondCarId,type OvertakingState} from '../src/sim/overtaking'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {overtakingCue} from '../src/view/exercises'
import {peltotieGuide} from '../src/view/peltotie-guide'
import {peltotieFeedback,peltotieReplay} from '../src/view/peltotie-review'
import {savedTranslatedTask} from '../src/view/saved-lesson'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)
function drive(wait:number,back:number,seed=85) {
  const record=newRecording(seed,secondCarId)
  let state=startRecording(record) as OvertakingState
  while(state.outcome==='driving') {
    const t=state.tick
    const input:Input={...neutral,gas:state.speed<(t<wait ? 11.55 : 21.65),steer:overtakingSteering(state)}
    if(t===wait+8) input.check='mirror-left'
    if(t===wait+20) input.check='shoulder-left'
    if(t===wait+35) input.signal='left'
    if(t===back) input.check='mirror-right'
    if(t===back+15) input.signal='right'
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as OvertakingState
  }
  return {state,record}
}

for(const seed of [85,12345,98765]) {
  for(const pass of [false,true]) {
    it((pass ? 'passes between the two cars' : 'stays behind safely')+', seed '+seed,()=>{
      const result=pass ? drive(280,1230,seed) : drive(Infinity,Infinity,seed)
      const {state}=result,frames=replayDrive(result)
      expect(state).toMatchObject({outcome:'finished',passed:pass,events:[],phase:'home'})
      expect(assess(state).weakest).toBeUndefined()
      const report=driveReport(state,secondCarId,overtaking.scenarios.choice.title)
      expect(savedTranslatedTask(report)?.id).toBe(secondCarId)
      for(const lang of ['fi','sv','en'] as const) {
        const copy=secondCarText[lang],feedback=peltotieFeedback(state,lang)
        const guide=peltotieGuide(frames,lang,result.record.inputs)!
        const {labels}=peltotieReplay(state,guide.observations,[],lang)
        const first=[...labels].find(([,label])=>label===copy.first)![0]
        const second=[...labels].find(([,label])=>label===copy.second)![0]
        expect(guide.timeline.filter(m=>m.key.startsWith('alongside-')).map(m=>m.tick)).toEqual([first,second])
        expect(guide.checks.map(c=>c.status)).toEqual(pass ? ['valid','valid','valid'] : [])
        expect(frames[first-1].oncoming[0].z).toBeLessThan(frames[first-1].z)
        expect(frames[first].oncoming[0].z).toBeGreaterThanOrEqual(frames[first].z)
        expect(frames[second].oncoming).toHaveLength(1)
        expect(frames[second-1].oncoming[0].z).toBeLessThan(frames[second-1].z)
        expect(frames[second].oncoming[0].z).toBeGreaterThanOrEqual(frames[second].z)
        expect(overtakingCue(frames[0],undefined,lang)).toContain(copy.approach)
        expect(overtakingCue(frames[first],undefined,lang)).toContain(copy.decide)
        expect(feedback.tip).toBe(copy.tip)
        if(pass) {
          expect(frames.find(f=>f.phase==='outbound')!.tick).toBeGreaterThan(first)
          expect(frames.find(f=>f.passed)!.tick).toBeLessThan(second)
          expect(feedback.title).not.toBe(copy.success)
        } else {
          expect(feedback).toMatchObject({title:copy.success,body:copy.stayed})
          expect(overtakingCue(frames[second],undefined,lang)).toContain(copy.follow)
        }
        expect(translateSavedAssessment(report.assessment,state,lang)).toEqual(assess(state,lang))
      }
    })
  }
}

it('isolates forced braking by the second car after a safe start to the pass',()=>{
  const bad=drive(280,1320)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(drive(280,1230),bad,'meeting',overtaking.rules.meeting,2)
  const {tick}=feedback
  expect(faultFrames[tick-1].oncoming.at(-1)?.braking).toBe(false)
  expect(faultFrames[tick].oncoming).toMatchObject([{braking:true}])
  expect(cleanFrames[tick].oncoming.at(-1)?.braking).toBe(false)
  expect(faultFrames.at(-1)).toMatchObject({outcome:'finished',passed:true})
  const guide=peltotieGuide(faultFrames,'en',bad.record.inputs)!
  const {labels}=peltotieReplay(faultFrames.at(-1)!,guide.observations,[],'en')
  expect(labels.get(tick)).toBe(secondCarText.en.braking)
  expect(guide.timeline.find(m=>m.key==='second-brake')?.tick).toBe(tick)
  expect(guide.timeline.find(m=>m.key==='meeting')?.tick).toBe(tick)
  expect(guide.timeline.find(m=>m.key==='gap')).toBeUndefined()
})

it('does not ask for a second meeting if the drive ended at the first car',()=>{
  const result=drive(0,Infinity)
  const {state}=result
  expect(state.outcome).toBe('collision')
  const {labels}=peltotieReplay(state,peltotieGuide(replayDrive(result),'en',result.record.inputs)!.observations,[],'en')
  expect([...labels.values()]).not.toContain(secondCarText.en.second)
  expect([...labels.values()]).not.toContain(secondCarText.en.braking)
  expect(peltotieFeedback(state,'en').tip).toBe(secondCarText.en.interrupted)
})

it('distinguishes cutting in too early from taking too long to return',()=>{
  const {faultFrames,feedback}=checkRulePair(drive(280,1230),drive(280,1140),'returnGap',overtaking.rules.returnGap,2)
  expect(faultFrames[feedback.tick].phase).toBe('returning')
  expect(faultFrames.at(-1)).toMatchObject({outcome:'finished',passed:true})
})
