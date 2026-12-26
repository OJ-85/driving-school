import { junctionFile, roadScenarios, steeredFiles } from '../content/road-scenarios'
import { authoredStreetVariant } from '../content/authored-shared-street'
import { authoredOncomingVariant, authoredRiderVariant } from '../content/authored-turns'
import { adjustableJunction, readAuthoredScenario, type AuthoredScenario } from '../content/authored-scenario'
import { isTrafficDensity, type TrafficDensity } from './junction-flow'
import { exampleBrakeDemand } from './vehicle'
import { HZ, junctions, neutral, passedPlayerLane, scenario, start, step, stopLineGap, type Input, type State } from './intersection'
import { courseFile, drills } from '../content/course-scenarios'
import { standardAssists, startAssists, validAssists, type AssistSettings } from './driver-assists'
import { brakingSurfaces, isEntrySpeed, type EntrySpeed } from '../content/braking-surfaces'
import { combinedVersion, reverseVersion, startPractice, stepPractice, type PracticeState } from './practice'
import { startDeparture, stepDeparture, type DepartureState } from './departure'
import { startRuralTour,stepRuralTour,type RuralTourState } from './rural-tour'
import type { AssistedStretch } from './rural-assistance'
import { startSignposted, stepSignposted, type SignpostedState } from './signposted'
import { startOvertaking, stepOvertaking, type OvertakingState } from './overtaking'
import { startMotorway, stepMotorway, type MotorwayState } from './motorway'
import { startRuralEntry, stepRuralEntry, type RuralEntryState } from './rural-entry'
import { startParking, stepParking, type ParkingState } from './parking'
import { startSharedStreet,stepSharedStreet,type SharedStreetState } from './shared-street'
import { startRoadworks, stepRoadworks, type RoadworksState } from './roadworks'
import { startRailway,stepRailway,type RailwayState } from './railway'
import { startBusStop, stepBusStop, type BusStopState } from './bus-stop'
import { startLaneChange, stepLaneChange, type LaneChangeState } from './lane-change'

import { crossings, startCrossing, stepCrossing, type CrossingState } from './crossing'
import { clearWeatherFogLights } from './fog-light-use'

import { cycleSpeedVersion, leftSpeedVersion } from './turn-route'
import { startCycleTurn, stepCycleTurn, type CycleTurnState } from './cycle-turn'

import { startLeftTurn, stepLeftTurn, type LeftTurnState } from './left-turn'

import { roundaboutSpeedVersion, startRoundabout, stepRoundabout, type RoundaboutState } from './roundabout'
import roundabout from '../content/roundabout.json'

import { narrowSpeedVersion, startNarrowStreet, stepNarrowStreet, type NarrowStreetState } from './narrow-street'

import { schoolZone, startSchool, stepSchool, type SchoolState } from './school-zone'

import { examFile } from '../content/exam-scenarios'
import { startRoad, stepRoad, type RouteState } from './exam-route'

import { startAuthoredNight, startNight, stepNight, nightRoad, type NightState } from './night-road'

import { freeDestinations, freeDriveId, type FreeNavigationVersion, supportsFreeNavigation, type FreeDestination } from '../content/free-driving'
import { kallioId } from '../content/kallio-approach'
import { stationRecordingIds, stationVersions } from '../content/kamppi-station'
import { startKamppi, stepKamppi, type KamppiState } from './kamppi'
import { cityDriveVersion, isCityDrive, quietDriveVersion } from '../content/city-drives'
import { startCityDrive, stepCityDrive, type CityDriveState } from './city-drive'
import { kallioYieldId } from '../content/kallio-crossings'
import { defaultKallioRoute, plannedKallioId, type KallioEndpoints } from '../content/kallio-route-drive'
import { startKallio, startKallioYield, stepKallio, type KallioState } from './kallio'
import { cyclePractice } from '../content/cycle-crossing-practice'
import { freeDriveVersion, startCycleCrossingPractice, startFreeDrive, stepFreeDrive, type FreeDriveState } from './free-driving'

export type Session = State | PracticeState | DepartureState | LaneChangeState | SharedStreetState | RoadworksState | RailwayState | BusStopState | ParkingState | MotorwayState | RuralEntryState | OvertakingState | SignpostedState | RuralTourState | CrossingState | CycleTurnState | LeftTurnState | RoundaboutState | NarrowStreetState | SchoolState | RouteState | NightState | FreeDriveState | KallioState | KamppiState | CityDriveState
export function defaultSeed(id: string) {
  if (roadScenarios.nightById.has(id)) return nightRoad.seed
  if (roadScenarios.examById.has(id)) return examFile.seed
  if (roadScenarios.courseById.has(id)) return courseFile.seed
  if (roadScenarios.junctionById.has(id)) return junctionFile.seed
  if (roadScenarios.crossingById.has(id)) return crossings.seed
  if (roadScenarios.schoolById.has(id)) return schoolZone.seed
  return roadScenarios.steeredById.get(id)?.seed ?? 85
}

