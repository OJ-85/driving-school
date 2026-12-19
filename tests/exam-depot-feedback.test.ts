import {expect,it} from 'vitest'
import {referenceExam} from '../scripts/reference-exam'
import {assessmentText} from '../src/content/assessment-translations'
import {drills} from '../src/content/course-scenarios'
import {examRoadText} from '../src/content/exam-road-text'
import {translateSavedAssessment} from '../src/learning/assessment'
import {examAttempt,examRecommendation,finishExamStage,packExamStages} from '../src/learning/exam'
import {playRecording} from '../src/sim/headless'

it('orders both depot decisions by time and prioritises severity before time in the recommendation',async()=>{
  const stages=await referenceExam('short',61)
  const {record,end}=stages.pop()!
  if(end.world!=='exam-road' || !end.parking?.exit) throw Error('Expected the final depot task')
  const {exit}=end.parking,offset=end.tick-end.parking.tick
  const door=offset+exit.openedAt!
  expect(record.inputs[offset].check).toBe('mirror-center')
  expect(record.inputs[offset+exit.shoulderTick!-1].check).toBe('shoulder-left')
  delete record.inputs[offset].check
  delete record.inputs[offset+exit.shoulderTick!-1].check
  const run=await playRecording(record)
  if(run.state.world!=='exam-road' || !run.state.parking) throw Error('Expected the recorded depot task')
  const reverse=offset+run.state.parking.uncheckedReverseTick!
  const stage=finishExamStage(run.state,record)
  const {assessment}=stage
  expect(assessment.events.map(e=>e.tick)).toEqual([reverse,door])
  expect(assessment.weakest?.worst).toBe(assessment.events[0])
  const attempt=examAttempt([...stages,stage],'short',61)
  expect(examRecommendation(attempt)).toMatchObject({grade:3,practiceId:drills.reverse.id})
  const archive=packExamStages([stage])[0].summary
  // Earlier archives listed the exit first, with a generic reversing tip.
  const legacy={...assessment,events:[assessment.events[1],{...assessment.events[0],tip:assessmentText.fi.reverseTip}]}
  for(const language of ['fi','sv','en'] as const) {
    const saved=translateSavedAssessment(assessment,run.state,language)
    const reverseEvent=saved.events[0]
    expect(reverseEvent.title).toBe(assessmentText[language].mirrorMissed)
    const tip=examRoadText[language].exitRules.look.tip
    expect(saved.events[1]).toMatchObject({title:examRoadText[language].exitRules.look.title,
      section:'41 § 2 mom. ja harjoituksen havainnointitavoite',lawCheckedOn:'2026-12-19'})
    expect(saved.events[1].tip).toContain(tip)
    expect(saved.events[1].tip).toContain({fi:'Vasen katve jäi tarkistamatta.',sv:'Du kontrollerade inte döda vinkeln',en:'You missed the left blind spot check.'}[language])
    expect(attempt.evidence?.find(row=>row.kind==='improvement')?.[language]).toBe(reverseEvent.tip)
    if(language!=='fi') {
      expect(archive[language].map(row=>row.title)).toEqual(saved.events.map(row=>row.title))
      expect(archive[language][1].tip).toBe(saved.events[1].tip)
      const restored=translateSavedAssessment(legacy,run.state,language)
      expect(restored.events).toEqual([saved.events[1],reverseEvent])
      expect(restored.weakest?.grade).toBe(assessment.weakest?.grade)
      const old={...legacy.events[0],title:'Ovi avattiin tarkistamatta liikennettä',section:'Autosta poistumisen havainnointi',
        tip:examRoadText.fi.exitRules.look.tip}
      delete old.lawCheckedOn
      const earlier=translateSavedAssessment({...legacy,events:[old,legacy.events[1]]},run.state,language)
      expect(earlier.events[0]).toEqual({...old,...examRoadText[language].exitRules.look})
    }
  }
  const engine=record.inputs.find(input=>input.cabin==='stop-engine')!
  delete engine.cabin
  const unsafe=await playRecording(record)
  const serious=finishExamStage(unsafe.state,record)
  expect(serious.assessment.events.map(e=>e.tick)).toEqual([reverse,door,end.tick])
  expect(serious.assessment.events[2]).toMatchObject({section:'41 § 1 mom. ja harjoitusauton varmistaminen',lawCheckedOn:'2026-12-19'})
  expect(serious.assessment.events[2].tip).toContain('Moottori jäi käyntiin.')
  expect(examRecommendation(examAttempt([...stages,serious],'short',61))).toMatchObject({grade:2,practiceId:drills.exit.id})
},30000)
