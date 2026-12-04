import { readTramRoad } from './tram-road'
import { priorityRoad } from './priority-road'
import { readRoundaboutNetwork, readTwoLaneRoundabout } from './roundabout-network'
import { readNarrowRoad, readSchoolRoad } from './residential-roads'
import junctionFile from './junctions.json'
import crossingFile from './crossings.json'
import nightRoad from './night-road.json'
import { readCrossingRoad } from './crossing-road'
import { readDepartureRoad } from './departure-road'
import { readTurnRoads } from './turn-roads'
import { containsLanePoint, importJunction } from './road-network'
import { courseFile, readCourseScenarios } from './course-scenarios'
import departure from './curb-departure.json'
import ruralTour from './rural-tour.json'
import { validateRuralTour } from './rural-tour-road'
import detour from './detour.json'
import signposted from './signposted.json'
import { readSignpostedRoad } from './signposted-road'
import { motorway,validateMotorway } from './motorway-road'
import overtaking from './overtaking.json'
import { readOvertakingRoads } from './overtaking-road'
import ruralEntry from './rural-entry.json'
import { readRuralEntryRoad } from './rural-entry-road'
import parking from './parking.json'
import { readParkingRoads } from './parking-road'
import sharedStreet from './shared-street.json'
import roadworks from './roadworks.json'
import railway from './railway.json'
import busStop from './bus-stop.json'
import { readBusRoad } from './bus-road'
import laneChange from './lane-change.json'
import { readLaneChangeRoad } from './lane-change-road'
import cycleTurn from './cycle-turn.json'
import leftTurn from './left-turn.json'
import roundabout from './roundabout.json'
import narrowStreet from './narrow-street.json'
import school from './school-zone.json'
import { examFile, readExamScenarios } from './exam-scenarios'
import { indexScenarios, nonnegative, requireField, text, type RoadScenario, type ScenarioFile } from './scenario-file'
export type { FileVariant } from './scenario-file'

export { junctionFile, crossingFile, school as schoolFile }
export const roundaboutNetwork = readRoundaboutNetwork(roundabout)
export const twoLaneRoundabout = readTwoLaneRoundabout(roundabout)
export const schoolRoad = readSchoolRoad(school)
export const narrowRoad = readNarrowRoad(narrowStreet)
export const junctionNetwork = importJunction(junctionFile.map)
export const tramRoad = readTramRoad(junctionNetwork, junctionFile.scenarios.tramCrossing.tram)
export const crossingRoad = readCrossingRoad(junctionNetwork, junctionFile.map.id, crossingFile)
export const departureRoad = readDepartureRoad(junctionNetwork, junctionFile.map.id, departure)
export const turnRoads = readTurnRoads(junctionNetwork, junctionFile.map.id, cycleTurn, leftTurn)
export const laneChangeRoad = readLaneChangeRoad(laneChange)
export const busRoad = readBusRoad(busStop)
export const parkingRoads = readParkingRoads(parking)
export const ruralEntryRoad = readRuralEntryRoad(ruralEntry)
export const overtakingRoads = readOvertakingRoads(overtaking)
export const signpostedRoad = readSignpostedRoad(signposted)
export const detourRoad = readSignpostedRoad(detour)
export function signedRoadFor(s:{detour?:boolean}) { return s.detour ? detourRoad : signpostedRoad }
validateRuralTour(ruralTour)
validateMotorway(motorway)
export const steeredFiles = { 'shared-street':sharedStreet, detour, roadworks, railway, motorway, departure, 'rural-tour':ruralTour, signposted, overtaking, 'rural-entry':ruralEntry, parking, 'bus-stop':busStop, 'lane-change':laneChange, 'cycle-turn': cycleTurn, 'left-turn': leftTurn, 'narrow-street': narrowStreet, roundabout }
export type SteeredWorld = keyof typeof steeredFiles