export function hasAdjustableTraffic(id: string) {
  const name = roadScenarios.junctionById.get(id)
  return name !== undefined && adjustableJunction(name)
}

export function startSession(id: string, seed = defaultSeed(id)): Session {
  if (stationVersions.has(id)) return startKamppi(id)
  if (isCityDrive(id)) return startCityDrive(id,seed)
  if (id === kallioId) return startKallio()
  if (id === kallioYieldId) return startKallioYield(seed)
  if (id === plannedKallioId) return startKallio(defaultKallioRoute,seed)
  if (cyclePractice(id)) return startCycleCrossingPractice(seed,id)
  if (id === freeDriveId) return startFreeDrive(1,seed)
  const night = roadScenarios.nightById.get(id)
  if (night !== undefined) return startNight(night,seed)
  const exam = roadScenarios.examById.get(id)
  if (exam !== undefined) return startRoad(seed, exam)
  const junction = roadScenarios.junctionById.get(id)
  if (junction !== undefined) return start(seed, junction)
  const crossing = roadScenarios.crossingById.get(id)
  if (crossing !== undefined) return startCrossing(crossing, seed)
  const school = roadScenarios.schoolById.get(id)
  if (school !== undefined) return startSchool(seed, school)
  const steered = roadScenarios.steeredById.get(id)
  switch (steered?.world) {
    case 'departure': return startDeparture(steered.variant)
    case 'rural-tour': return startRuralTour(seed,id)
    case 'detour': return startSignposted(steered.variant,true)
    case 'signposted': return startSignposted(steered.variant)
    case 'overtaking': return startOvertaking(seed,steered.variant)
    case 'motorway': return startMotorway(seed,steered.variant)
    case 'rural-entry': return startRuralEntry(seed,steered.variant)
    case 'parking': return startParking(steered.variant)
    case 'shared-street': return startSharedStreet(seed,steered.variant)
    case 'roadworks': return startRoadworks(seed,steered.variant)
    case 'railway': return startRailway(seed,steered.variant)
    case 'bus-stop': return startBusStop(seed,steered.variant)
    case 'lane-change': return startLaneChange(seed,steered.variant)
    case 'cycle-turn': return startCycleTurn(seed, steered.variant)
    case 'left-turn': return startLeftTurn(seed, steered.variant)
    case 'roundabout': return startRoundabout(seed, steered.variant)
    case 'narrow-street': return startNarrowStreet(seed, steered.variant)
  }
  const course = roadScenarios.courseById.get(id)
  if (course) return startPractice(course.key,undefined,seed)
  throw new Error('Tuntematon skenaario.')
}
export function advanceSession(state: Session, input: Input, version: Recording['version']): Session {
  if(input.navigate!==undefined && (!supportsFreeNavigation(version) || state.world!=='free-drive')) throw Error('Tämä tallenne ei tue määränpään vaihtoa.')
  if (state.outcome !== 'driving') return state
  if (!!state.horn !== !!input.horn) state = { ...state, horn: !!input.horn }
  if (input.parkingBrake !== undefined && input.parkingBrake !== state.parkingBrake) {
    state = { ...state, parkingBrake: input.parkingBrake }
  } else if (input.parkingBrake === undefined && state.parkingBrake) {
    input = { ...input, parkingBrake: true }
  }
  const wasActive = state.hazardsSince != null
  const active = input.hazardLights ?? wasActive
  if (active !== wasActive) state = {...state,hazardsSince:active ? state.tick+1 : null}
  // The hazard switch takes priority over the turn stalk until explicitly switched off.
  if (active && input.signal !== 'off') input = {...input,signal:'off'}
  if (input.frontFog !== undefined || input.rearFog !== undefined) {
    state = { ...state, ...(input.frontFog !== undefined && {frontFog:input.frontFog}),
      ...(input.rearFog !== undefined && {rearFog:input.rearFog}) }
  }
  let next = advanceWorld(state,input,version)
  // Derived coaching evidence only. Rebuild it from inputs in saved replays
  // without changing the recorded controls, assessment or exam decision.
  if (!next.firstFogUseInClearWeather && (next.frontFog || next.rearFog)) {
    const lights = clearWeatherFogLights(next)
    if (lights) next = {...next,firstFogUseInClearWeather:{tick:next.tick,lights}}
  }
  // Cabin checks and exit phases may leave the stalk untouched.
  return active && next.signal !== 'off' ? {...next,signal:'off'} : next
}

type World = Session['world']
type Stepper<W extends World> = (state: Extract<Session, { world: W }>, input: Input, version: Recording['version']) => Session

/**
 * One simulation step per world. A new world (for example an imported city district) adds its
 * stepper here; the compiler then checks that every world in `Session` has one.
 * Steppers that take no version ignore it, so their replays are version-independent.
 */
