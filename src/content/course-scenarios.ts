import courseFile from './practice-course.json'
import residential from './residential-lessons.json'
import city from './city-lessons.json'
import { riskLessons } from './risk-lessons'
import { isBrakingSurface } from './braking-surfaces'
import { indexScenarios, requireField, text } from './scenario-file'

export { courseFile }
export const { map: course, scenarios: drills } = courseFile
export type CourseVariant = keyof typeof drills
const tasks = ['combined', 'inspection', 'exit', 'manual', 'shifting', 'stop', 'steering', 'reverse', 'threePoint', 'braking', 'avoidance', 'corner'] as const
export type Drill = typeof tasks[number]

interface Point { x: number, z: number }
function startingPoint(startAt: string | Point, file: typeof courseFile) {
  if (startAt === 'cornerStart') return { x: -file.map.corner.radius, z: file.map.corner.approach }
  if (startAt === 'spawn') return file.spawn
  if (startAt === 'reverseBay') return file.map.reverseBay
  if (startAt === 'stopBay') return file.map.stopBay
  if (startAt && typeof startAt === 'object') return startAt
}

function distanceMarks(length: number) {
  const count = Math.floor((length / 2 - 1) / 5)
  return Array.from({ length: count * 2 + 1 }, (_, i) => (i - count) * 5)
    .flatMap(z => [-2.4, 2.4].map(x => ({ x, z, width: 0.9, length: 0.15 })))
}

const shortTrack = { length: course.length, cones: course.cones, marks: distanceMarks(course.length) }

// Two straight lanes joined by a quarter circle centred on the course origin.
function cornerTrack(map: typeof course) {
  const {radius, laneWidth, gateOffset, bay} = map.reverseCorner
  const cones: number[][] = []
  for (const side of [-1, 1]) {
    const r = radius + side * laneWidth / 2
    for (let d = 2; d <= bay.x + bay.width / 2; d += 2) cones.push([-r, -d], [d, r])
    const count = Math.ceil(Math.PI * r / 4)
    for (let i = 0; i <= count; i++) {
      const angle = Math.PI / 2 * i / count
      cones.push([-r * Math.cos(angle), r * Math.sin(angle)])
    }
  }
  const marks = [
    {x: -radius, z: -gateOffset, width: laneWidth, length: 0.16},
    {x: gateOffset, z: radius, width: 0.16, length: laneWidth},
  ]
  return {length: map.length, cones, marks}
}

export const reverseTrack = cornerTrack(course)

function turningLane(map: typeof course) {
  const {width} = map.threePoint
  const length = map.length
  const positions = Array.from({length: Math.floor(length / 2)}, (_, i) => 2 * i + 1 - length / 2)
  const cones = positions.flatMap(z => [[-width / 2,z], [width / 2,z]])
  const marks = positions.filter(z => z < -4 || z > 6).map(z => ({x:0, z, width:0.12, length:1}))
  return {length, cones, marks}
}
export const threePointTrack = turningLane(course)
const fastTrack = course.fastBrakingTrack
const longTrack = { length: fastTrack.length, cones: [...course.cones,
  ...fastTrack.coneRowsZ.flatMap(z => [-3.5, 3.5].map(x => [x, z]))], marks: distanceMarks(fastTrack.length) }

function avoidanceCones(map: typeof course) {
  return [...map.avoidance.obstacle, ...map.avoidance.gates.flatMap(({x,z}) =>
    [-1, 1].map(side => [x + side * map.avoidance.gateWidth / 2, z]))]
}

const avoidanceTrack = { length: course.avoidance.length, cones: avoidanceCones(course), marks: course.avoidance.gates.map(
  ({x,z}) => ({ x, z, width: course.avoidance.gateWidth, length: 0.15 })) }

export function practiceTrack(entryKmh?: number, avoidance = false, shifting = false) {
  if (avoidance) return avoidanceTrack
  return shifting || entryKmh === 50 ? longTrack : shortTrack
}

export function steeringCones(map: typeof course) {
  return map.steeringGates.flatMap(({ x, z }) => [-1, 1].map(side => [x + side * map.gateWidth / 2, z]))
}

