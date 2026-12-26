import { assess } from '../learning/assessment'
import { packReplay, type SavedReplay } from '../learning/history'
import { roadScenarios } from '../content/road-scenarios'
import { cycleCrossingId, unsignedCycleId } from '../content/cycle-crossing-practice'
import { freeDriveId } from '../content/free-driving'
import { kallioId } from '../content/kallio-approach'
import { stationVersions } from '../content/kamppi-station'
import { cityDriveIds } from '../content/city-drives'
import { kallioYieldId } from '../content/kallio-crossings'
import { plannedKallioId } from '../content/kallio-route-drive'
import { prepareCollisions } from './collisions'
import { checkedInput, isPlainObject } from './drive-input'
import { advanceSession, needsCollisionEngine, newRecording, startRecording, supportedReplayVersion, type Recording, type Session } from './replay'

export function scenarioIds() {
  return Object.values(roadScenarios).flatMap(index => [...index.keys()]).concat(freeDriveId,cycleCrossingId,unsignedCycleId,kallioId,kallioYieldId,plannedKallioId,...stationVersions.keys(),...cityDriveIds).sort()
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
    const input = checkedInput(decide(state), 'Askel ' + (state.tick + 1), true,record.version)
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
  let state = startRecording({scenarioId,seed,version,trafficDensity:record.trafficDensity,entryKmh:record.entryKmh,assists:record.assists,authored:record.authored,freeDestination:record.freeDestination,kallioRoute:record.kallioRoute})
  let runs: SavedReplay['runs']
  if (Array.isArray(record.runs)) {
    runs = record.runs.map((run, i) => {
      if (!isPlainObject(run) || typeof run.ticks !== 'number' || !Number.isSafeInteger(run.ticks) || run.ticks < 1)
        throw new Error('Virheellinen toistomäärä jaksossa ' + (i+1))
      return { input: checkedInput(run.input, 'Jakso ' + (i+1), false,version), ticks: run.ticks }
    })
  } else if (Array.isArray(record.inputs)) {
    runs = record.inputs.map((input, i) => ({ input: checkedInput(input, 'Askel ' + (i+1), false,version), ticks: 1 }))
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
