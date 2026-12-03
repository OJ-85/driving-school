import { beforeAll, expect, it, vi } from 'vitest'
import { examFile, examNetwork, readExamScenarios } from '../src/content/exam-scenarios'
import { examRoute, examStages, examStageTitle } from '../src/learning/exam'
import { eventsFor, skillGoals } from '../src/learning/assessment'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { visibleOncoming, stepRoad } from '../src/sim/exam-route'
import { newRecording, reconstruct, startSession } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

vi.mock('../src/content/exam-route.json', async importOriginal => {
  const { default: file } = await importOriginal<{ default: typeof examFile }>()
  const base = file.scenarios.standard
  const alternate = { ...base, id: 'alternate-exam', title: 'Porttireitti', brief: 'Aja sivuportin ohi.',
    traffic: { pedestrians: [0.8, 1.2].map(speed => ({ crosswalk: 'koivu', x: 5.5, speed, speedSpread: 0 })),
      children: [{ ...base.traffic.children[0], z: 15 }], oncoming: [] },
    goals: { 'Muiden huomioiminen': 'Ohitit sivuportin rauhallisesti.' } }
  return { default: { ...file, activeScenarioId: alternate.id, seed: 39, spawn: { x: 1.8, z: -5, speed: 0 },
    triggers: { ...file.triggers, timeLimitSeconds: 0.1, cautionSpeed: 16 },
    scenarios: { ...file.scenarios, alternate } } }
})

beforeAll(prepareCourseCollisions)

it('selects the authored exam and keeps archived variants independently addressable', () => {
  expect(examStages[1]).toEqual({ id: 'alternate-exam', title: 'Porttireitti', instruction: 'Aja sivuportin ohi.' })
  const record = newRecording(undefined, examRoute.id)
  expect(record).toMatchObject({ version: 12, seed: 39 })
  const start = startSession(record.scenarioId)
  if (start.world !== 'exam-road') throw new Error('Expected the exam road')
  expect(start).toMatchObject({ variant: 'alternate', distance: 5, walkers: [{ speed: 0.8 }, { speed: 1.2 }] })
  expect(visibleOncoming(start)).toEqual([])
  expect(skillGoals(start)).toEqual({ 'Muiden huomioiminen': 'Ohitit sivuportin rauhallisesti.' })
  record.inputs.push(...Array(6).fill(neutral))
  for (const version of [1, 2, 3] as const) {
    const frames = reconstruct(unpackReplay(packReplay({ ...record, version })))
    expect(frames[0]).toEqual(start)
    const end = frames[6]
    if (end.world !== 'exam-road') throw new Error('Expected the exam road')
    expect(end.outcome).toBe('timeout')
    expect(end.walkers[0].x).toBeCloseTo(5.42)
    expect(end.walkers[1].x).toBeCloseTo(5.38)
  }
  const old = startSession(examFile.scenarios.standard.id)
  if (old.world !== 'exam-road') throw new Error('Expected the archived exam')
  expect(old.variant).toBe('standard')
  expect(old.walkers).toHaveLength(3)
  expect(visibleOncoming(old).length).toBeGreaterThan(0)
  expect(examStageTitle(examFile.scenarios.standard.id)).toBe('Koivulan koereitti')
  const nearGate = { distance: examNetwork.schoolGate - 18, speed: 5 }
  expect(eventsFor(stepRoad({ ...start, ...nearGate }, neutral))[0].tip).toContain('16 km/h')
  expect(eventsFor(stepRoad({ ...old, ...nearGate }, neutral))).toEqual([])
})

it('rejects unusable alignment, signs, actor paths, triggers and active exam IDs', () => {
  function rejects(field: string, change: (file: typeof examFile) => void) {
    const file = structuredClone(examFile)
    change(file)
    expect(() => readExamScenarios(file, new Set())).toThrow(field)
  }
  rejects('activeScenarioId', f => { f.activeScenarioId = 'missing' })
  rejects('.spawn', f => { f.spawn.x = -1 })
  rejects('map.streets', f => { f.map.streets[1].cue = 'unknown' })
  rejects('map.bends', f => { f.map.streets[1].bends[1].at = 1 })
  rejects('map.encounters', f => { f.map.streets[1].stopLines.push(1) })
  rejects('.triggers', f => { f.triggers.walkStartDistance = -5 })
  rejects('traffic.pedestrians', f => { f.scenarios.standard.traffic.pedestrians[0].crosswalk = 'missing' })
  rejects('traffic.children', f => { f.scenarios.standard.traffic.children[0].walkDistance = 6 })
  rejects('traffic.oncoming', f => { f.scenarios.standard.traffic.oncoming[0].spacing = 0 })
})
