import { beforeAll, expect, it, vi } from 'vitest'
import { crossingFile, junctionFile, readRoadScenarios } from '../src/content/road-scenarios'
import { prepareCollisions } from '../src/sim/collisions'
import { newRecording, reconstruct, startSession } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'
import { skillGoals } from '../src/learning/assessment'
import { exerciseChoices } from '../src/view/exercises'

// Register another variant solely by changing the JSON the production loader receives.
vi.mock('../src/content/junctions.json', async importOriginal => {
  const { default: file } = await importOriginal<{ default: typeof junctionFile }>()
  const extra = { ...file.scenarios.yield, id: 'test-junction', title: 'Testiristeys',
    traffic: [{ kind: 'car', x: -40, z: 2, speed: 3, spawnSpread: 4 }],
    goals: { 'Muiden huomioiminen': 'Annoit autolle tilaa.' } }
  return { default: { ...file, seed: 33, spawn: { x: 2, z: 45, speed: 3 },
    triggers: { ...file.triggers, timeLimitSeconds: 0.1 }, scenarios: { ...file.scenarios, extra } } }
})

beforeAll(prepareCollisions)

it('runs an authored variant through the picker, assessment and saved replay', () => {
  const record = newRecording(undefined, 'test-junction')
  expect(record).toMatchObject({ version: 3, seed: 33 })
  expect(exerciseChoices.filter(s => s.id === record.scenarioId)).toMatchObject([{ title: 'Testiristeys' }])
  const state = startSession(record.scenarioId)
  const sample = ((Math.imul(33, 1664525) + 1013904223) >>> 0) / 2 ** 32
  expect(state).toMatchObject({ world: 'street', junction: 'extra', x: 2, z: 45, speed: 3,
    traffic: [{ x: -40 - 4 * sample, z: 2, speed: 3, direction: 1 }] })
  expect(skillGoals(state)).toEqual({ 'Muiden huomioiminen': 'Annoit autolle tilaa.' })
  record.inputs.push(...Array(6).fill(neutral))
  const frames = reconstruct(record)
  expect(frames[0]).toEqual(state)
  expect(frames[5].outcome).toBe('driving')
  expect(frames[6]).toMatchObject({ outcome: 'timeout', tick: 6 })
})

it('rejects duplicate archive IDs across maps and exercises in older formats', () => {
  for (const id of [junctionFile.scenarios.right.id, 'course-inspection', 'koivula-exam-route']) {
    const file = structuredClone(crossingFile)
    file.scenarios.walking.id = id
    expect(() => readRoadScenarios(junctionFile, file)).toThrow('id (' + id + ')')
  }
})

it('identifies unusable map, weather, spawn, trigger, goal and traffic data', () => {
  function rejects(field: string, change: (file: typeof crossingFile) => void) {
    const file = structuredClone(crossingFile)
    change(file)
    expect(() => readRoadScenarios(junctionFile, file)).toThrow(field)
  }
  rejects('formatVersion', file => { file.formatVersion = 2 })
  rejects('.map', file => { file.map.id = 'missing-map' })
  rejects('.weather', file => { file.weather = 'missing-weather' })
  rejects('.spawn', file => { file.spawn.speed = -1 })
  rejects('.triggers.finishZ', file => { file.triggers.finishZ = file.spawn.z })
  rejects('.goals', file => { Object.assign(file.scenarios.walking.goals, { typo: 'Tavoite' }) })
  rejects('.traffic', file => { file.scenarios.screened.traffic.length = 0 })
  const file = structuredClone(junctionFile)
  file.scenarios.stop.traffic[0].kind = 'pedestrian'
  expect(() => readRoadScenarios(file, crossingFile)).toThrow('koivula-stop.traffic')
})
