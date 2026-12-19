import { beforeAll, expect, it, vi } from 'vitest'
import { crossingFile, junctionFile, readRoadScenarios, schoolFile, steeredFiles } from '../src/content/road-scenarios'
import { prepareCollisions } from '../src/sim/collisions'
import { newRecording, reconstruct, startSession } from '../src/sim/replay'
import { childrenAt, nearChildren } from '../src/sim/school-zone'
import { neutral } from '../src/sim/vehicle'
import { eventsFor, skillGoals } from '../src/learning/assessment'
import { exerciseChoices, steeredLessons } from '../src/view/exercises'

// Register another variant solely by changing the JSON the production loader receives.
vi.mock('../src/content/junctions.json', async importOriginal => {
  const { default: file } = await importOriginal<{ default: typeof junctionFile }>()
  const extra = { ...file.scenarios.yield, id: 'test-junction', title: 'Testiristeys',
    traffic: [{ kind: 'car', x: -40, z: 2, speed: 3, spawnSpread: 4 }],
    goals: { 'Muiden huomioiminen': 'Annoit autolle tilaa.' } }
  return { default: { ...file, seed: 33, spawn: { x: 2, z: 45, speed: 3 },
    triggers: { ...file.triggers, timeLimitSeconds: 0.1 }, scenarios: { ...file.scenarios, extra } } }
})

vi.mock('../src/content/curb-departure.json', async importOriginal => {
  const { default: file } = await importOriginal<{ default: typeof steeredFiles.departure }>()
  const extra = { ...file.scenarios.standard, id: 'test-departure', title: 'Toinen lähtö',
    traffic: [{ kind: 'car', x: 1.55, z: 75, speed: 4 }], goals: { 'Muiden huomioiminen': 'Jätit tilaa.' } }
  return { default: { ...file, seed: 123, triggers: { ...file.triggers, timeLimitSeconds: 0.1 },
    scenarios: { ...file.scenarios, extra } } }
})

vi.mock('../src/content/school-zone.json', async importOriginal => {
  const { default: file } = await importOriginal<{ default: typeof schoolFile }>()
  const standard = file.scenarios.standard
  const extra = { ...standard, id: 'test-school', title: 'Koulun sivuportti', traffic: [
    { ...standard.traffic[0], x: 6, z: 12, speed: 0.6, speedSpread: 0, startDelay: 1, walkDistance: 1.5 },
  ], goals: { 'Muiden huomioiminen': 'Sovitit vauhtisi sivuportille.' } }
  return { default: { ...file, seed: 39, triggers: { ...file.triggers, cautionSpeed: 16 },
    scenarios: { ...file.scenarios, extra } } }
})

beforeAll(prepareCollisions)

it('replays the selected school traffic and grades the approach to its actual position', () => {
  const record = newRecording(undefined, 'test-school')
  expect(record).toMatchObject({ version: 1, seed: 39 })
  expect(exerciseChoices.find(s => s.id === record.scenarioId)).toMatchObject({
    title: 'Koulun sivuportti', brief: expect.stringContaining('16 km/h') })
  const start = startSession(record.scenarioId)
  if (start.world !== 'school') throw new Error('Expected the school map')
  expect(skillGoals(start)).toEqual({ 'Muiden huomioiminen': 'Sovitit vauhtisi sivuportille.' })
  expect(childrenAt(60, start.children)).toEqual([{ x: 6, z: 12, stride: 0 }])
  expect(childrenAt(120, start.children)[0].x).toBeCloseTo(5.4)
  expect(childrenAt(300, start.children)).toEqual([{ x: 4.5, z: 12, stride: 0 }])
  record.inputs.push(...Array(600).fill({ ...neutral, gas: true }))
  const frames = reconstruct(record)
  expect(frames[0]).toEqual(start)
  const end = frames.at(-1)!
  expect(end.outcome).toBe('finished')
  const event = eventsFor(end).find(e => e.title === schoolFile.rules.children.title)!
  expect(event.tip).toContain('16 km/h')
  expect(nearChildren(frames[event.tick - 1].z, start.children)).toBe(false)
  expect(nearChildren(frames[event.tick].z, start.children)).toBe(true)
  expect(nearChildren(frames[event.tick].z)).toBe(false)
})

it('rejects invalid school signs, pavement paths, caution criteria and reused IDs', () => {
  function rejects(field: string, change: (file: typeof schoolFile) => void) {
    const file = structuredClone(schoolFile)
    change(file)
    expect(() => readRoadScenarios(junctionFile, crossingFile, steeredFiles, file)).toThrow(field)
  }
  rejects('school-zone.map', f => { f.map.exitZ = f.map.entryZ })
  rejects('school-zone.map.limits', f => { f.map.schoolLimit = 0 })
  rejects('school-zone.triggers.caution', f => { f.triggers.approachDistance = -1 })
  rejects('school-zone.traffic', f => { f.scenarios.standard.traffic[0].walkDistance = 5 })
  rejects('school-zone.traffic', f => { f.scenarios.standard.traffic[0].z = f.map.exitZ - 1 })
  rejects('school-zone.traffic', f => { f.scenarios.standard.traffic[0].startDelay = -1 })
  rejects('.id (koivula-departure)', f => { f.scenarios.standard.id = steeredFiles.departure.scenarios.standard.id })
})