type RoadFile<V extends Record<string, RoadScenario>> = ScenarioFile<V> & {
  triggers: { finishZ: number } | { finishX: number } | { finishDistance:number } | {maxAlignmentDegrees:number}
}

function indexFile<V extends Record<string, RoadScenario>>(file: RoadFile<V>, mapId: string, ids: Set<string>) {
  const variants = indexScenarios(file, mapId, ids)
  const { spawn, triggers } = file
  if (mapId === 'koivula-parking') return variants // The destination is an oriented space, validated by readParkingRoads.
  if (mapId === 'koivula-left-turn' || mapId === 'koivula-cycle-turn') {
    const direction = mapId === 'koivula-left-turn' ? -1 : 1
    requireField('finishX' in triggers && Number.isFinite(triggers.finishX) && direction * (triggers.finishX - spawn.x) > 0, mapId + '.triggers.finishX')
  } else if (mapId === 'koivula-roundabout' || mapId === 'koivula-rural-tour' || mapId === 'koivula-signposted' || mapId === 'koivula-detour' || mapId === 'koivula-rural-entry') {
    requireField('finishDistance' in triggers && nonnegative(triggers.finishDistance), mapId + '.triggers.finishDistance')
  } else {
    requireField('finishZ' in triggers && Number.isFinite(triggers.finishZ) && triggers.finishZ < spawn.z, mapId + '.triggers.finishZ')
  }
  return variants
}

function steeredEntries<W extends SteeredWorld, V extends RoadScenario & { traffic: { kind: string, speed: number }[] }>(
  world: W, file: RoadFile<Record<string, V>>, ids: Set<string>, validTraffic: (actors: V['traffic'], variant: V) => boolean,
) {
  indexFile(file, 'koivula-' + world, ids)
  return Object.values(file.scenarios).map(variant => {
    requireField(Array.isArray(variant.traffic) && variant.traffic.every(a => nonnegative(a.speed)) && validTraffic(variant.traffic,variant), variant.id + '.traffic')
    return [variant.id, { world, variant, seed: file.seed }] as const
  })
}

