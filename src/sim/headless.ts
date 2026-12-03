import { assess } from '../learning/assessment'
import { packReplay, type SavedReplay } from '../learning/history'
import { roadScenarios } from '../content/road-scenarios'
import { prepareCollisions } from './collisions'
import { isCheck, validHeadPose } from './observation'
import { advanceSession, needsCollisionEngine, newRecording, startRecording, supportedReplayVersion, type Recording, type Session } from './replay'
import { neutral, type Input } from './vehicle'

export function scenarioIds() {
  return Object.values(roadScenarios).flatMap(index => [...index.keys()]).sort()
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype
}

const allowed: Record<Exclude<keyof Input, 'check' | 'head'>, readonly unknown[]> = {
  parkingDisc:['none'],
  gas: [true, false], brake: [true, false], look: [-1,0,1], steer: [-1,0,1],
  selectGear: ['P','R','N','D'], signal: ['off','left','right'],
  cabin: ['door','belt','seat-low','seat-middle','seat-high','inspect-component','approve-component','hold-component','parking-brake','stop-engine','open-driver-door','leave-vehicle','finish'],
  parkingBrake: [true,false], horn: [true,false], hazardLights: [true,false], frontFog: [true,false], rearFog: [true,false], demister: [true,false], wipers: [true,false], highBeam: [true,false], spotHazard: [true,false], attention:['engage','defer','return'],
}

function validateInput(input: unknown, where: string): asserts input is Input {
  if (!isPlainObject(input)) throw new Error(where + ' tarvitsee syöteobjektin.')
  for (const [key, val] of Object.entries(input)) {
    if (key === 'parkingDisc' && typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < 1440) continue
    if (typeof val === 'number' && (key === 'steer' || key === 'gas' || key === 'brake') &&
        val >= (key === 'steer' ? -1 : 0) && val <= 1) continue
    if (key === 'head' && (val === undefined || (validHeadPose(val) && input.look === 0 && input.check === undefined))) continue
    if (key === 'check') {
      if (val === undefined || (typeof val === 'string' && isCheck(val))) continue
    } else if (Object.hasOwn(allowed, key)) {
      if (val === undefined && !Object.hasOwn(neutral, key)) continue
      if (allowed[key as keyof typeof allowed].includes(val)) continue
    }
    throw new Error(where + ' sisältää virheellisen ajosyötteen: ' + key)
  }
  if (!('gas' in input && 'brake' in input && 'look' in input)) throw new Error(where + ' tarvitsee gas-, brake- ja look-arvot.')
}

function checkedInput(value: unknown, where: string, partial: boolean) {
  const input = partial && isPlainObject(value) ? { ...neutral, ...value } : value
  validateInput(input, where)
  return input
}

function simulationReport(record: Omit<Recording, 'inputs'>, state: Session) {
  return { scenarioId: record.scenarioId, seed: record.seed, version: record.version,
    tick: state.tick, outcome: state.outcome, state, assessment: assess(state) }
}

export async function driveScenario(id: string, seed: number | undefined, ticks: number,
  decide: (frame: Session) => unknown, save: boolean, density?: Recording['trafficDensity'], entryKmh?: Recording['entryKmh'], assists?: Recording['assists']) {
  const record = newRecording(seed, id, density, entryKmh, assists)
  let state = startRecording(record)
  if (needsCollisionEngine(record.version)) await prepareCollisions()
  while (state.outcome === 'driving' && state.tick < ticks) {
    const input = checkedInput(decide(state), 'Askel ' + (state.tick + 1), true)
    state = advanceSession(state, input, record.version)
    if (save) record.inputs.push(input)
  }
  return { report: simulationReport(record, state), replay: save ? packReplay(record) : undefined }
}

// Stream packed browser inputs. A large repeat count does not allocate a frame array.
export async function playRecording(data: unknown, tick?: number) {
  const record = isPlainObject(data) && 'replay' in data ? data.replay : data
  if (!isPlainObject(record)) throw new Error('Uusintatiedosto puuttuu.')
  const { version, scenarioId, seed } = record
  if (!supportedReplayVersion(version)) throw new Error('Uusinnan versio ei ole tuettu.')
  if (typeof scenarioId !== 'string' || typeof seed !== 'number' || !Number.isSafeInteger(seed)) throw new Error('Tarkista uusinnan skenaario ja siemen.')
  let state = startRecording({scenarioId,seed,version,trafficDensity:record.trafficDensity,entryKmh:record.entryKmh,assists:record.assists,authored:record.authored})
  let runs: SavedReplay['runs']
  if (Array.isArray(record.runs)) {
    runs = record.runs.map((run, i) => {
      if (!isPlainObject(run) || typeof run.ticks !== 'number' || !Number.isSafeInteger(run.ticks) || run.ticks < 1)
        throw new Error('Virheellinen toistomäärä jaksossa ' + (i+1))
      return { input: checkedInput(run.input, 'Jakso ' + (i+1), false), ticks: run.ticks }
    })
  } else if (Array.isArray(record.inputs)) {
    runs = record.inputs.map((input, i) => ({ input: checkedInput(input, 'Askel ' + (i+1), false), ticks: 1 }))
  } else throw new Error('Uusinnan syötteet puuttuvat.')
  const length = runs.reduce((n, run) => n + run.ticks, 0)
  if (!Number.isSafeInteger(length) || (tick !== undefined && (!Number.isSafeInteger(tick) || tick < 0 || tick > length))) throw new Error('Askel on uusinnan ulkopuolella.')
  const until = tick ?? length
  if (needsCollisionEngine(version)) await prepareCollisions()
  for (const run of runs) {
    if (state.tick >= until || state.outcome !== 'driving') break
    const end = Math.min(state.tick + run.ticks, until)
    while (state.tick < end && state.outcome === 'driving') state = advanceSession(state, run.input, version)
  }
  return simulationReport({ scenarioId, seed, version }, state)
}