it('keeps the selected steered variant through grading and old and new archive versions', () => {
  const record = newRecording(undefined, 'test-departure')
  expect(record).toMatchObject({ version: 42, seed: 123 })
  expect(exerciseChoices.filter(s => s.id === record.scenarioId)).toEqual([steeredLessons.get(record.scenarioId)])
  expect(steeredLessons.get(record.scenarioId)?.title).toBe('Toinen lähtö')
  const state = startSession(record.scenarioId)
  expect(state).toMatchObject({ world: 'departure', scenarioId: 'test-departure', trafficX: 1.55, trafficZ: 75, trafficSpeed: 4 })
  expect(skillGoals(state)).toEqual({ 'Muiden huomioiminen': 'Jätit tilaa.' })
  expect(startSession(steeredFiles.departure.scenarios.standard.id)).toMatchObject({ trafficX: 1.8, trafficZ: 54, trafficSpeed: 7.5 })
  record.inputs.push(...Array(6).fill(neutral))
  for (const version of [1, 2, 5, 42] as const) {
    const frames = reconstruct({ ...record, version })
    expect(frames[0]).toEqual(state)
    expect(frames[5].outcome).toBe('driving')
    expect(frames[6]).toMatchObject({ outcome: 'timeout', tick: 6, trafficZ: expect.closeTo(74.6) })
  }
})

it('rejects unusable geometry, traffic and duplicate IDs on steered maps', () => {
  function rejects(field: string, change: (files: typeof steeredFiles) => void) {
    const files = structuredClone(steeredFiles)
    change(files)
    expect(() => readRoadScenarios(junctionFile, crossingFile, files)).toThrow(field)
  }
  rejects('left-turn.map.exit', f => { f['left-turn'].map.exit = 'itä' })
  rejects('left-turn.map.oncomingOffset', f => { f['left-turn'].map.oncomingOffset = -2 })
  rejects('cycle-turn.map.trackOffset', f => { f['cycle-turn'].map.trackOffset = 0.1 })
  rejects('cycle-turn.triggers.finishX', f => { f['cycle-turn'].triggers.finishX = 180 })
  rejects('roundabout.map', f => { f.roundabout.map.laneRadius = f.roundabout.map.outerRadius })
  rejects('left-turn.triggers.finishX', f => { f['left-turn'].triggers.finishX = f['left-turn'].spawn.x + 1 })
  rejects('roadworks.map', f => { f.roadworks.map.controllerZ = f.roadworks.map.nearZ })
  rejects('koivula-rural-tour.thaw', f => { f['rural-tour'].scenarios.thaw.thaw.patches[0].side = -1 })
  rejects('roadworks-controller.traffic', f => { f.roadworks.scenarios.controller.traffic[0].speed = 0 })
  rejects('railway.map', f => { f.railway.map.crossbuckZ = 0 })
  rejects('railway-train.traffic', f => { f.railway.scenarios.train.traffic[0].frontDistance = 0 })
  rejects('emergency-behind.rearAmbulance', f => { f['lane-change'].scenarios.rearAmbulance.rearAmbulance.z = f['lane-change'].spawn.z })
  rejects('departure.traffic', f => { f.departure.scenarios.standard.traffic.length = 0 })
  rejects('scooter-turn.traffic', f => { f['cycle-turn'].scenarios.scooter.traffic[0].speed = 7 })
  rejects('cycle-turn.traffic', f => { f['cycle-turn'].scenarios.standard.traffic[0].kind = 'car' })
  rejects('narrow-street.traffic', f => { f['narrow-street'].scenarios.standard.traffic[0].x = NaN })
  rejects('left-turn.traffic', f => { f['left-turn'].scenarios.standard.traffic[0].spawnSpread = 70 })
  rejects('.id (koivula-left-turn)', f => { f.departure.scenarios.standard.id = f['left-turn'].scenarios.standard.id })
})

it('runs an authored variant through the picker, assessment and saved replay', () => {
  const record = newRecording(undefined, 'test-junction')
  expect(record).toMatchObject({ version: 70, seed: 33 })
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
  rejects('koivula-pedestrian-fog.weather', file => { file.scenarios.fog.weather = 'mistake' })
  rejects('.spawn', file => { file.spawn.speed = -1 })
  rejects('.triggers.finishZ', file => { file.triggers.finishZ = file.spawn.z })
  rejects('.goals', file => { Object.assign(file.scenarios.walking.goals, { typo: 'Tavoite' }) })
  rejects('.traffic', file => { file.scenarios.screened.traffic.length = 0 })
  rejects('.childRun', file => { file.scenarios.runningChild.childRun.approachMetres = 100 })
  rejects('.childRun', file => { file.scenarios.runningChild.childRun.maxWaitSeconds = -1 })
  const file = structuredClone(junctionFile)
  file.scenarios.stop.traffic[0].kind = 'pedestrian'
  expect(() => readRoadScenarios(file, crossingFile)).toThrow('koivula-stop.traffic')
})