const steppers: { [W in World]: Stepper<W> } = {
  kallio:stepKallio,
  kamppi:(state,input,version)=>stepKamppi(state,input,version>=62),
  'city-drive':(state,input)=>stepCityDrive(state,input),
  'free-drive': (state, input) => stepFreeDrive(state, input),
  'night-road': (state, input) => stepNight(state, input),
  'exam-road': (state, input, version) => stepRoad(state, input, version),
  school: (state, input) => stepSchool(state, input),
  'narrow-street': (state, input, version) => stepNarrowStreet(state, input, version),
  roundabout: (state, input, version) => stepRoundabout(state, input, version),
  'left-turn': (state, input, version) => stepLeftTurn(state, input, version),
  'cycle-turn': (state, input, version) => stepCycleTurn(state, input, version),
  crossing: (state, input, version) => stepCrossing(state, input, version >= 3, version >= 9, version >= crossingSpeedVersion),
  departure: (state, input, version) => stepDeparture(state, input, version),
  'rural-tour': (state, input) => stepRuralTour(state, input),
  signposted: (state, input) => stepSignposted(state, input),
  overtaking: (state, input) => stepOvertaking(state, input),
  motorway: (state, input) => stepMotorway(state, input),
  'rural-entry': (state, input) => stepRuralEntry(state, input),
  parking: (state, input) => stepParking(state, input),
  'shared-street': (state, input) => stepSharedStreet(state, input),
  roadworks: (state, input) => stepRoadworks(state, input),
  railway: (state, input) => stepRailway(state, input),
  'bus-stop': (state, input, version) => stepBusStop(state, input, version),
  'lane-change': (state, input, version) => stepLaneChange(state, input, version),
  course: (state, input, version) => stepPractice(state, input, version === combinedVersion || version === reverseVersion || version === 1 ? version : 2),
  street: (state, input, version) => step(state, input, version >= 3, version >= 10, version >= 44, version >= junctionSpeedVersion, version===priorityScanVersion || version===editedPriorityScanVersion),
}

function advanceWorld(state: Session, input: Input, version: Recording['version']): Session {
  return (steppers[state.world] as Stepper<World>)(state as never, input, version)
}

export interface Recording {
  assisted?: AssistedStretch[]
  version: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40 | 41 | 42 | 43 | 44 | 45 | 46 | 47 | 48 | 49 | 50 | 51 | 52 | 53 | 54 | 55 | 56 | 57 | 58 | 59 | 60 | 61 | 62 | 63 | 64 | typeof combinedVersion | FreeNavigationVersion | typeof reverseVersion | typeof stopVersion | typeof authoredStopVersion | typeof junctionSpeedVersion | typeof authoredSpeedVersion | typeof crossingSpeedVersion | typeof editedCrossingSpeedVersion | typeof roundaboutSpeedVersion | typeof editedRoundaboutSpeedVersion | typeof cycleSpeedVersion | typeof editedCycleSpeedVersion | typeof leftSpeedVersion | typeof editedLeftSpeedVersion | typeof narrowSpeedVersion | typeof priorityScanVersion | typeof editedPriorityScanVersion | typeof quietDriveVersion | typeof cityDriveVersion
  freeDestination?: FreeDestination
  kallioRoute?: KallioEndpoints
  authored?: AuthoredScenario
  assists?: AssistSettings
  entryKmh?: EntrySpeed
  trafficDensity?: TrafficDensity
  scenarioId: string
  seed: number
  inputs: Input[]
}

const vehicleScenarios = new Set([...Array.from(roadScenarios.courseById).filter(([, entry]) => entry.task !== 'inspection').map(([id]) => id),
  ...roadScenarios.steeredById.keys(),kallioId,kallioYieldId])

const clearanceVersions = new Map<string,Recording['version']>([
  ['cycle-turn',34],['left-turn',36],['roundabout',38],['lane-change',40],['bus-stop',41],['departure',42],['narrow-street',43],
])

// Junction recordings that grade the side-street scan in every unsignalled junction.
const scanGradedVersion = 44
const stopVersion = 68
const authoredStopVersion = 69
const junctionSpeedVersion = 70
const authoredSpeedVersion = 71
const priorityScanVersion = 81
const editedPriorityScanVersion = 82
const crossingSpeedVersion = 72
const editedCrossingSpeedVersion = 73
const editedRoundaboutSpeedVersion = 75
const editedCycleSpeedVersion = 77
const editedLeftSpeedVersion = 79
const stockSpeedVersions = new Map<string,Recording['version']>([
  ['roundabout',roundaboutSpeedVersion],['cycle-turn',cycleSpeedVersion],['left-turn',leftSpeedVersion],
  ['narrow-street',narrowSpeedVersion],
])

const steeredVersions = new Set([...clearanceVersions.values(),...stockSpeedVersions.values()])

