import {expect,it} from 'vitest'
import {technicalChecks} from '../src/content/technical-checks'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {inspectionPart,inspectionText} from '../src/content/inspection-language'
import {examStagesFor,examVerdict,finishExamStage} from '../src/learning/exam'
import {packReplay} from '../src/learning/history'
import {playRecording} from '../src/sim/headless'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {drills,stepPractice} from '../src/sim/practice'
import {neutral,type Input} from '../src/sim/vehicle'
import {inspectionGuide} from '../src/view/inspection-guide'
import {lastInspected} from '../src/sim/technical-inspection'
import {checkFinding,replayDrive} from './rule-pair'

const cabin:Partial<Input>[]= [{cabin:'door'},{cabin:'belt'},{cabin:'seat-middle'},
  {check:'mirror-left'},{check:'mirror-center'},{check:'mirror-right'}]
function run(id:string,seed:number){
  const record=newRecording(seed,id)
  const initial=startRecording(record)
  if(initial.world!=='course') throw Error('Expected parked car')
  let state=initial
  function input(action:Partial<Input>){
    const value={...neutral,...action}
    record.inputs.push(value)
    state=stepPractice(state,value)
    return state
  }
  return {record,input,state:()=>state}
}

for(const [topic,part] of technicalChecks.entries()) for(const fault of [false,true]){
  it('pairs decisions for '+part.name+' with a '+(fault?'faulty':'sound')+' reading',()=>{
    const seed=topic+(fault?(4<<topic):0)
    function drive(hold:boolean) {
      const {record,input}=run(drills.examInspection.id,seed)
      cabin.forEach(input)
      input({cabin:'approve-component'}) // Cannot decide without looking.
      input({cabin:'inspect-component'})
      input({cabin:'inspect-component'}) // Does not create a second reading.
      input({cabin:hold?'hold-component':'approve-component'})
      input({})
      const state=input({cabin:'finish'})
      return replayDrive({state,record})
    }
    const clean=drive(fault),wrong=drive(!fault)
    expect(clean.slice(0,10)).toEqual(wrong.slice(0,10))
    expect(assess(clean[12]).events).toEqual([])
    expect(clean[12]).toMatchObject({outcome:'finished',eventTick:null})
    expect(wrong[12]).toMatchObject({outcome:fault?'danger':'finished',eventTick:10})
    checkFinding(wrong[12],10,{
      area:'Oman toiminnan hallinta',section:'Harjoitusradan tavoite',severity:fault?'vaaratilanne':'virhe',
      title:part.name,tip:part.readings[fault?1:0],
    },fault?1:3)
    expect(assess(wrong[12]).suggestion).toBe(drills.technical.id)
    for(const language of ['fi','sv','en'] as const){
      const guide=inspectionGuide(wrong,language)!,copy=inspectionText[language],part=inspectionPart(topic,language)
      expect(guide.observations.map(m=>[m.key,m.tick])).toEqual([['reading-'+topic,8],['decision-'+topic,10]])
      expect(guide.describe(wrong[7]).reading).not.toContain(part.readings[fault?1:0])
      const reading=guide.describe(wrong[8])
      expect(reading.reading).toContain(part.readings[fault?1:0])
      expect(reading.message).toBe(part.instruction)
      const decision=guide.describe(wrong[10])
      expect(decision.reading).toBe(reading.reading)
      expect(decision.message).toBe((fault?copy.approved:copy.held)+' '+(fault?part.remedy:copy.sound))
      expect(guide.describe(wrong[11])).toEqual(decision)
      expect(inspectionGuide(clean,language)!.describe(clean[10]).message)
        .toBe((fault?copy.held:copy.approved)+' '+(fault?part.remedy:copy.sound))
    }
  })
}