function indexSteered(files: typeof steeredFiles, ids: Set<string>) {
  if (files['narrow-street'] !== narrowStreet) readNarrowRoad(files['narrow-street'])
  if (files.roundabout !== roundabout) {
    readRoundaboutNetwork(files.roundabout)
    readTwoLaneRoundabout(files.roundabout)
  }
  if (files['lane-change'] !== laneChange) readLaneChangeRoad(files['lane-change'])

  if (files['rural-tour'] !== ruralTour) validateRuralTour(files['rural-tour'])
  if (files.detour !== detour) readSignpostedRoad(files.detour)
  if (files.signposted !== signposted) readSignpostedRoad(files.signposted)
  if (files.motorway !== motorway) validateMotorway(files.motorway)
  if (files.overtaking !== overtaking) readOvertakingRoads(files.overtaking)
  if (files['rural-entry'] !== ruralEntry) readRuralEntryRoad(files['rural-entry'])
  if (files.parking !== parking) readParkingRoads(files.parking)
  if (files['bus-stop'] !== busStop) readBusRoad(files['bus-stop'])
  const shared=files['shared-street']
  const {entryZ,exitZ,gateHalfWidth,yardEndZ}=shared.map
  requireField(shared.spawn.z>entryZ && entryZ>exitZ && exitZ>shared.triggers.finishZ && shared.triggers.finishZ>yardEndZ &&
    shared.map.halfWidth>gateHalfWidth && gateHalfWidth>1 && shared.map.approachLimit>20 &&
    entryZ>shared.triggers.cycleSlowZ && shared.triggers.cycleSlowZ>shared.triggers.cycleResumeZ && shared.triggers.cycleResumeZ>exitZ &&
    shared.triggers.walkStartDistance>0 && nonnegative(shared.triggers.walkingPaceMargin),'shared-street.map')
  const works = files.roadworks
  const {halfWidth,limit,workLimit,warningZ,limitZ,controllerZ,nearZ,farZ,restoreZ} = works.map
  requireField([halfWidth,limit,workLimit,warningZ,limitZ,controllerZ,nearZ,farZ,restoreZ,works.triggers.releaseDelaySeconds].every(Number.isFinite) &&
    halfWidth > 2.4 && works.spawn.x === halfWidth/2 && limit > workLimit && workLimit > 0 && works.spawn.z > warningZ &&
    warningZ > limitZ && limitZ > controllerZ && controllerZ > nearZ+12 && nearZ > farZ &&
    farZ > restoreZ+12 && restoreZ > works.triggers.finishZ && works.triggers.releaseDelaySeconds > 0,'roadworks.map')
  const {map:track,spawn,trainBody,triggers} = files.railway
  requireField([track.halfWidth,track.limit,track.deckHalfWidth,track.crossbuckZ,track.warningZ,trainBody.x,trainBody.y,
    triggers.observationDistance,triggers.observationSeconds].every(n => Number.isFinite(n) && n > 0) &&
    spawn.x >= 0.9 && spawn.x+0.9 <= track.halfWidth && spawn.z > track.warningZ &&
    track.warningZ > triggers.observationDistance && triggers.observationDistance > track.crossbuckZ &&
    track.crossbuckZ > track.deckHalfWidth && track.deckHalfWidth >= trainBody.x &&
    triggers.finishZ < -track.deckHalfWidth-2.2,'railway.map')
  const movingCar = (car: { kind: string, x: number, z: number }) =>
    car.kind === 'car' && Number.isFinite(car.x) && Number.isFinite(car.z)
  const entries = [
    ...steeredEntries('cycle-turn', files['cycle-turn'], ids, ([bike, ...others]) =>
      !!bike && !others.length && (bike.kind === 'bicycle' || bike.kind === 'scooter' && bike.speed > 0 && bike.speed + bike.speedSpread <= 25/3.6) && Number.isFinite(bike.z) &&
      nonnegative(bike.spawnSpread) && nonnegative(bike.speedSpread)),
    ...steeredEntries('left-turn', files['left-turn'], ids, cars => cars.every((car, i) => {
      if (car.kind !== 'car' || !Number.isFinite(car.z) || !nonnegative(car.spawnSpread)) return false
      // The following model expects front-to-back order at either end of the seeded spread.
      const lead = cars[i - 1]
      return !lead || (car.z < lead.z && car.z - car.spawnSpread < lead.z - lead.spawnSpread)
    })),
    ...steeredEntries('roundabout', files.roundabout, ids, ([car, ...others]) =>
      !!car && !others.length && car.kind === 'car' && nonnegative(car.distance) && nonnegative(car.spawnSpread)),
    ...steeredEntries('narrow-street', files['narrow-street'], ids, cars =>
      cars.length === 1 && movingCar(cars[0]) && nonnegative(cars[0].spawnSpread)),
    ...steeredEntries('departure', files.departure, ids, cars => cars.length === 1 && movingCar(cars[0])),
    ...steeredEntries('rural-tour',files['rural-tour'],ids,(actors,v)=>'economy' in v || 'thaw' in v ? actors.length===0 : actors.length===1 && actors[0].kind==='oncoming'),
    ...steeredEntries('detour',files.detour,ids,actors=>actors.length===0),
    ...steeredEntries('signposted',files.signposted,ids,actors=>actors.length===0),
    ...steeredEntries('motorway',files.motorway,ids,cars=>cars.length>0 && cars.every(c=>c.kind==='car')),
    ...steeredEntries('overtaking',files.overtaking,ids,actors=>actors[0]?.kind==='lead' && actors.length>1),
    ...steeredEntries('rural-entry', files['rural-entry'], ids, cars => cars.length === 2 && cars.every(car => car.kind === 'car')),
    ...steeredEntries('parking', files.parking, ids, cars => cars.every(car => car.kind === 'car' && car.speed === 0)),
    ...steeredEntries('shared-street',shared,ids,([actor,...rest],v)=>!!actor && !rest.length &&
      ['E24','E26','E28'].includes(v.sign) && actor.kind===(v.sign==='E28'?'bicycle':'pedestrian') &&
      Number.isFinite(actor.x) && actor.z>exitZ && actor.z<entryZ && actor.speed>0 && nonnegative(actor.speedSpread)),
    ...steeredEntries('roadworks', works, ids, cars => cars.length === 1 && cars.every(car => car.kind === 'car' &&
      car.speed > 0 && car.speed*3.6 <= workLimit && Number.isFinite(car.z) && car.z < farZ-2.2 && nonnegative(car.spread))),
    ...steeredEntries('railway', files.railway, ids, trains => trains.length <= 1 && trains.every(train =>
      train.kind === 'train' && train.speed > 0 && Number.isFinite(train.frontDistance) && train.frontDistance > track.halfWidth && nonnegative(train.spread))),
    ...steeredEntries('bus-stop', files['bus-stop'], ids, buses => buses.length === 1 && buses[0].kind === 'bus'),
    ...steeredEntries('lane-change', files['lane-change'], ids, cars => cars.every(car => car.kind === 'car')),
  ]
  return new Map<string, typeof entries[number][1]>(entries)
}

