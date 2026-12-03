import { beforeAll, expect, it, vi } from 'vitest'
import { courseFile, readCourseScenarios } from '../src/content/course-scenarios'
import { skillGoals } from '../src/learning/assessment'
import { lessons } from '../src/learning/lessons'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { advanceSession, newRecording, reconstruct, startSession } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'
import { exerciseChoices } from '../src/view/exercises'

vi.mock('../src/content/practice-course.json', async importOriginal => {
  const { default: file } = await importOriginal<{ default: typeof courseFile }>()
  const short = { ...file.scenarios.stop, id: 'course-short-stop', title: 'Lyhyt pysäytys',
    startAt: { x: 0, z: 5 }, lesson: { number: 21, goal: 'Pysähdy lyhyeltä lähestymiseltä.' },
    goals: { 'Ajoneuvon käsittely': 'Pysähdyit ruudun sisään lyhyeltä lähestymiseltä.' } }
  return { default: { ...file, seed: 39, scenarios: { ...file.scenarios, short } } }
})

beforeAll(prepareCourseCollisions)

it('runs a JSON-only course variant through the picker, lesson path, assessment and archive', () => {
  const record = newRecording(undefined, 'course-short-stop')
  expect(record).toMatchObject({ version: 2, seed: 39 })
  expect(exerciseChoices.filter(s => s.id === record.scenarioId)).toMatchObject([{ title: 'Lyhyt pysäytys' }])
  expect(lessons.at(-1)).toMatchObject({ number: 21, tasks: [{id:record.scenarioId}] })
  let state = startSession(record.scenarioId)
  expect(state).toMatchObject({ variant: 'short', drill: 'stop', x: 0, z: 5 })
  expect(skillGoals(state)).toEqual({ 'Ajoneuvon käsittely': 'Pysähdyit ruudun sisään lyhyeltä lähestymiseltä.' })
  while (state.outcome === 'driving' && state.tick < 1200) {
    const input = { ...neutral, selectGear: 'D' as const, brake: !state.tick || state.z < -7, gas: state.z >= -7 }
    record.inputs.push(input)
    state = advanceSession(state, input, record.version)
  }
  expect(state).toMatchObject({ outcome: 'finished', speed: 0, eventTick: null })
  for (const version of [1, 2] as const) {
    const archive = unpackReplay(packReplay({ ...record, version }))
    expect(reconstruct(archive).at(-1)).toEqual(state)
  }
})

it('rejects invalid starts, gates, bays, traffic, tasks and conflicting lesson numbers', () => {
  function rejects(field: string, change: (file: typeof courseFile) => void) {
    const file = structuredClone(courseFile)
    change(file)
    expect(() => readCourseScenarios(file, new Set())).toThrow(field)
  }
  rejects('map.stopBay', f => { f.map.stopBay.width = 1 })
  rejects('map.steeringGates', f => { f.map.steeringGates.reverse() })
  rejects('map.cones', f => { f.map.cones[0][1] = Infinity })
  rejects('startAt', f => { Object.assign(f.scenarios.stop, { startAt: { x: 0, z: 60 } }) })
  rejects('startAt', f => { Object.assign(f.scenarios.stop, { startAt: { x: -3.5, z: 2 } }) })
  rejects('.traffic', f => { Object.assign(f.scenarios.stop, { traffic: [{ kind: 'car' }] }) })
  rejects('.task', f => { f.scenarios.stop.task = 'unknown' })
  for (const number of [1, 5, 17]) rejects('.lesson', f => { f.scenarios.stop.lesson.number = number })
})