export function readCourseScenarios(file: typeof courseFile, ids: Set<string>) {
  const keys = indexScenarios(file, 'koivula-practice', ids)
  const map = file.map
  const label = map.id + '.map.'
  const inside = (x: number, z: number, halfWidth = 0, halfLength = 0, length = map.length) =>
    Number.isFinite(x) && Number.isFinite(z) && Math.abs(x) + halfWidth <= map.width / 2 && Math.abs(z) + halfLength <= length / 2
  requireField([map.width, map.length].every(n => Number.isFinite(n) && n > 0), label + 'width/length')
  const fast = map.fastBrakingTrack
  requireField(Number.isFinite(fast.length) && fast.length > map.length && Array.isArray(fast.coneRowsZ) &&
    fast.coneRowsZ.every(z => Number.isFinite(z) && z < -map.length / 2 && z > -fast.length / 2), label + 'fastBrakingTrack')
  requireField(map.shiftBay.width >= 1.8 && map.shiftBay.length >= 4.4 && inside(map.shiftBay.x, map.shiftBay.z,
    map.shiftBay.width / 2, map.shiftBay.length / 2, fast.length), label + 'shiftBay')
  requireField(file.spawn.speed === 0 && inside(file.spawn.x, file.spawn.z, 0.9, 2.2), map.id + '.spawn')
  for (const name of ['stopBay', 'reverseBay', 'steeringBay'] as const) {
    const bay = map[name]
    requireField(bay.width >= 1.8 && bay.length >= 4.4 && inside(bay.x, bay.z, bay.width / 2, bay.length / 2), label + name)
  }
  requireField(Array.isArray(map.cones) && map.cones.every(p => Array.isArray(p) && p.length === 2 && inside(p[0], p[1])), label + 'cones')
  requireField(Number.isFinite(map.gateWidth) && map.gateWidth > 1.8 + 2 * 0.24 && Array.isArray(map.steeringGates) &&
    map.steeringGates.length > 0 && map.steeringGates.every((g, i, gates) =>
      inside(g.x, g.z, map.gateWidth / 2) && g.z > map.steeringBay.z && (!i || gates[i - 1].z > g.z)), label + 'steeringGates')
  const corner = map.corner
  requireField(Object.values(corner).every(n => Number.isFinite(n)) && corner.laneWidth > 2.2 &&
    corner.radius > corner.laneWidth && corner.approach > 5 && corner.finishX > 5, label + 'corner')
  const turn = map.reverseCorner
  const bay = turn.bay
  requireField(Number.isFinite(turn.radius) && turn.radius >= 4.65 && turn.laneWidth >= 4 &&
    turn.radius > turn.laneWidth / 2 && Number.isInteger(turn.gateOffset / 2) && turn.gateOffset > 0 &&
    bay.z === turn.radius && bay.width >= 4.4 && bay.length >= 1.8 && bay.length < turn.laneWidth &&
    bay.x - bay.width / 2 > turn.gateOffset && inside(bay.x, bay.z, bay.width / 2, turn.laneWidth / 2) &&
    inside(-turn.radius, 0, turn.laneWidth / 2, bay.x + bay.width / 2), label + 'reverseCorner')
  const lane = map.threePoint
  const finish = lane.bay
  requireField(Number.isFinite(lane.width) && lane.width >= 9 && lane.width + 0.48 <= map.width &&
    finish.width > 1.8 && finish.length > 4.4 && finish.x + finish.width / 2 < 0 &&
    finish.x - finish.width / 2 > -lane.width / 2 + 0.24 &&
    inside(finish.x, finish.z, finish.width / 2, finish.length / 2), label + 'threePoint')
  const ruts = map.ruts
  requireField(Object.values(ruts).every(n => Number.isFinite(n) && n > 0) && ruts.depth < ruts.shoulderWidth &&
    ruts.floorWidth + 2 * ruts.shoulderWidth < ruts.spacing &&
    ruts.spacing + ruts.floorWidth + 2 * ruts.shoulderWidth < corner.laneWidth, label + 'ruts')
  const avoidance = map.avoidance
  requireField(Number.isFinite(avoidance.length) && Number.isFinite(avoidance.gateWidth) && avoidance.gateWidth > 2.28 && avoidance.gates.length === 2 &&
    avoidance.gates.every((g, i) => inside(g.x, g.z, avoidance.gateWidth / 2, 4.4, avoidance.length) && (!i || avoidance.gates[i - 1].z > g.z)) &&
    avoidance.obstacle.length > 0 && avoidance.obstacle.every(([x,z]) => inside(x,z, 0.24, 0.24, avoidance.length) && z === avoidance.gates[0].z &&
      Math.abs(x - avoidance.gates[0].x) > avoidance.gateWidth / 2), label + 'avoidance')
  const gateCones = steeringCones(map)
  const lessonNumbers = new Set([...residential, ...city, ...riskLessons].map(lesson => lesson.number))
  return new Map(Array.from(keys, ([id, key]) => {
    const variant = file.scenarios[key]
    const task = tasks.find(t => t === variant.task)
    requireField(!!task, id + '.task')
    const surface = 'surface' in variant && isBrakingSurface(variant.surface) ? variant.surface : null
    requireField(task === 'braking' || task === 'avoidance' || task === 'corner' ? surface !== null : !('surface' in variant), id + '.surface')
    const grade = 'grade' in variant ? variant.grade : 0
    if ('grade' in variant) requireField(task === 'manual' && Number.isFinite(grade) && grade > 0 && grade <= 0.2, id + '.grade')
    const rutted = 'rutted' in variant
    if (rutted) requireField(variant.rutted === true && task === 'corner' && surface === 'snow', id + '.rutted')
    const start = startingPoint(variant.startAt, file)
    requireField(!!start && Number.isFinite(start.x) && Number.isFinite(start.z) &&
      (task === 'corner' ? variant.startAt === 'cornerStart' : Math.abs(start.x) + 0.9 < map.width / 2 &&
        Math.abs(start.z) + 2.2 < (task === 'shifting' ? fast.length : task === 'avoidance' ? avoidance.length : map.length) / 2) &&
      (task !== 'steering' || start.z > map.steeringGates[0].z), id + '.startAt')
    if (task === 'shifting') requireField(start.z > map.shiftBay.z + map.shiftBay.length, id + '.startAt')
    if (task === 'avoidance') requireField(start.z > avoidance.gates[0].z, id + '.startAt')
    if (key === 'reverseCorner') requireField(task === 'reverse' && start.x === -turn.radius &&
      start.z + 2.2 < -turn.gateOffset && -start.z + 2.2 <= bay.x + bay.width / 2, id + '.startAt')
    if (task === 'threePoint') requireField(start.x > 0.9 && start.x + 1.14 < lane.width / 2 &&
      start.z + 2.2 < finish.z - finish.length / 2 && start.z > 0, id + '.startAt')
    const cones = task === 'threePoint' ? turningLane(map).cones : key === 'reverseCorner' ? cornerTrack(map).cones :
      task === 'corner' ? [] : task === 'steering' ? gateCones : task === 'avoidance' ? avoidanceCones(map) :
      task === 'shifting' ? [...map.cones, ...fast.coneRowsZ.flatMap(z => [-3.5,3.5].map(x => [x,z]))] : map.cones
    requireField(cones.every(([x, z]) => Math.hypot(Math.max(0, Math.abs(x - start.x) - 0.9),
      Math.max(0, Math.abs(z - start.z) - 2.2)) > 0.24), id + '.startAt')
    requireField(Array.isArray(variant.traffic) && variant.traffic.length === 0, id + '.traffic')
    requireField(text(variant.summary), id + '.summary')
    if ('lesson' in variant) {
      const lesson = variant.lesson
      requireField(!!lesson && Number.isSafeInteger(lesson.number) && lesson.number > 0 &&
        !lessonNumbers.has(lesson.number) && text(lesson.goal), id + '.lesson')
      lessonNumbers.add(lesson.number)
    }
    return [id, { key, task, start, surface, rutted, grade }] as const
  }))
}