function indexSchool(file: typeof school, ids: Set<string>) {
  const byId = indexFile(file, 'koivula-school-zone', ids)
  const road = file === school ? schoolRoad : readSchoolRoad(file)
  const {cautionSpeed, approachDistance, clearanceDistance} = file.triggers
  requireField(Number.isFinite(cautionSpeed) && cautionSpeed > 0 && cautionSpeed <= road.lanes[1].street.limit &&
    [approachDistance, clearanceDistance].every(nonnegative), file.map.id + '.triggers.caution')
  return byId
}

export function readRoadScenarios(junctions = junctionFile, crossings = crossingFile, steered = steeredFiles, schoolMap = school, courseMap = courseFile, examMap = examFile, nightMap = nightRoad) {
  const ids = new Set<string>()
  const examById = readExamScenarios(examMap, ids, courseMap.map)
  const courseById = readCourseScenarios(courseMap, ids)
  const junctionById = indexFile(junctions, 'koivula-junction', ids)
  const crossingById = indexFile(crossings, 'koivula-crosswalk', ids)
  const network = junctions.map === junctionFile.map ? junctionNetwork : importJunction(junctions.map)
  if (network !== junctionNetwork || steered !== steeredFiles) {
    readDepartureRoad(network, junctions.map.id, steered.departure)
    readTurnRoads(network, junctions.map.id, steered['cycle-turn'], steered['left-turn'])
  }
  requireField(containsLanePoint(network.player, junctions.spawn) && junctions.spawn.z > network.lineZ, 'koivula-junction.spawn')
  requireField(containsLanePoint(network.through, {x:junctions.spawn.x, z:junctions.triggers.finishZ}), 'koivula-junction.triggers.finishZ')
  requireField([junctions.triggers.nearMissClearance, junctions.triggers.nearMissSpeedKmh].every(n => Number.isFinite(n) && n > 0), 'koivula-junction.triggers.nearMiss')
  for (const variant of Object.values(junctions.scenarios)) {
    requireField(['equal', 'B5', 'B6','priority-road','signals'].includes(variant.control), variant.id + '.control')
    if (variant.control === 'signals') requireField('signalOffsetSeconds' in variant &&
      Number.isInteger(variant.signalOffsetSeconds) && variant.signalOffsetSeconds >= 0, variant.id + '.signalOffsetSeconds')
    if ('tram' in variant) readTramRoad(network, variant.tram)
    if ('turningCar' in variant) {
      const {startZ, spread, speed, radius} = variant.turningCar
      const lane = network.incoming.get(network.through.to.id)!
      const east = network.crossTraffic.find(path => path.dx > 0)!
      requireField([startZ, spread, speed, radius].every(Number.isFinite) && speed > 0 && spread >= 0 &&
        radius > 0 && radius <= network.player.street.width && startZ < east.end.z - radius &&
        [startZ, startZ - spread].every(z => containsLanePoint(lane, {x:lane.start.x, z})), variant.id + '.turningCar')
    }
    if ('rain' in variant) requireField(Number.isFinite(variant.rain.trafficSpeedFactor) &&
      variant.rain.trafficSpeedFactor > 0 && variant.rain.trafficSpeedFactor <= 1, variant.id + '.rain')
    if ('winter' in variant) {
      const {bank, leftApproach, trafficSpeedFactor} = variant.winter
      requireField(variant.control === 'B5' && variant.obstructed && variant.checkBothSides &&
        [bank.x, bank.z, bank.width, bank.length, bank.height, leftApproach.x, leftApproach.z].every(Number.isFinite) &&
        bank.width > 0 && bank.length > 0 && bank.height >= 1.4 && bank.x + bank.width / 2 < -network.player.street.width / 2 &&
        bank.z - bank.length / 2 > network.entryZ && leftApproach.x < bank.x - bank.width / 2 &&
        network.crossTraffic.some(lane => lane.dx > 0 && containsLanePoint(lane,leftApproach)) &&
        trafficSpeedFactor > 0 && trafficSpeedFactor <= 1, variant.id + '.winter')
    }
    const priority = variant.control === 'priority-road'
    if (priority) {
      const first = priorityRoad.approaches[0]
      requireField(containsLanePoint(first.player,junctions.spawn) && junctions.spawn.z - 2.2 > first.signZ, variant.id + '.spawn')
    }
    const lanes = priority ? priorityRoad.crossTraffic : network.crossTraffic
    requireField(typeof variant.obstructed === 'boolean' && typeof variant.checkBothSides === 'boolean', variant.id + '.obstructed/checkBothSides')
    requireField(Array.isArray(variant.traffic), variant.id + '.traffic')
    for (const car of variant.traffic) {
      const lane = lanes.find(path => containsLanePoint(path, car))
      requireField((car.kind === 'car' || car.kind === 'ambulance' && variant.traffic.length === 1 && variant.control === 'equal' && car.speed > 0) && !!lane && nonnegative(car.speed) && nonnegative(car.spawnSpread) &&
        containsLanePoint(lane, {x:car.x - lane.dx*car.spawnSpread, z:car.z}), variant.id + '.traffic')
    }
  }
  if (network !== junctionNetwork || crossings !== crossingFile) readCrossingRoad(network, junctions.map.id, crossings)
  const nightById = indexFile(nightMap, 'koivula-night-road', ids)
  for (const variant of Object.values(nightMap.scenarios)) {
    if (!('animal' in variant)) continue
    const {x,z,endX,speed,spread,triggerDistance,halfWidth,halfLength} = variant.animal
    const laneX = nightMap.spawn.x
    const crossesLane = Math.min(x,endX)-halfLength <= laneX && laneX <= Math.max(x,endX)+halfLength
    requireField([x,z,endX,speed,spread,triggerDistance,halfWidth,halfLength].every(Number.isFinite) &&
      speed > 0 && halfWidth > 0 && halfLength > 0 && spread >= 0 && triggerDistance > 0 &&
      z+spread+triggerDistance < nightMap.spawn.z && z-spread > nightMap.triggers.finishZ &&
      x !== endX && crossesLane && Math.abs(endX) > nightMap.map.halfWidth+halfLength, variant.id+'.animal')
  }
  return { examById, courseById, junctionById, crossingById, nightById, steeredById: indexSteered(steered, ids), schoolById: indexSchool(schoolMap, ids) }
}

export const roadScenarios = readRoadScenarios()
export const activeExam = roadScenarios.examById.get(examFile.activeScenarioId)!