function reversingVersion(scenarioId:string) {
  if (scenarioId===drills.combined.id) return combinedVersion
  if (scenarioId===drills.reverse.id || scenarioId===drills.reverseCorner.id) return reverseVersion
}

function junctionVersion(id:string) {
  return id===junctions.priority.id ? priorityScanVersion : junctionSpeedVersion
}

export function newRecording(seed?: number, scenarioId = scenario.id, density?: TrafficDensity, entryKmh?: EntrySpeed, assists?: AssistSettings): Recording {
  if (roadScenarios.courseById.get(scenarioId)?.key === 'assistComparison') {
    const settings = assists ?? standardAssists
    if (!validAssists(settings) || density !== undefined || entryKmh !== undefined) throw Error('Virheelliset ajoavustimien asetukset.')
    return {version:14,scenarioId,seed:seed ?? defaultSeed(scenarioId),assists:{...settings},inputs:[]}
  }
  if (assists !== undefined) throw Error('Ajoavustimet vaativat vertailuradan.')
  const wetBraking = roadScenarios.courseById.get(scenarioId)?.key === 'brakingWet'
  if (wetBraking && entryKmh === undefined) entryKmh = 30
  if (entryKmh !== undefined) {
    if (!isEntrySpeed(entryKmh) || roadScenarios.courseById.get(scenarioId)?.task !== 'braking' || density !== undefined)
      throw new Error('Lähtönopeus ei sovi tähän harjoitukseen.')
    return { version: wetBraking ? 13 : 8, scenarioId, seed: seed ?? defaultSeed(scenarioId), entryKmh, inputs: [] }
  }
  if (scenarioId === freeDriveId) {
    if (density !== undefined && !isTrafficDensity(density)) throw Error('Virheellinen vapaan ajon liikennetiheys.')
    return {version:freeDriveVersion,scenarioId,seed:seed ?? defaultSeed(scenarioId),freeDestination:'library',...(density && {trafficDensity:density}),inputs:[]}
  }
  if (density !== undefined) {
    if (!isTrafficDensity(density) || !hasAdjustableTraffic(scenarioId)) throw new Error('Liikennetiheys ei sovi tähän harjoitukseen.')
    return {version:junctionVersion(scenarioId),scenarioId,seed:seed ?? defaultSeed(scenarioId),trafficDensity:density,inputs:[]}
  }
  const reversing=reversingVersion(scenarioId)
  if (reversing) return {version:reversing,scenarioId,seed:seed ?? defaultSeed(scenarioId),inputs:[]}
  const practice=cyclePractice(scenarioId)
  const stationVersion=stationVersions.get(scenarioId)
  if (stationVersion) return {version:stationVersion,scenarioId,seed:seed ?? defaultSeed(scenarioId),inputs:[]}
  if (isCityDrive(scenarioId)) return {version:cityDriveVersion,scenarioId,seed:seed ?? defaultSeed(scenarioId),inputs:[]}
  if (scenarioId===plannedKallioId) return {version:57,scenarioId,seed:seed ?? defaultSeed(scenarioId),kallioRoute:{...defaultKallioRoute},inputs:[]}
  if (practice) return {version:33,scenarioId,seed:seed ?? defaultSeed(scenarioId),inputs:[]}
  if (roadScenarios.nightById.has(scenarioId)) return {version:11,scenarioId,seed:seed ?? nightRoad.seed,inputs:[]}
  if (roadScenarios.examById.has(scenarioId)) return {version:12,scenarioId,seed:seed ?? defaultSeed(scenarioId),inputs:[]}
  if (roadScenarios.junctionById.has(scenarioId)) return {version:junctionVersion(scenarioId),scenarioId,seed:seed ?? defaultSeed(scenarioId),inputs:[]}
  const world = roadScenarios.steeredById.get(scenarioId)?.world
  const steeredVersion = world && (stockSpeedVersions.get(world) ?? clearanceVersions.get(world))
  if (steeredVersion) return {version:steeredVersion,scenarioId,seed:seed ?? defaultSeed(scenarioId),inputs:[]}

  const version = roadScenarios.crossingById.has(scenarioId) ? crossingSpeedVersion : vehicleScenarios.has(scenarioId) ? 2 : 1
  return { version, scenarioId, seed: seed ?? defaultSeed(scenarioId), inputs: [] }
}

export function needsCollisionEngine(version: Recording['version']) {
  return version !== 1 && version !== 11 && version !== 20 && version !== 21
}

