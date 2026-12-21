import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { assess } from '../src/learning/assessment'
import { examAttempt, examImprovement, examReadiness, examRecommendation, examStages, examVerdict, finishExamStage, recommendedExamPacks, type ExamAttempt, type ExamStageResult } from '../src/learning/exam'
import { failurePacks } from '../src/content/failure-packs'
import { examUploads, packExam, unpackExam, validSharedExam } from '../src/learning/exam-sync'
import { exerciseChoices } from '../src/view/exercises'
import { areas } from '../src/learning/areas'
import { startRoad } from '../src/sim/exam-route'
import { advanceSession, newRecording, reconstruct, startSession, type Session } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

import fullDriver from '../scripts/full-exam-driver'
import routeDriver from '../scripts/exam-driver'
import { HZ } from '../src/sim/vehicle'

beforeAll(prepareCourseCollisions)

function cleanInput(s: Session): Partial<Input> {
  if (s.world === 'course' && s.drill === 'inspection') return fullDriver(s)
  if (s.world === 'exam-road') return routeDriver(s)
  throw new Error('Missing test driver')
}
function drive(index: number, inputAt = cleanInput): ExamStageResult {
  const { id } = examStages[index]
  const record = newRecording(85, id)
  let state = startSession(id, 85)
  while (state.outcome === 'driving') {
    const input = { ...neutral, ...inputAt(state) }
    record.inputs.push(input)
    state = advanceSession(state, input, 12)
  }
  expect(reconstruct(record).at(-1)).toEqual(state)
  return { assessment: assess(state), outcome: state.outcome, record, end:state }
}

