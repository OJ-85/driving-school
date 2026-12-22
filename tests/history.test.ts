import { learnerAchievements } from '../src/learning/achievements'
import { guidedTaskText } from '../src/content/guided-task-translations'
import { topicLabel } from '../src/content/scenario-picker-text'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { finlandIds, finlandPack } from '../src/content/finland-pack'
import { koivulaIds, packProgress } from '../src/content/practice-packs'
import { dailyChallenge, dailyProgress, dailyRecording } from '../src/learning/daily-challenge'
import { lessons, taskKey } from '../src/learning/lessons'
import { examSummary, lessonProgress, summarizeProgress } from '../src/learning/share-progress'
import { readSnapshot, snapshotFragment } from '../src/learning/instructor-snapshot'
import { lessonEvidence, recentObservations } from '../src/learning/lesson-evidence'
import { planLessons, teachingNotes } from '../src/content/instructor-plans'
import { instructorNotes } from '../src/content/instructor-plan-translations'
import { exerciseChoices } from '../src/view/exercises'
import { sharedPractice } from '../src/view/progress-sharing'
import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { driveReport, packReplay, progressByArea, unpackReplay, type DriveReport } from '../src/learning/history'
import { exampleConflict, newRecording, reconstruct } from '../src/sim/replay'
import { startPractice, stepPractice } from '../src/sim/practice'
import { neutral, type CabinAction, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function inspection(id: number, complete: boolean): DriveReport {
  let s = startPractice('inspection')
  const actions: CabinAction[] = complete ? ['door', 'belt', 'seat-low'] : []
  for (const cabin of actions) s = stepPractice(s, { ...neutral, cabin })
  for (const check of ['mirror-left', 'mirror-center', 'mirror-right'] as const) s = stepPractice(s, { ...neutral, check })
  s = stepPractice(s, { ...neutral, cabin: 'finish' })
  return { ...driveReport(s, 'course-inspection', 'Lähtötarkastus', 1), id: String(id), endedAt: id }
}

describe('saved lesson assessments', () => {
  it('translates matching evidence while retaining historical scores, events and references', () => {
    const end = stepPractice(startPractice('inspection'), { ...neutral, cabin: 'finish' })
    const saved = structuredClone(assess(end))
    const event = saved.events[0]
    const historic = { ...event, tick: 0, title: 'Alkuperäinen havainto' }
    saved.events.unshift(historic)
    const row = saved.scores.find(score => score.area === event.area)!
    row.grade = 2
    event.lawCheckedOn = '2024-01-02'
    const before = structuredClone(saved)
    const translated = translateSavedAssessment(saved, end, 'en')
    expect(translated.events[0]).toEqual(historic)
    expect(translated.events[1]).toMatchObject({ title: assess(end, 'en').events[0].title, tick: event.tick, lawCheckedOn: '2024-01-02' })
    expect(translated.events[1].title).not.toBe(event.title)
    expect(translated.scores.find(score => score.area === event.area)).toMatchObject({ grade: 2, worst: translated.events[1] })
    expect(saved).toEqual(before)
  })
})

describe('daily driving challenge', () => {
  it('rotates at Helsinki midnight, including in summer, and fixes the seed for the whole date', () => {
    for (const midnight of ['2026-12-03T22:00:00Z', '2026-07-10T21:00:00Z']) {
      const time = Date.parse(midnight)
      const first = dailyChallenge(new Date(time))
      const yesterday = dailyChallenge(new Date(time - 1))
      expect(first.day).toBe(yesterday.day + 1)
      expect(first.scenarioId).not.toBe(yesterday.scenarioId)
      expect(dailyChallenge(new Date(time + 86_399_999))).toEqual(first)
    }
    const cycle = Array.from({length:20}, (_, i) => dailyChallenge(new Date(Date.UTC(2026, 11, i + 1, 12))))
    expect(new Set(cycle.map(item => item.scenarioId))).toEqual(new Set(finlandIds))
    for (const challenge of cycle) expect(dailyRecording(challenge)).toMatchObject({scenarioId:challenge.scenarioId, seed:challenge.seed})
    const recurring = dailyChallenge(new Date(Date.UTC(2026, 11, 21, 12)))
    expect(recurring.scenarioId).toBe(cycle[0].scenarioId)
    expect(recurring.seed).not.toBe(cycle[0].seed)
  })

  it('counts completed attempts once supplied by history and credits clean finishes on the chosen date', () => {
    const clean = inspection(1, true), missed = inspection(2, false)
    const rows = [clean, {...clean, dailyDay:41}, {...missed, dailyDay:42}, {...clean, dailyDay:42, outcome:'timeout' as const}]
    expect(dailyProgress(rows,42)).toMatchObject({attempts:2, completed:false, firstTry:false})
    expect(dailyProgress([...rows,{...clean, dailyDay:42}],42)).toMatchObject({attempts:3, completed:true})
  })

  it('counts a day streak, a first-try finish and the last two weeks', () => {
    const clean = inspection(1, true)
    const day = (d: number, at: number, ok = true) => ({...(ok ? clean : inspection(2, false)), id:'r'+d+at, dailyDay:d, endedAt:at})
    const earlier = [day(39, 1), day(40, 1), day(41, 1, false), day(41, 2)]
    expect(dailyProgress(earlier, 42)).toMatchObject({streak:3, completed:false, firstTry:false})
    const today = dailyProgress([...earlier, day(42, 5)], 42)
    expect(today).toMatchObject({streak:4, completed:true, firstTry:true})
    expect(today.recent.slice(-5)).toEqual(['none', 'clean', 'clean', 'clean', 'clean'])
    expect(dailyProgress([...earlier, day(42, 1, false), day(42, 3)], 42).firstTry).toBe(false)
    expect(dailyProgress([day(40, 1)], 42).streak).toBe(0)
  })
})

describe('Koivula core exercises', () => {
  const completed = koivulaIds.map(scenarioId => ({ ...inspection(1, true), scenarioId }))
  it('requires busy traffic for the fourth drive even when older reports lack traffic data', () => {
    const giveWay = { ...completed[3], scenarioId: 'koivula-yield' }
    const rows = [...completed, { ...giveWay, junctionTraffic: 'quiet' as const }]
    expect(packProgress('koivula', rows)).toEqual({completed: 11, next: giveWay.scenarioId})
    expect(packProgress('koivula', [...rows, { ...giveWay, junctionTraffic: 'busy' }])).toEqual({completed: 12, next: undefined})
  })

  it('skips duplicates, event retries and custom traffic on the default junction', () => {
    const rows = [completed[0], completed[0], { ...completed[1], retryFromTick: 0 },
      { ...completed[2], junctionTraffic: 'busy' as const }]
    expect(packProgress('koivula', rows)).toEqual({completed: 1, next: 'koivula-empty'})
    expect(packProgress('koivula', [...rows, completed[1]])).toEqual({completed: 2, next: 'koivula-right'})
  })
})

describe('Finland scenario pack', () => {
  it('offers twenty distinct playable exercises across the three settings', () => {
    expect(finlandPack.map(group => Object.keys(group.sections).length)).toEqual([7, 7, 6])
    expect(finlandIds).toHaveLength(20)
    for (const id of finlandIds) expect(exerciseChoices.some(item => item.id === id)).toBe(true)
  })

  it.each(['sv','en'] as const)('has a title, briefing and topic in %s for every selectable exercise', language => {
    for (const exercise of exerciseChoices) {
      const id = exercise.id
      const text = guidedTaskText(exercise, language)
      expect(text.title, id).not.toBe(exercise.title)
      expect(text.brief, id).not.toBe(exercise.brief)
      expect(topicLabel(exercise.kind, language), id).not.toBe(exercise.kind)
    }
  })

  it('resumes at the first missing clean finish using existing guided and solo reports', () => {
    const clean = inspection(1, true)
    const completed = finlandIds.map(scenarioId => ({ ...clean, scenarioId }))
    const rows = [clean, completed[0], completed[0], { ...completed[1], outcome: 'timeout' as const },
      { ...inspection(2, false), scenarioId: finlandIds[1] }, { ...completed[3], lesson: undefined }]
    expect(packProgress('finland', [...rows, { ...completed[1], retryFromTick: 120 }])).toEqual({completed: 2, next: finlandIds[1]})
    expect(packProgress('finland', completed)).toEqual({completed: 20, next: undefined})
  })
})

describe('instructor lesson plans', () => {
  it('covers the syllabus and connects every listed task to a playable exercise', () => {
    expect(planLessons.map(lesson => lesson.number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
    for (const lesson of planLessons) {
      expect(Object.values(teachingNotes[lesson.number]).every(note => note.trim().length > 0)).toBe(true)
      for (const task of lesson.tasks) expect(exerciseChoices.some(choice => choice.id === task.id)).toBe(true)
    }
  })

  it.each(['sv','en'] as const)('provides preparation, observation and debrief notes for every plan in %s', language => {
    for (const {number} of planLessons) {
      for (const field of ['prepare','observe','debrief'] as const) {
        expect(instructorNotes[language][number][field].trim()).not.toBe('')
        expect(instructorNotes[language][number][field]).not.toBe(teachingNotes[number][field])
      }
    }
  })

  it('counts recurring feedback once per drive across the five latest relevant drives', () => {
    const rows = [1, 2, 4, 3, 5, 6].map(id => inspection(id, id % 2 === 0))
    const row = rows.find(row => row.endedAt === 5)!
    row.assessment.events.push(row.assessment.events[0])
    row.lesson = undefined
    const { recent, recurring } = lessonEvidence(planLessons[0], [...rows, { ...row, id: 'foreign', lesson: 2 }])
    expect(recent.map(item => item.endedAt)).toEqual([6, 5, 4, 3, 2])
    expect(recurring).toHaveLength(1)
    expect(recurring[0]).toMatchObject({ count: 2, reportId: row.id, event: row.assessment.events[0] })
    expect(lessonEvidence(planLessons[0], [row]).recurring).toEqual([])
  })

  it('shows the same five most frequent findings locally and in a shared report without sharing replay links',()=>{
    const rows=[2,4,1,6,3,5].map(id=>inspection(id,false))
    for(const row of rows) {
      const event=row.assessment.events[0]
      const findings=Array.from({length:6},(_,i)=>({...event,title:'Finding '+i}))
      row.assessment.events=row.endedAt>=4 || row.endedAt===1 ? [...findings,{...findings[0],tick:event.tick+1}] : []
      if(row.endedAt>=3) row.assessment.events.push({...event,title:'Frequent'})
    }
    const {total,groups}=recentObservations(rows)
    expect(total).toBe(5)
    expect(groups.map(group=>group[0].event.title)).toEqual(['Frequent','Finding 0','Finding 1','Finding 2','Finding 3'])
    expect(groups[1].map(match=>match.report.endedAt)).toEqual([6,5,4])
    for(const {report,event} of groups[1]) expect(event).toBe(report.assessment.events[0])
    const snapshot=summarizeProgress(rows,123)!
    expect(snapshot.observations.map(row=>[row.title,row.count])).toEqual(groups.map(group=>[group[0].event.title,group.length]))
    for(const item of snapshot.observations) {
      expect(item).not.toHaveProperty('report')
      expect(item).not.toHaveProperty('reportId')
      expect(item).not.toHaveProperty('tick')
    }
  })

  it('requires matching speed for standalone braking runs and keeps guided reports with missing measurements', () => {
    const row = { ...inspection(1, false), lesson: undefined, scenarioId: 'course-braking-ice' }
    const braking = { surface: 'ice' as const, beforeBrake: 1, afterBrake: 10 }
    const rows = [row, { ...row, id: 'fast', braking: { ...braking, entryKmh: 50 as const } },
      { ...row, id: 'other-speed', braking: { ...braking, entryKmh: 30 as const } },
      { ...row, id: 'guided', lesson: 20 }]
    expect(lessonEvidence(planLessons[19], rows).recent.map(r => r.id).sort()).toEqual(['fast', 'guided'])
    expect(lessonEvidence(planLessons[15], rows).recent).toEqual([])
  })
})

describe('learner achievements', () => {
  it('uses the entire drive history and counts each top-scoring area once', () => {
    const clean = inspection(1, true), missed = inspection(2, false)
    const allTop = { ...clean, assessment: { ...clean.assessment, scores: clean.assessment.scores.map(score => ({
      ...score, grade: 5 as const,
    })) } }
    const progress = (rows: DriveReport[]) => learnerAchievements(rows, new Set()).map(item => item.count).slice(0, 4)
    expect(progress([missed, { ...allTop, outcome: 'collision' }])).toEqual([0, 0, 0, 0])
    expect(progress([{ ...clean, assessment: { ...clean.assessment, scores: [] } }])).toEqual([0, 0, 0, 0])
    expect(progress([clean, clean, ...Array(6).fill(missed)])).toEqual([1, 0, 1, 0])
    expect(progress([clean, allTop, missed])).toEqual([1, 0, 4, 0])
    expect(learnerAchievements(Array(12).fill(clean), new Set())[4]).toMatchObject({ count: 10, target: 10 })
  })
  it('honors distinct saved theory answers and completed lesson tasks, including older profiles', () => {
    const passed = new Set(['ohitettu/1', 'teoria/', 'riskiklippi/test', '5/koivula-empty'])
    expect(learnerAchievements([], passed).map(item => item.count)).toEqual([0, 0, 0, 0, 0, 0, 0])
    for (const lesson of lessons.filter(lesson => lesson.number <= 4)) {
      lesson.tasks.forEach((_, i) => passed.add(taskKey(lesson, i)))
    }
    for (let i = 0; i < 12; i++) passed.add('teoria/' + i)
    const items = learnerAchievements([], passed)
    expect(items.map(item => item.count)).toEqual([0, 4, 0, 10, 0, 4, 12])
    expect(items[5].target).toBe(16)
    expect(items[1].remaining).toEqual([])
    expect(items[2].remaining).toHaveLength(4)
  })
})

describe('shared instructor progress', () => {
  it('shares grades, recurring observations and the latest drives from the relevant windows', () => {
    const rows = [6, 2, 4, 3, 5, 1].map(id => inspection(id, id % 2 === 0))
    const snapshot = summarizeProgress(rows, 123)!
    expect(snapshot.recent!.map(drive => [drive.ended, drive.faults])).toEqual([[6, 0], [5, 1], [4, 0], [3, 1], [2, 0]])
    expect(snapshot.recent![0]).toMatchObject({ title: rows[0].title, ended: 6, outcome: rows[0].outcome, faults: 0 })
    const { recent: _recent, ...core } = snapshot
    expect(core).toEqual({ version: 1, created: 123, drives: 6, grades: [[], [], [], [5, 3, 5, 3, 5]],
      observations: [{ area: 3, title: 'Lähtötarkastus jäi kesken', count: 2,
        titles:{sv:'Kontrollen före start blev ofullständig',en:'Pre-drive inspection incomplete'} }] })
    expect(readSnapshot(snapshotFragment(snapshot))).toEqual(snapshot)
    expect(summarizeProgress([], 123)).toBeUndefined()
  })

  it('shares only catalogue labels and a unique plan number for a suggested exercise', () => {
    const snapshot = summarizeProgress([inspection(1,false)], 123)!
    expect(snapshot).not.toHaveProperty('recommendation')
    for (const task of exerciseChoices) {
      const recommendation = sharedPractice('Oman toiminnan hallinta', task)
      const plans = planLessons.filter(plan => plan.tasks.some(item => item.id === task.id))
      expect(recommendation).toEqual({area:3, title:task.title, titles:expect.any(Object),
        ...(plans.length === 1 && {lesson:plans[0].number})})
      for (const lang of ['sv','en'] as const) {
        expect(recommendation.titles?.[lang] ?? recommendation.title).toBe(guidedTaskText(task,lang).title)
      }
      expect(readSnapshot(snapshotFragment({...snapshot, recommendation}))?.recommendation).toEqual(recommendation)
    }
  })

  it('rejects invalid practice labels, plans and areas without grades', () => {
    const snapshot = summarizeProgress([inspection(1,false)], 123)!
    const practice = {area:3,title:'Harjoitus'}
    for (const recommendation of [null, {}, ...[{area:-1},{area:4},{area:1},{area:3.5},{title:''},{title:'a'.repeat(201)},
      {titles:{de:'Test'}},{lesson:0},{lesson:100},{lesson:1.5}].map(change => ({...practice,...change}))]) {
      expect(readSnapshot(snapshotFragment({...snapshot, recommendation} as typeof snapshot))).toBeUndefined()
    }
  })

  it('round-trips optional observation translations and keeps unusually long summaries readable by version 1 readers', () => {
    const snapshot = summarizeProgress([inspection(1,false),inspection(2,false)], 123)!
    const note = snapshot.observations[0]
    note.titles = { sv: 'Kontrollen före start blev ofullständig', en: 'Pre-drive inspection incomplete' }
    expect(readSnapshot(snapshotFragment(snapshot))).toEqual(snapshot)
    for (const titles of [null, [], {en: 5}, {en: ''}, {en: 'x'.repeat(201)}, {fr: 'autre'}]) {
      const row = {...snapshot, observations: [{...note, titles}]}
      const bytes = new TextEncoder().encode(JSON.stringify(row))
      expect(readSnapshot(btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, ''))).toBeUndefined()
    }
    const long = '\u0001'.repeat(199) + 'x'
    const notes = Array.from({length:5}, () => ({ ...note, title:long, titles:{en:long,sv:long} }))
    const recommendation = {area:3, title:long, lesson:1}
    const encoded = snapshotFragment({ ...snapshot, observations:notes, recommendation:{...recommendation,titles:{en:long,sv:long}} })
    expect(encoded.length).toBeLessThanOrEqual(12000)
    expect(readSnapshot(encoded)?.recommendation).toEqual(recommendation)
    expect(readSnapshot(encoded)?.observations).toEqual(notes.map(({area,title,count}) => ({area,title,count})))
    // Links made before the latest drives were added stay readable.
    const { recent: _recent, ...older } = snapshot
    expect(readSnapshot(snapshotFragment(older))).toEqual(older)
  })

  it('shares finished lessons and the latest driving test when known', () => {
    const first = lessons[0]
    const passed = new Set(first.tasks.map((_, index) => taskKey(first, index)))
    const path = { lessons: lessonProgress(passed), exam: examSummary([
      { id:'first', endedAt: 10, kind: 'full' as const, reason: 'Hylätty', submitted:true },
      { id:'next', endedAt: 20, reason: null, submitted:true }]) }
    expect(path.lessons).toEqual({ done: 1, total: lessons.length })
    expect(path.exam).toEqual({ ended: 20, kind: 'short', passed: true, attempts: 2 })
    expect(examSummary([])).toBeUndefined()
    const pending = { id:'b', endedAt:20, reason:'Keskeytys', submitted:false }
    const earlier = { id:'a', endedAt:20, reason:null, submitted:true }
    for (const tests of [[earlier,pending],[pending,earlier]]) {
      expect(examSummary(tests)).toEqual({ended:20,kind:'short',passed:null,attempts:2})
    }
    const snapshot = summarizeProgress([inspection(1,false)], 123, undefined, path)!
    expect(snapshot).toMatchObject(path)
    expect(readSnapshot(snapshotFragment(snapshot))).toEqual(snapshot)
    for (const bad of [{ lessons: { done: 5, total: 2 } }, { exam: { ...path.exam, passed: 'yes' } }, { exam: { ...path.exam, kind: 'long' } }]) {
      const bytes = new TextEncoder().encode(JSON.stringify({ ...snapshot, ...bad }))
      expect(readSnapshot(btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, ''))).toBeUndefined()
    }
  })

  it('shares translated exercise titles and braking speeds while retaining unknown drive titles', () => {
    const base = inspection(1, true)
    const rows = [
      {...base, scenarioId:'course-braking-ice', title:'Jarrutusmatka jäällä · 50 km/h'},
      {...base, scenarioId:'koivula-free-drive-v1', title:'Vapaa ajo Koivulassa'},
      {...base, scenarioId:'retired-exercise', title:'Vanha harjoitus'},
    ]
    const drives = readSnapshot(snapshotFragment(summarizeProgress(rows,123)!))!.recent!
    expect(drives[0].titles).toEqual({sv:'Bromssträcka på is · 50 km/h', en:'Braking distance on ice · 50 km/h'})
    expect(drives[1].titles?.en).toBe('Free driving in Koivula')
    expect(drives[2].title).toBe('Vanha harjoitus')
    expect(drives[2].titles).toBeUndefined()
  })

  it('rejects malformed, oversized, unsupported and inconsistent report links', () => {
    const valid = summarizeProgress([inspection(1, false)], 123)!
    for (const fragment of ['', '%', 'a', 'Z'.repeat(12001), btoa('invalid JSON')]) {
      expect(readSnapshot(fragment)).toBeUndefined()
    }
    for (const change of [{ version: 2 }, { drives: 0 }, { created: 1e17 }, { grades: [[], [], [], [6]] },
      { grades: [[], [], [], [4, 5]] }, { observations: [{ area: 0, count: 2, title: 'Havainto' }] },
      { recent: [{ title: '', ended: 1, outcome: 'finished', faults: 0 }] }, { recent: [{ title: 'Ajo', ended: 1, outcome: '<b>', faults: 0 }] },
      { recent: [{title:'Ajo', ended:1, outcome:'finished', faults:0, titles:{sv:4}}] },
      { recent: Array(6).fill({ title: 'Ajo', ended: 1, outcome: 'finished', faults: 0 }) }]) {
      expect(readSnapshot(btoa(JSON.stringify({ ...valid, ...change })))).toBeUndefined()
    }
  })
})

describe('local drive history', () => {
  it('keeps only the five latest graded drives per area in chronological order', () => {
    const attempts = [7, 4, 6, 1, 2, 5, 3].map(id => inspection(id, id % 2 === 0))
    const recent = { ...attempts[0], id: 'timeout', endedAt: 8, assessment: driveReport(
      { ...startPractice('stop'), outcome: 'timeout' }, 'course-start-stop', 'Pysähtyminen').assessment }
    const { trends, weakest } = progressByArea([recent, ...attempts])
    expect(trends[3].samples.map(item => item.report.endedAt)).toEqual([3, 4, 5, 6, 7])
    expect(trends[3].average).toBe(3.8)
    expect(weakest?.practiceId).toBe('course-inspection')
    expect(trends[0].average).toBeNull()
  })
  it('recommends the weakest measured area across sessions and drops resolved older weaknesses', () => {
    const inspectionRows = Array.from({ length: 5 }, (_, i) => inspection(i + 2, true))
    const crash = driveReport(reconstruct(exampleConflict()).at(-1)!, 'koivula-right', 'Risteys')
    expect(progressByArea([inspection(1, false), ...inspectionRows]).weakest).toBeUndefined()
    const { weakest } = progressByArea([...inspectionRows, crash])
    expect(weakest?.area).toBe('Muiden huomioiminen')
    expect(weakest?.practiceId).toBe('koivula-right')
    expect(progressByArea([]).trends.every(t => !t.samples.length)).toBe(true)
  })
  it('round-trips every tick including inspections, gaze and single-tick controls', () => {
    const record = newRecording(42, 'course-inspection')
    const inputs: Input[] = [neutral, neutral, { ...neutral, cabin: 'door' }, neutral, { ...neutral, cabin: 'seat-high' },
      { ...neutral, check: 'mirror-left' }, { ...neutral, cabin: 'belt' }, { ...neutral, cabin: 'finish' }]
    record.inputs.push(...inputs)
    const saved = packReplay(record)
    expect(saved.runs[0].ticks).toBe(2)
    const restored = unpackReplay(JSON.parse(JSON.stringify(saved)))
    expect(restored).toEqual(record)
    expect(reconstruct(restored)).toEqual(reconstruct(record))
    const crash = exampleConflict()
    expect(packReplay(crash).runs).toHaveLength(3)
    expect(unpackReplay(packReplay(crash))).toEqual(crash)
  })
  it('assigns independent IDs to retries and rejects unfinished attempts', () => {
    const s = stepPractice(startPractice('inspection'), { ...neutral, cabin: 'finish' })
    expect(driveReport(s, 'course-inspection', 'Tarkastus').id).not.toBe(driveReport(s, 'course-inspection', 'Tarkastus').id)
    expect(() => driveReport(startPractice(), 'koivula-practice', 'Rata')).toThrow()
  })
})

describe('daily first try with equal times', () => {
  it('does not count a clean drive as the first try when a failed attempt ended at the same moment', async () => {
    const { dailyProgress } = await import('../src/learning/daily-challenge')
    const base = { scenarioId: 'x', title: 'x', ticks: 1, dailyDay: 42, endedAt: 1000 }
    const clean = { ...base, id: 'b', outcome: 'finished', assessment: { events: [], scores: [] } }
    const failed = { ...base, id: 'a', outcome: 'finished', assessment: { events: [{}], scores: [] } }
    expect(dailyProgress([clean, failed] as any, 42).firstTry).toBe(false)
    expect(dailyProgress([clean] as any, 42).firstTry).toBe(true)
  })
})