function authoredHeader(draft: AuthoredScenario): Pick<Recording,'version'|'scenarioId'|'seed'> {
  switch (draft.kind) {
    case 'night-road': return {version:20,scenarioId:nightRoad.scenarios[draft.template].id,seed:nightRoad.seed}
    case 'shared-street': {
      const file = steeredFiles['shared-street']
      return {version:19, scenarioId:file.scenarios[draft.template].id, seed:file.seed}
    }
    case 'cycle-turn': return {version:editedCycleSpeedVersion,scenarioId:steeredFiles['cycle-turn'].scenarios[draft.template].id,seed:steeredFiles['cycle-turn'].seed}
    case 'left-turn': return {version:editedLeftSpeedVersion,scenarioId:steeredFiles['left-turn'].scenarios[draft.template].id,seed:steeredFiles['left-turn'].seed}
    case 'roundabout': return {version:editedRoundaboutSpeedVersion,scenarioId:roundabout.scenarios[draft.template].id,seed:roundabout.seed}
    case 'junction': return {version:draft.template==='priority' ? editedPriorityScanVersion : authoredSpeedVersion,scenarioId:junctions[draft.template].id,seed:draft.seed}
    case 'crosswalk': return {version:editedCrossingSpeedVersion,scenarioId:crossings.scenarios[draft.template].id,seed:crossings.seed}
  }
}

export function authoredRecording(draft: AuthoredScenario): Recording {
  const authored = readAuthoredScenario(draft)
  return {...authoredHeader(authored), authored, inputs:[]}
}

export function supportedReplayVersion(value: unknown): value is Recording['version'] {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && (value<=57 || stationRecordingIds.has(value) || value===64 || supportsFreeNavigation(value) || value===combinedVersion || value===reverseVersion || value===stopVersion || value===authoredStopVersion || value===junctionSpeedVersion || value===authoredSpeedVersion || value===crossingSpeedVersion || value===editedCrossingSpeedVersion || value===roundaboutSpeedVersion || value===editedRoundaboutSpeedVersion || value===cycleSpeedVersion || value===editedCycleSpeedVersion || value===leftSpeedVersion || value===editedLeftSpeedVersion || value===narrowSpeedVersion || value===priorityScanVersion || value===editedPriorityScanVersion || value===quietDriveVersion || value===cityDriveVersion)
}