describe('fixed residential exam', () => {
  it('passes a complete clean run and waits for every task', () => {
    const stages: ExamStageResult[] = []
    for (let index = 0; index < examStages.length; index++) {
      expect(examVerdict(stages).complete).toBe(false)
      stages.push(drive(index))
    }
    expect(reconstruct({...stages[1].record,version:9,inputs:stages[1].record.inputs.slice(0,55053)}).at(-1)?.outcome).toBe('finished')
    expect(stages[1].record.inputs.length).toBeGreaterThan(55053)
    const roadMinutes = stages[1].record.inputs.length / (60 * HZ)
    expect(roadMinutes).toBeGreaterThan(14)
    expect(roadMinutes).toBeLessThan(16)
    const result = examVerdict(stages)
    expect(result).toMatchObject({ complete: true, reason: null })
    expect(result.scores.map(row => row.grade)).toEqual([5, 5, 5, 5])
    const attempt = examAttempt(stages)
    expect(examRecommendation(attempt)).toBeUndefined()
    const evidence = attempt.evidence!
    expect(evidence).toHaveLength(4)
    expect(evidence.every(row => row.kind === 'strength' && row.sv && row.en)).toBe(true)
    expect(evidence.find(row => row.area === areas[0])).toMatchObject({
      scenarioId:examStages[1].id,en:'You stopped at the depot and reversed into the parking bay.',
    })
  })
  it('interrupts a collision at the crossing and retains the earlier inspection error', () => {
    const stages = [drive(0,s=>s.tick<6?{}:cleanInput(s)), drive(1, () => ({ gas: true }))]
    for (const version of [1, 2] as const) {
      const final = reconstruct({ ...stages[1].record, version }).at(-1)!
      expect(final).toMatchObject({ tick: 347, outcome: 'collision', events: [{ tick: 250 }, { tick: 347, rule: 'contact' }] })
    }
    const result = examVerdict(stages)
    expect(result.complete).toBe(true)
    expect(result.reason).toMatch(/keskeytti/)
    expect(result.scores.map(row => row.grade)).toEqual([null, 1, 3, 3])
  })
  it('archives a terminal verdict and rejects attempts still underway', () => {
    const inspection = drive(0)
    expect(() => examAttempt([inspection])).toThrow('kesken')
    const stages = [inspection, drive(1, () => ({ gas: true }))]
    const saved = examAttempt(stages)
    expect(saved).toMatchObject({ scores: examVerdict(stages).scores, reason: examVerdict(stages).reason,
      ticks: stages[0].record.inputs.length + stages[1].record.inputs.length })
    expect(saved.answers).toBeUndefined()
    expect(saved.practicePacks).toEqual(['crossing'])
    expect(examRecommendation(saved)).toEqual({area:areas[1],grade:1,practiceId:'koivula-pedestrian'})
    expect(packExam(saved,true,false).practiceId).toBeUndefined()
    expect(unpackExam(packExam(saved)).practiceId).toBe('koivula-pedestrian')
    const conflict = saved.evidence?.find(row => row.area === areas[1])
    expect(conflict).toMatchObject({kind:'improvement',scenarioId:examStages[1].id,
      fi:stages[1].assessment.scores.find(row => row.area === areas[1])!.worst!.tip})
    expect(conflict?.en).toBeTruthy()
    expect(validSharedExam(packExam(saved))).toBe(true)
    expect(unpackExam(packExam(saved)).evidence).toEqual(saved.evidence)
    expect(packExam(saved,false).evidence).toBeUndefined()
  })
  it('keeps a demonstrated strength alongside the most severe later mistake in the same area', () => {
    const entry = startSession('koivula-rural-right',85), tour = startSession('koivula-rural-tour-generated-v1',85)
    if (entry.world !== 'rural-entry' || tour.world !== 'rural-tour') throw Error('Expected rural exam stages')
    const entryStage = finishExamStage({...entry,outcome:'finished',events:[{tick:1,rule:'signal'}]},newRecording(85,entry.scenarioId))
    const tourStage = finishExamStage({...tour,outcome:'finished'},newRecording(85,tour.scenarioId))
    const collision = drive(1, () => ({gas:true}))
    const evidence = examAttempt([entryStage,tourStage,collision],'full').evidence!.filter(item => item.area === areas[1])
    expect(evidence).toHaveLength(2)
    expect(evidence.find(item => item.kind === 'strength')).toMatchObject({scenarioId:tour.scenarioId,en:expect.any(String)})
    expect(evidence.find(item => item.kind === 'improvement')).toMatchObject({
      scenarioId:examStages[1].id, fi:collision.assessment.scores.find(row => row.area === areas[1])!.worst!.tip,
    })
  })

  it.each([
    ['limit','koivula-school-zone'], ['stop','koivula-stop'], ['yield','koivula-pedestrian'],
  ] as const)('opens targeted practice after passing the road stage with a %s mistake', (rule,id) => {
    const road = startRoad()
    const stage = finishExamStage({...road,outcome:'finished',events:[{tick:120,rule,at:40}]},newRecording(85,examStages[1].id))
    const attempt = examAttempt([drive(0),stage])
    expect(attempt.reason).toBeNull()
    expect(examRecommendation(attempt)?.practiceId).toBe(id)
    expect(exerciseChoices.some(task => task.id === id)).toBe(true)
  })

  it('uses the weakest rated area for older grades and skips unassessed areas', () => {
    const attempt: ExamAttempt = {id:'older',endedAt:1,reason:null,ticks:60,scores:[
      {area:areas[0],grade:null},{area:areas[1],grade:4},{area:areas[3],grade:3},{area:areas[2],grade:3},
    ]}
    expect(examRecommendation(attempt)).toEqual({area:areas[2],grade:3,practiceId:'koivula-departure'})
    expect(examRecommendation({...attempt,scores:[]})).toBeUndefined()
  })

  it('keeps exam uploads within the byte limit with multilingual evidence', () => {
    const evidence = areas.flatMap(area => (['strength','improvement'] as const).map(kind =>
      ({area,kind,scenarioId:examStages[0].id,fi:'Ä'.repeat(500),sv:'Ö'.repeat(500),en:'A'.repeat(500)})))
    const attempts = Array.from({length:42},(_,i) => ({
      id:String(i),scores:areas.map(area => ({area,grade:3 as const})),endedAt:i,reason:null,ticks:60,evidence,
    }))
    const batches = [...examUploads(attempts,true)]
    expect(batches.length).toBeGreaterThan(2)
    expect(batches.flat().map(row => row.id)).toEqual(attempts.map(row => row.id))
    for (const batch of batches) expect(new TextEncoder().encode(JSON.stringify({attempts:batch,withPractice:true})).length).toBeLessThanOrEqual(256*1024)
  })

  it('counts consecutive passes by finish time and restarts after a failure', () => {
    const pass = (endedAt: number): ExamAttempt => ({ id: String(endedAt), endedAt, ticks: 20,
      scores: areas.map(area=>({area,grade:4})), reason: null, answers: new Map(areas.map(area=>[area,4])) })
    const failure = { ...pass(4), reason: 'Keskeytys' }
    expect(examReadiness([])).toBe(0)
    expect(examReadiness([pass(2), pass(1)])).toBe(2)
    expect(examReadiness([pass(3), pass(1), pass(5), pass(2)])).toBe(3)
    expect(examReadiness([pass(1), failure, pass(3), pass(2)])).toBe(0)
    expect(examReadiness([pass(1), pass(6), failure, pass(5)])).toBe(2)
    expect(examReadiness([pass(3), { ...failure, answers: undefined }])).toBeNull()
    const partial = { ...pass(4), answers: new Map([[areas[0],3 as const]]) }
    expect(examReadiness([pass(3),pass(5),partial])).toBeNull()
    expect(packExam(partial).answers).toBeUndefined()
    const unsure: ExamAttempt = { ...pass(4), answers:new Map(areas.map(area=>[area,null])) }
    expect(examReadiness([pass(3),pass(5),unsure])).toBe(3)
    expect(packExam(unsure).answers).toEqual([null,null,null,null])
  })
  it('ends an unfinished task without awarding a pass', () => {
    const stages = [drive(0, () => ({}))]
    expect(examVerdict(stages)).toMatchObject({ complete: true, reason: 'Annettu tehtävä jäi kesken.' })
    expect(examAttempt(stages).practicePacks).toEqual(['inspection'])
  })
})