it('keeps the previous decision in view until the next observation in a rotated assignment',()=>{
  const {record,input}=run(drills.technical.id,3)
  cabin.forEach(input)
  for(let i=0;i<4;i++){
    input({cabin:'inspect-component'})
    input({cabin:'approve-component'})
    input({})
  }
  const state=input({cabin:'finish'}),frames=replayDrive({record,state})
  const guide=inspectionGuide(frames,'en')!
  expect(guide.observations.map(m=>m.key)).toEqual([3,0,1,2].flatMap(topic=>['reading-'+topic,'decision-'+topic]))
  expect(lastInspected(frames[6].cabin.technical!)).toBeUndefined()
  expect(lastInspected(frames[9].cabin.technical!)?.topic).toBe(3)
  expect(lastInspected(frames[10].cabin.technical!)?.topic).toBe(0)
})
it.each(technicalChecks.map((part,topic)=>({part,topic})))('requires the assigned $part.name observation in either exam and reproduces both readings',async({topic})=>{
  for(const kind of ['short','full'] as const) for(const fault of [false,true]){
    const seed=topic+(fault?(4<<topic):0)
    const test=run(examStagesFor(kind,seed)[0].id,seed)
    cabin.forEach(test.input)
    expect(test.input({cabin:'approve-component'}).cabin.technical).toEqual([{topic,fault,observed:false}])
    expect(test.input({cabin:'finish'}).outcome).toBe('driving')
    expect(test.input({cabin:'inspect-component'}).cabin.technical![0].observed).toBe(true)
    test.input({cabin:fault?'hold-component':'approve-component'})
    const final=test.input({cabin:'finish'})
    expect(final.outcome).toBe('finished')
    expect(assess(final).events).toEqual([])
    expect(finishExamStage(final,test.record).replacementCar ?? false).toBe(fault)
    expect((await playRecording(packReplay(test.record))).state).toEqual(final)
    const frames=reconstruct(test.record)
    expect(frames[8]).toMatchObject({cabin:{technical:[{observed:false}]}})
    expect(frames[9]).toMatchObject({cabin:{technical:[{observed:true}]}})
  }
})
it.each(technicalChecks.map((_,topic)=>topic))('preserves the decision and score when translating saved evidence for component %i',topic=>{
  for(const fault of [false,true]){
    const test=run(drills.examInspection.id,topic+(fault?(4<<topic):0))
    cabin.forEach(test.input)
    test.input({cabin:'inspect-component'})
    const tick=test.input({cabin:fault?'approve-component':'hold-component'}).tick
    const end=test.input({cabin:'finish'}), saved=assess(end)
    for(const language of ['sv','en'] as const){
      const part=inspectionPart(topic,language), copy=inspectionText[language]
      const report=translateSavedAssessment(saved,end,language)
      expect(report.events).toEqual([{...saved.events[0], tick,
        title:part.name+' · '+(fault?copy.acceptedFault:copy.rejectedSound),
        tip:part.readings[fault?1:0]+(fault?' '+part.remedy:'')}])
      expect(report.scores.map(s=>s.grade)).toEqual(saved.scores.map(s=>s.grade))
    }
  }
})
it('stops a defective car approved for departure and records the decision tick in the exam report',()=>{
  const test=run(drills.examInspection.id,4)
  cabin.forEach(test.input)
  test.input({cabin:'inspect-component'})
  const tick=test.input({cabin:'approve-component'}).tick
  const final=test.input({cabin:'finish'})
  expect(final.outcome).toBe('danger')
  const stage=finishExamStage(final,test.record)
  expect(stage.assessment.events).toMatchObject([{tick,severity:'vaaratilanne',tip:expect.stringContaining('pullistuma')}])
  expect(examVerdict([stage],'full',4)).toMatchObject({complete:true,reason:expect.any(String)})
})
it('practises all four checks and distinguishes unnecessary repair from approving a fault',()=>{
  const test=run(drills.technical.id,0)
  cabin.forEach(test.input)
  for(let i=0;i<4;i++){
    expect(test.input({cabin:'finish'}).outcome).toBe('driving')
    test.input({cabin:'inspect-component'})
    test.input({cabin:i===0?'hold-component':'approve-component'})
  }
  const final=test.input({cabin:'finish'})
  expect(final.outcome).toBe('finished')
  expect(assess(final).events).toMatchObject([{severity:'virhe',title:expect.stringContaining('Renkaat')}])
  const legacy=run(drills.inspection.id,4)
  cabin.forEach(legacy.input)
  expect(legacy.input({cabin:'finish'})).toMatchObject({outcome:'finished',eventTick:null})
  expect(legacy.state().cabin.technical).toBeUndefined()
})