export function startRecording(record: {version:number, scenarioId:string, seed:number, trafficDensity?:unknown, entryKmh?:unknown, assists?:unknown, authored?:unknown, freeDestination?:unknown, kallioRoute?:unknown}) {
  if (!supportedReplayVersion(record.version)) throw new Error('Tuntematon uusintaversio tai skenaario.')
  const version=record.version
  if (version===combinedVersion || version===reverseVersion) {
    if (reversingVersion(record.scenarioId)!==version || record.kallioRoute!==undefined || record.freeDestination!==undefined ||
      record.trafficDensity!==undefined || record.authored!==undefined || record.assists!==undefined || record.entryKmh!==undefined)
      throw Error('Virheellinen liikkeellelähdön ja peruutuksen ajotallenne.')
    return startSession(record.scenarioId,record.seed)
  }
  const stationId=stationRecordingIds.get(version)
  if (stationId || stationVersions.has(record.scenarioId)) {
    if (record.scenarioId!==stationId || record.kallioRoute!==undefined || record.freeDestination!==undefined ||
      record.trafficDensity!==undefined || record.authored!==undefined || record.assists!==undefined || record.entryKmh!==undefined)
      throw Error('Virheellinen Kampin ajotallenne.')
    return startKamppi(record.scenarioId)
  }
  if (version===quietDriveVersion || version===cityDriveVersion || isCityDrive(record.scenarioId)) {
    if ((version!==quietDriveVersion && version!==cityDriveVersion) || !isCityDrive(record.scenarioId) || record.kallioRoute!==undefined || record.freeDestination!==undefined ||
      record.trafficDensity!==undefined || record.authored!==undefined || record.assists!==undefined || record.entryKmh!==undefined)
      throw Error('Virheellinen Helsingin ajotallenne.')
    return startCityDrive(record.scenarioId,record.seed,version===cityDriveVersion)
  }
  const plannedVersion=version===45 || version===46 || version===47 || version===48 || version===49 || version===50 || version===51 || version===52 || version===53 || version===54 || version===55 || version===56 || version===57
  if (plannedVersion || record.scenarioId===kallioId || record.scenarioId===kallioYieldId || record.scenarioId===plannedKallioId || record.kallioRoute!==undefined) {
    if ((version!==2 && !(plannedVersion && record.scenarioId===plannedKallioId)) || record.trafficDensity!==undefined || record.freeDestination!==undefined || record.authored!==undefined || record.assists!==undefined || record.entryKmh!==undefined) throw Error('Virheellinen Kallion ajotallenne.')
    if (record.scenarioId===kallioId && record.kallioRoute===undefined) return startKallio()
    if (record.scenarioId===kallioYieldId && record.kallioRoute===undefined) return startKallioYield(record.seed)
    const route=record.kallioRoute
    if (record.scenarioId!==plannedKallioId || !route || typeof route!=='object' || !('from' in route) || typeof route.from!=='string' || !('to' in route) || typeof route.to!=='string') throw Error('Virheellinen Kallion reittivalinta.')
    return startKallio({from:route.from,to:route.to},record.seed,version)
  }
  const practice=cyclePractice(record.scenarioId)
  if (version===31 || version===32 || practice) {
    if (!practice || (version!==33 && version!==practice.originalVersion) || record.freeDestination!==undefined || record.trafficDensity!==undefined ||
      record.authored!==undefined || record.assists!==undefined || record.entryKmh!==undefined) throw Error('Virheellinen pyörätien jatkeen harjoitustallenne.')
    return startCycleCrossingPractice(record.seed,record.scenarioId,version===33 ? 33 : 30)
  }
  const freeVersion=version===21 || version===22 || version===23 || version===24 || version===25 || version===26 || version===27 || version===28 || version===29 || version===30 || version===33 || version===64 || supportsFreeNavigation(version)
  if (freeVersion || record.scenarioId === freeDriveId || record.freeDestination !== undefined) {
    const destination = freeDestinations.findIndex(place => place === record.freeDestination)
    const density=record.trafficDensity
    if (!freeVersion || record.scenarioId !== freeDriveId || destination < 0 || record.authored !== undefined ||
      record.assists !== undefined || (density !== undefined && (version<27 || !isTrafficDensity(density))) || record.entryKmh !== undefined) throw Error('Virheellinen vapaan ajon tallenne.')
    return startFreeDrive(destination,record.seed,version,density)
  }
  if (steeredVersions.has(version)) {
    const world=roadScenarios.steeredById.get(record.scenarioId)?.world
    if (!world || (stockSpeedVersions.get(world)!==version && clearanceVersions.get(world)!==version) || record.authored!==undefined ||
      record.entryKmh!==undefined || record.trafficDensity!==undefined || record.assists!==undefined) throw Error('Virheellinen ajoharjoituksen tallenne.')
    return startSession(record.scenarioId,record.seed)
  }
  if (version===crossingSpeedVersion) {
    const crossing=roadScenarios.crossingById.get(record.scenarioId)
    if (crossing===undefined || record.authored!==undefined || record.entryKmh!==undefined ||
      record.assists!==undefined || record.trafficDensity!==undefined) throw Error('Virheellinen suojatieharjoituksen tallenne.')
    return startCrossing(crossing,record.seed)
  }
  if (version === scanGradedVersion || version === stopVersion || version === junctionSpeedVersion || version===priorityScanVersion) {
    if (version===priorityScanVersion && record.scenarioId!==junctions.priority.id) throw Error('Uusintaversio 81 vaatii kahden risteyksen harjoituksen.')
    if (version===stopVersion && record.scenarioId!==junctions.stop.id) throw Error('Uusintaversio 68 vaatii STOP-harjoituksen.')
    const junction = roadScenarios.junctionById.get(record.scenarioId)
    const density = record.trafficDensity
    if (junction === undefined || record.authored !== undefined || record.entryKmh !== undefined || record.assists !== undefined ||
      (density !== undefined && (!isTrafficDensity(density) || !hasAdjustableTraffic(record.scenarioId)))) throw Error('Virheellinen risteysharjoituksen tallenne.')
    return start(record.seed, junction, density, version===stopVersion || version===junctionSpeedVersion)
  }
  if (record.version >= 15 || record.authored !== undefined) {
    const draft = readAuthoredScenario(record.authored)
    const header = authoredHeader(draft)
    const oldTurn=(draft.kind==='cycle-turn' && (version===18 || version===35)) ||
      (draft.kind==='left-turn' && (version===18 || version===37))
    const oldRoundabout=(version===17 || version===39) && draft.kind==='roundabout'
    const oldJunction=draft.kind==='junction' && (version===16 || (version===authoredSpeedVersion && draft.template==='priority') || (version===authoredStopVersion && draft.template==='stop'))
    const oldCrossing=version===15 && draft.kind==='crosswalk'
    if ((!oldTurn && !oldRoundabout && !oldJunction && !oldCrossing && version!==header.version) || record.scenarioId !== header.scenarioId || (draft.kind !== 'crosswalk' && record.seed !== header.seed) ||
      record.trafficDensity !== undefined || record.entryKmh !== undefined || record.assists !== undefined)
      throw Error('Skenaarioeditorin tallenne ei vastaa harjoitusta.')
    if (draft.kind === 'night-road') return startAuthoredNight(draft,record.seed)
    if (draft.kind === 'shared-street') return {...startSharedStreet(record.seed, authoredStreetVariant(draft)), speed:draft.carKmh / 3.6}
    if (draft.kind === 'cycle-turn') return {...startCycleTurn(record.seed,authoredRiderVariant(draft)),speed:draft.carKmh / 3.6}
    if (draft.kind === 'left-turn') return {...startLeftTurn(record.seed,authoredOncomingVariant(draft)),speed:draft.carKmh / 3.6}
    if (draft.kind === 'roundabout') {
      const variant = roundabout.scenarios[draft.template]
      return startRoundabout(record.seed,variant,draft)
    }
    if (draft.kind === 'junction') {
      const state = start(draft.seed, draft.template, draft.density === 'scripted' ? undefined : draft.density, version===authoredStopVersion || version===authoredSpeedVersion)
      return {...state, speed:draft.carKmh / 3.6}
    }
    return startCrossing(draft.template, record.seed, draft)
  }
  const assistCourse = roadScenarios.courseById.get(record.scenarioId)?.key === 'assistComparison'
  if (record.version === 14 || assistCourse || record.assists !== undefined) {
    if (record.version !== 14 || !assistCourse || !validAssists(record.assists) || record.entryKmh !== undefined || record.trafficDensity !== undefined)
      throw Error('Virheellinen ajoavustimien vertailu.')
    return {...startPractice('assistComparison'),assists:startAssists(record.assists)}
  }
  if(record.version===12 && !roadScenarios.examById.has(record.scenarioId)) throw Error('Uusintaversio 12 vaatii koereitin.')
  if ((record.version === 11) !== roadScenarios.nightById.has(record.scenarioId)) throw new Error('Pimeän maantien uusinta vaatii version 11.')
  if (record.version === 8 || record.version === 13) {
    const course = roadScenarios.courseById.get(record.scenarioId)
    if (course?.task !== 'braking' || (record.version === 13 && course.key !== 'brakingWet') || !isEntrySpeed(record.entryKmh) || record.trafficDensity !== undefined)
      throw new Error('Virheellinen jarrutusharjoituksen lähtönopeus tai skenaario.')
    return startPractice(course.key, record.entryKmh, record.version === 13 ? record.seed : undefined, record.version === 13)
  }
  if (record.entryKmh !== undefined) throw new Error('Lähtönopeus vaatii uusintaversion 8.')
  const density = record.trafficDensity
  if (record.version === 10 && !hasAdjustableTraffic(record.scenarioId)) throw new Error('Uusintaversio 10 vaatii risteävää liikennettä.')
  if (record.version === 6 || (record.version === 10 && density !== undefined)) {
    if (!isTrafficDensity(density) || !hasAdjustableTraffic(record.scenarioId)) throw new Error('Virheellinen uusinnan liikennetiheys.')
    return start(record.seed,roadScenarios.junctionById.get(record.scenarioId)!,density,false)
  }
  if (density !== undefined) throw new Error('Liikennetiheys vaatii uusintaversion 6 tai 10.')
  if (record.scenarioId===junctions.stop.id) return start(record.seed,'stop',undefined,false)
  if (roadScenarios.courseById.get(record.scenarioId)?.key === 'brakingWet') return startPractice('brakingWet', 30, record.seed, false)
  return startSession(record.scenarioId,record.seed)
}

