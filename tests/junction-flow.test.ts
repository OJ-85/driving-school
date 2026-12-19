import { scanned } from './scan'
import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { HZ, junctions, neutral, start, step, type State } from '../src/sim/intersection'
import { authoredRecording, newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { junctionDraft, readAuthoredScenario, type JunctionTemplate } from '../src/content/authored-scenario'
import { driveReport, packReplay, unpackReplay } from '../src/learning/history'
import { validSharedDrive } from '../src/learning/drive-sync'
import { readDriveBackup } from '../src/learning/drive-backup'
import { eventsFor } from '../src/learning/assessment'
import { playRecording } from '../src/sim/headless'
import { debugTraffic } from '../src/view/debug-traffic'

beforeAll(prepareCollisions)
const wait = {...neutral,brake:true}
const go = {...neutral,gas:true}

it.each([undefined, 'quiet', 'busy'] as const)('checks the %s traffic setting in reports, sync and backups', density => {
  const task = junctions.rainYield
  const record = newRecording(85, task.id, density)
  let state = startRecording(record) as State
  while (state.outcome === 'driving') {
    record.inputs.push(go)
    state = step(state, go, true, true, true)
  }
  const report = driveReport(state, task.id, task.title)
  expect(report.junctionTraffic).toBe(density ?? 'scripted')
  const replay = packReplay(record)
  const older = {...report, junctionTraffic:undefined}
  const wrong = {...report, junctionTraffic:density === 'busy' ? 'quiet' as const : 'busy' as const}
  expect(validSharedDrive({report, replay})).toBe(true)
  expect(validSharedDrive({report:older, replay})).toBe(true)
  expect(validSharedDrive({report:wrong, replay})).toBe(false)
  expect(validSharedDrive({report:{...report, junctionTraffic:'unknown'}, replay})).toBe(false)
  const file = {format:'ajovuoro', version:1, progress:{
    'drive-reports':[{key:report.id, value:older}],
    'drive-replays':[{key:report.id, value:replay}],
  }}
  expect(readDriveBackup(file, report)).toEqual(replay)
  expect(readDriveBackup(file, wrong)).toBeUndefined()
})

it.each([
  ['yield', 1, 5],
  ['rainYield', 0.85, 5 * 6 / 9],
  ['winterYield', 0.75, 3],
] as const)('keeps %s road grip and speeds on later arrivals and in replay', (key, factor, deceleration) => {
  for (const density of [undefined, 'quiet', 'busy'] as const) {
    const record = newRecording(85, junctions[key].id, density)
    let frame = startRecording(record) as State
    expect(frame.junction).toBe(key)
    expect(frame.flow?.density).toBe(density)
    const firstId = frame.flow?.nextId
    const [left, right] = junctions[key].traffic
    const targetSpeed = (direction: number) => (direction === 1 ? left : right).speed * factor
    for (const car of frame.traffic) expect(car.cruiseSpeed).toBeCloseTo(targetSpeed(car.direction))
    // Both streams have had time to spawn at least one new car even at light density.
    while (frame.tick < 20 * HZ) {
      record.inputs.push(wait)
      frame = step(frame, wait, true, true, true)
    }
    if (firstId !== undefined) {
      const arrivals = frame.traffic.filter(car => car.id! >= firstId)
      expect(new Set(arrivals.map(car => car.direction))).toEqual(new Set([-1, 1]))
      for (const car of arrivals) {
        expect(car.cruiseSpeed).toBeCloseTo(targetSpeed(car.direction))
        const conflict = {...frame, z:car.z, speed:0, traffic:[{...car, x:frame.x - car.direction * 5}]}
        const [braking] = step(conflict, wait).traffic
        expect(braking.yielding).toBe(true)
        expect((car.speed - braking.speed) * HZ).toBeCloseTo(deceleration)
      }
    }
    expect(reconstruct(unpackReplay(JSON.parse(JSON.stringify(packReplay(record))))).at(-1)).toEqual(frame)
  }
})

it.each(Object.keys(junctions) as JunctionTemplate[])('opens the %s editor template with its original actors and rules', key => {
  const draft = junctionDraft(key)
  const frame = startRecording(authoredRecording(draft))
  const original = start(draft.seed,key)
  expect(frame.speed).toBeCloseTo(original.speed,12)
  expect({...frame,speed:original.speed}).toEqual(original)
})

it('reproduces an edited STOP junction from a portable draft and a packed recording', async () => {
  const draft = {...junctionDraft('stop'), density:'busy' as const, seed:311, carKmh:36, title:'Oma STOP'}
  const record = authoredRecording(readAuthoredScenario(JSON.parse(JSON.stringify(draft))))
  draft.seed = 0
  let state = startRecording(record) as State
  expect(state).toEqual({...start(311,'stop','busy'),speed:10})
  while (state.outcome === 'driving') {
    record.inputs.push(go)
    state = step(state,go,true,true,true,true)
  }
  expect(state.events.some(event => event.rule === 'stop')).toBe(true)
  expect(reconstruct(record).at(-1)).toEqual(state)
  expect((await playRecording(JSON.parse(JSON.stringify(packReplay(record))))).state).toEqual(state)
  for (const metadata of [{seed:0},{scenarioId:junctions.right.id},{version:15},{authored:undefined},{trafficDensity:'quiet'}])
    expect(() => startRecording({...record,...metadata})).toThrow()
})

it('rejects invalid authored junction parameters before starting a drive', () => {
  const draft = junctionDraft('empty')
  for (const change of [{seed:0.5},{seed:-1},{seed:2**32},{density:'busy'},{density:'invalid'},{carKmh:44},{template:'constructor'}])
    expect(() => readAuthoredScenario({...draft,...change})).toThrow()
})

it('spawns sustained, seeded traffic on both sides, frees renderer slots and preserves gaps in the queue', () => {
  function sample(density: 'quiet'|'busy', seed: number) {
    let s = start(seed,'yield',density)
    const initial = s.traffic.length
    const arrivals: number[] = []
    const ids = new Set(s.traffic.map(c => c.id))
    let maxOnMap = initial
    while (s.tick < 75*HZ) {
      s = step(s,wait)
      maxOnMap = Math.max(maxOnMap,s.traffic.length)
      for (const car of s.traffic) if (!ids.has(car.id)) {
        ids.add(car.id)
        arrivals.push(s.tick)
        expect(Math.abs(car.x)).toBeGreaterThan(100)
      }
    }
    expect(new Set(s.traffic.map(c => c.slot)).size).toBe(s.traffic.length)
    expect(s.flow!.nextId).toBe(ids.size)
    expect(ids.size).toBeGreaterThan(maxOnMap)
    return {initial,arrivals}
  }
  const quiet = sample('quiet',85), busy = sample('busy',85)
  expect(quiet.initial).toBe(2)
  expect(busy.initial).toBe(6)
  expect(busy.arrivals.length).toBeGreaterThan(2*quiet.arrivals.length)
  expect(sample('busy',90).arrivals).not.toEqual(busy.arrivals)
  expect(sample('busy',85)).toEqual(busy)
})

it('only replenishes approaches near the player and reserves space in a blocked queue', () => {
  let s = start(85,'priority','busy')
  const secondLane = s.traffic.find(c => c.z < -40)!.laneFrom
  while (s.tick < 20*HZ) s = step(s,wait)
  expect(s.traffic.filter(c => c.laneFrom === secondLane)).toHaveLength(1)
  s = {...s,z:0,speed:0}
  let minCenterGap = Infinity
  while (s.outcome === 'driving') {
    s = step(s,wait)
    for (const a of s.traffic) for (const b of s.traffic) {
      if (a !== b && a.laneFrom === b.laneFrom) minCenterGap = Math.min(minCenterGap,Math.abs(a.x-b.x))
    }
  }
  expect(minCenterGap).toBeGreaterThanOrEqual(5.899)
  expect(s.traffic.some(c => c.laneFrom === secondLane && c.id! > 3)).toBe(true)
  expect(s.outcome).toBe('timeout')
})

it('seeks to a generated car after earlier cars have left, including packed history and imported issue reports', async () => {
  const record = newRecording(85,junctions.yield.id,'busy')
  let s = startRecording(record) as State
  const frames = [s]
  while (s.outcome === 'driving') {
    const input = scanned(s.tick, s.tick < 1550 ? wait : go)
    record.inputs.push(input)
    s = step(s,input,true,true,true,true)
    frames.push(s)
  }
  const event = s.events.find(e => e.rule === 'yield')!
  const at = frames[event.tick]
  expect(event.actor).toBeGreaterThan(5)
  expect(at.traffic.find(c => c.id === event.actor)?.yielding).toBe(true)
  expect(at.traffic[event.actor!]).toBeUndefined()
  expect(debugTraffic(at).some(c => c.number === event.actor! + 1)).toBe(true)
  expect(eventsFor(s)[s.events.indexOf(event)].title).toContain('auto ' + (event.actor!+1))
  const packed = packReplay(record)
  expect(packed).toMatchObject({version:70,trafficDensity:'busy'})
  expect(reconstruct(unpackReplay(JSON.parse(JSON.stringify(packed))))).toEqual(frames)
  expect((await playRecording({replay:packed},event.tick)).state).toEqual(at)
})

it('preserves authored recordings and rejects mismatched density metadata', async () => {
  const old = { ...newRecording(85,junctions.yield.id), version:3 as const }
  expect(old).toEqual({version:3,scenarioId:junctions.yield.id,seed:85,inputs:[]})
  expect(reconstruct(old)[0]).toEqual(start(85,'yield'))
  expect(packReplay(old)).not.toHaveProperty('trafficDensity')
  for (const invalid of [{...old,trafficDensity:'busy'}, {...old,version:6}, {...old,version:6,trafficDensity:'invalid'},
    {...old,scenarioId:junctions.empty.id,version:6,trafficDensity:'quiet'}]) {
    await expect(playRecording(invalid)).rejects.toThrow(/tiheys/i)
  }
  expect(() => newRecording(85,'course-inspection','quiet')).toThrow()
})