describe('practice after a failed exam', () => {
  it('links each improvement to its own recorded event only after reflection', () => {
    const inspection = drive(0), impact = drive(1, () => ({gas:true}))
    const attempt = examAttempt([inspection,impact])
    const summaries = [inspection,impact].map(stage => ({
      scenarioId:stage.record.scenarioId, assessment:JSON.parse(JSON.stringify(stage.assessment)) as typeof stage.assessment,
    }))
    const advice = attempt.evidence!.find(item => item.kind==='improvement' && item.area===areas[1])!
    expect(examImprovement(attempt,advice,summaries)).toBeUndefined()
    attempt.answers = new Map(areas.map(area=>[area,null]))
    const match = examImprovement(attempt,advice,summaries)!
    expect(match).toMatchObject({index:1,practiceId:'koivula-pedestrian'})
    const events = summaries[1].assessment.events
    expect(match.event).toBe(events[match.eventIndex])
    expect(match.event.tip).toBe(advice.fi)
    expect(examImprovement(attempt,{...advice,kind:'strength'},summaries)).toBeUndefined()
    expect(examImprovement(attempt,{...advice,fi:'Older wording'},summaries)).toBeUndefined()
    expect(examImprovement(attempt,{...advice,scenarioId:summaries[0].scenarioId},summaries)).toBeUndefined()
    expect(examImprovement(attempt,advice,[summaries[0]])).toBeUndefined()
    events.unshift({...match.event,title:'Other event at the same tick'})
    expect(examImprovement(attempt,advice,summaries)?.event).toBe(match.event)
    events.push({...match.event})
    expect(examImprovement(attempt,advice,summaries)).toBeUndefined()
    events.pop()
    attempt.scores.find(row=>row.area===advice.area)!.grade=3
    expect(examImprovement(attempt,advice,summaries)).toBeUndefined()
  })

  it('keeps both practice topics when two different area grades cause the failure', () => {
    const road = startRoad()
    road.outcome = 'finished'
    road.events = [{tick:100, rule:'stop', at:300}, {tick:200, rule:'yield', at:500}, {tick:300, rule:'stop', at:700}]
    const stages = [drive(0), {outcome:road.outcome, assessment:assess(road), record:newRecording(85, examStages[1].id)}]
    expect(examAttempt(stages)).toMatchObject({reason:expect.stringContaining('arvosana oli 2'), practicePacks:['yielding','crossing']})
  })

  it('only offers distinct, playable standalone exercises in each pack', () => {
    const playable = new Set(exerciseChoices.map(exercise => exercise.id))
    for (const pack of Object.values(failurePacks)) {
      expect(pack.exercises.length).toBeGreaterThan(1)
      expect(new Set(pack.exercises).size).toBe(pack.exercises.length)
      expect(pack.exercises.every(id => playable.has(id))).toBe(true)
    }
  })

  it('uses the recorded cause and falls back to the area grades for older failures', () => {
    const old: ExamAttempt = { id:'legacy', endedAt:1, ticks:10, reason:'Hylätty',
      scores:[{area:areas[0],grade:2},{area:areas[2],grade:2},{area:areas[3],grade:null}] }
    expect(recommendedExamPacks(old)).toEqual(['handling','observation'])
    expect(recommendedExamPacks({...old, practicePacks:['parking']})).toEqual(['parking'])
    expect(recommendedExamPacks({...old, reason:null})).toEqual([])
  })
})