export function retryBeforeEvent(source: Recording, eventTick: number, capture?: (frame:Session,previousSpeed:number)=>void) {
  if (!Number.isInteger(eventTick) || eventTick < 0 || eventTick > source.inputs.length)
    throw Error('Virhehetki on tallenteen ulkopuolella.')
  return takeControlAt(source,Math.max(0,eventTick - 4*HZ),capture)
}

/** Reconstruct only the lead-in. No later input belongs to the new driver. */
export function takeControlAt(source:Recording, tick:number, capture?:(frame:Session,previousSpeed:number)=>void) {
  if (!Number.isInteger(tick) || tick < 0 || tick > source.inputs.length)
    throw Error('Jatkohetki on tallenteen ulkopuolella.')
  const record = {...source, inputs:source.inputs.slice(0,tick)}
  if(source.assisted) record.assisted=source.assisted.filter(([first])=>first<=tick)
    .map(([first,last])=>[first,Math.min(last,tick)])
  let state:Session = startRecording(record)
  for (const input of record.inputs) {
    const previousSpeed = state.speed
    state = advanceSession(state,input,record.version)
    capture?.(state,previousSpeed)
  }
  return {record,state}
}

/** End on the exact step where the learner paused. Running the final input
 * again from its original state also settles pending close passes as it
 * would if Finish had been pressed while driving. */
export function finishPausedFreeDrive(record:Recording,previous:FreeDriveState) {
  const index=record.inputs.length-1
  if(record.scenarioId!==freeDriveId || previous.scenarioId!==freeDriveId ||
     previous.outcome!=='driving' || previous.tick!==index)
    throw Error('Vapaan ajon viimeinen askel puuttuu.')
  // Equal samples share an object, including samples in the source of a retry.
  const input:Input={...record.inputs[index],cabin:'finish'}
  const end=advanceSession(previous,input,record.version)
  if(end.world!=='free-drive' || end.outcome!=='finished') throw Error('Vapaata ajoa ei voi päättää.')
  record.inputs[index]=input
  return end
}

