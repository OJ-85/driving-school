import { beforeAll, expect, it } from 'vitest'
import { assess } from '../src/learning/assessment'
import { examVerdict } from '../src/learning/exam'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { crossingClosePass } from '../src/sim/crossing'
import { playRecording } from '../src/sim/headless'
import { advanceSession, newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function approach(id: string, brakeAt: number, brakeTicks: number, length: number) {
  const record = newRecording(85, id)
  expect(record.version).toBe(id==='koivula-exam-route'?12:72)
  record.inputs = Array.from({length}, (_, tick) => {
    const brake = tick >= brakeAt && tick < brakeAt + brakeTicks
    return { ...neutral, gas: !brake, brake }
  })
  return record
}

function waitThenCross(id:string,wait:number) {
  const record=newRecording(85,id)
  let state=startRecording(record)
  while(state.outcome==='driving') {
    const input={...neutral,brake:state.tick<wait,gas:state.tick>=wait && state.speed*3.6<28}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  return reconstruct(record).at(-1)!
}

it('grades and replays a moving close pass once at the pedestrian crossing', async () => {
  const record = approach('koivula-pedestrian', 0, 25, 500)
  const frames = reconstruct(record)
  const end = frames.at(-1)!
  expect(end.outcome).toBe('finished')
  const report = assess(end)
  expect(report.events).toHaveLength(2)
  expect(report.events[0].title).toBe('Nopeusrajoitus ylittyi')
  expect(report.events[1]).toMatchObject({ tick: 295, severity: 'vaaratilanne', title: 'Läheltä piti suojatiellä' })
  expect(report.events[1].tip).toContain('1 cm')
  expect(assess(reconstruct({...record,version:9}).at(-1)!).events).toEqual([report.events[1]])
  expect(report.scores.find(s => s.area === 'Muiden huomioiminen')?.grade).toBe(1)
  expect((await playRecording(packReplay(record), 295)).state).toEqual(frames[295])
  const legacy = reconstruct({ ...record, version: 3 }).at(-1)!
  expect(assess(legacy).events).toEqual([])
})

it('preserves collision precedence and accepts a generous gap on the same approach', () => {
  const contact = reconstruct(approach('koivula-pedestrian', 0, 24, 500)).at(-1)!
  expect(contact.outcome).toBe('collision')
  expect(assess(contact).events.map(e => e.title)).toEqual(['Nopeusrajoitus ylittyi','Osuma jalankulkijaan'])
  const clean = waitThenCross('koivula-pedestrian',120)
  expect(clean.outcome).toBe('finished')
  expect(assess(clean).events).toEqual([])
})

it('holds the child at the kerb, then runs on approach or after the maximum wait', async () => {
  const approachRun = approach('koivula-running-child', 0, 0, 500)
  const frames = reconstruct(approachRun)
  const end = frames.at(-1)!
  if (end.world !== 'crossing') throw Error('Expected crossing')
  expect(end.outcome).toBe('collision')
  expect(assess(end).events).toMatchObject([{title:'Nopeusrajoitus ylittyi'},{title:'Osuma jalankulkijaan'}])
  const onset = end.runStartedAt!
  const before = frames[onset-1], after = frames[onset]
  if (before.world !== 'crossing' || after.world !== 'crossing') throw Error('Expected crossing')
  expect(before.runStartedAt).toBeNull()
  expect(after.walkerX).toBeLessThan(before.walkerX)
  expect((await playRecording(packReplay(approachRun), onset)).state).toEqual(after)
  const cautious = waitThenCross('koivula-running-child',450)
  if (cautious.world !== 'crossing') throw Error('Expected crossing')
  expect(cautious.runStartedAt).toBe(270)
  expect(cautious.runStartedAt).toBeGreaterThan(onset)
  expect(cautious.outcome).toBe('finished')
  expect(assess(cautious).events).toEqual([])
})

it('ignores a stationary car, low-speed travel, an approaching gap and sufficient lateral clearance', () => {
  for (const speed of [0, 4]) expect(crossingClosePass(0, 0, -1.3, -1.32, speed)).toBeUndefined()
  expect(crossingClosePass(0, 0, 1.3, 1.28, 8)).toBeUndefined()
  expect(crossingClosePass(0, 0, -1.66, -1.68, 8)).toBeUndefined()
  expect(crossingClosePass(0, 0, -1.3, -1.32, 8)?.gap).toBeCloseTo(0.15)
})

it('interrupts the exam at the open gap without a collision and preserves earlier exam replays', async () => {
  const record = approach('koivula-exam-route', 100, 19, 420)
  const frames = reconstruct(record)
  expect(frames[419].outcome).toBe('driving')
  const end = frames[420]
  expect(end).toMatchObject({ outcome: 'danger', events: expect.arrayContaining([expect.objectContaining({rule:'nearMiss',at:35,tick:420})]) })
  const assessment = assess(end)
  expect(assessment.events.at(-1)?.tip).toContain('6 cm')
  expect(examVerdict([{record,outcome:end.outcome,assessment}])).toMatchObject({complete:true,reason:'Ajossa syntyi välitön vaaratilanne.'})
  expect((await playRecording(packReplay(record))).state).toEqual(end)
  expect(reconstruct({...record,version:3}).at(-1)?.outcome).toBe('driving')
})