export function reconstruct(record: Recording) {
  const frames = [startRecording(record)]
  for (const input of record.inputs) {
    frames.push(advanceSession(frames[frames.length - 1], input, record.version))
  }
  return frames
}

export function exampleConflict() {
  const record = newRecording()
  let state = startRecording(record)
  while (state.outcome === 'driving') {
    // The driver checks both sides but proceeds into the other car's path.
    // The replay focuses on forced braking even though speeding starts earlier.
    const look = state.tick < HZ / 2 ? -1 : state.tick < HZ ? 1 : 0
    const input: Input = { ...neutral, gas: true, look }
    record.inputs.push(input)
    state = advanceSession(state, input, record.version)
  }
  return record
}

/** Keep the signed junction's approach, surface and traffic. Only the inputs change. */
function signedExample(record:Recording, initial:State):Recording | undefined {
  const queue = new Set(initial.traffic.map(car=>car.id))
  const stop = initial.junction==='stop'
  const snow = initial.junction==='winterYield'
  const grip = snow ? brakingSurfaces.snow.deceleration : initial.rain ? brakingSurfaces.wet.deceleration : undefined
  // Match followLane's rolling resistance and ease onto the brake near the line.
  const targetDeceleration = 2
  const brakeDemand = exampleBrakeDemand(targetDeceleration,grip)
  let state:Session = initial
  let braking = false
  let clearAt:number|undefined
  while (state.world==='street' && state.outcome==='driving' && state.tick<30*HZ) {
    const {tick,z,x,speed,traffic} = state
    const waiting = traffic.some(car=>queue.has(car.id) && !passedPlayerLane(car,x))
    if (!waiting && (!stop || state.stoppedAtLine)) clearAt ??= tick
    // Recheck both sides in the gap before moving off. At STOP the initial
    // glance is behind the fence, so look again from the stationary car.
    const scan = clearAt===undefined ? tick % (2*HZ) : tick-clearAt
    const go = clearAt!==undefined && scan>=HZ
    braking ||= stopLineGap(z) <= 1.2 + speed*speed/(2*targetDeceleration)
    const look = (stop && braking && !state.stoppedAtLine) ? 0 : scan<HZ/2 ? -1 : scan<HZ ? 1 : 0
    const input:Input = { ...neutral, look, brake:!go && braking ? brakeDemand : false,
      gas:go && speed<7, ...(state.rain && {wipers:true}) }
    recordInput(record.inputs,input)
    state = advanceSession(state,input,record.version)
    if (state.world!=='street' || state.events.length) return
  }
  if (state.world==='street' && state.outcome==='finished' && state.sawLeft && state.sawRight
    && (!stop || state.stoppedAtLine)) return record
}

/** Replay the original Koivukatu start with a second set of driver inputs. */
export function yieldExample(source: Recording): Recording | undefined {
  const junction = roadScenarios.junctionById.get(source.scenarioId)
  if (!junction || source.authored || !['right','yield','stop','rainYield','winterYield'].includes(junction)) return
  const record: Recording = { ...source, inputs: [] }
  let state = startRecording(record)
  if (state.world !== 'street') return
  if (state.junction !== 'right') return signedExample(record,state)
  // Busy traffic starts with a second car. Later arrivals join far upstream.
  const queue = new Set(state.traffic.map(car => car.id))
  while (state.world === 'street' && state.outcome === 'driving' && state.tick < 20 * HZ) {
    const { x, z, speed, tick, traffic } = state
    const waiting = traffic.some(car => queue.has(car.id) && !passedPlayerLane(car, x))
    const scan = tick % (3 * HZ)
    const look = !waiting ? 0 : scan < HZ / 2 ? -1 : scan < 2 * HZ ? 1 : 0
    const input: Input = { ...neutral, look, brake: waiting && z < 10, gas: !waiting && speed < 7 }
    recordInput(record.inputs, input)
    state = advanceSession(state, input, record.version)
  }
  if (state.world === 'street' && state.outcome === 'finished' && state.sawLeft && state.sawRight && !state.events.length) return record
}

function sameInput(a: Input, b: Input) {
  const keys = Object.keys(a) as (keyof Input)[]
  if (keys.length !== Object.keys(b).length) return false
  return keys.every(key => {
    const x = a[key], y = b[key]
    return x === y || (typeof x === 'object' && typeof y === 'object' && JSON.stringify(x) === JSON.stringify(y))
  })
}

/**
 * Record one tick. A repeated input reuses the previous tick's object, so a long drive keeps one
 * pointer per tick instead of a new input object (most ticks repeat the one before).
 */
export function recordInput(inputs: Input[], input: Input) {
  const last = inputs[inputs.length - 1]
  inputs.push(last && sameInput(last, input) ? last : input)
}
