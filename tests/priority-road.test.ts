import { scanned } from './scan'
import { beforeAll, expect, it } from 'vitest'
import data from '../src/content/priority-road.json'
import { priorityRoad, readPriorityRoad } from '../src/content/priority-road'
import { prepareCollisions } from '../src/sim/collisions'
import { start, step, neutral, junctions } from '../src/sim/intersection'
import { newRecording, reconstruct } from '../src/sim/replay'
import { eventsFor } from '../src/learning/assessment'
import { debugNetwork } from '../src/view/debug-network'

beforeAll(prepareCollisions)

function drive(seed: number, decision: 'yield'|'continue'|'wait-upstream') {
  let s = start(seed,'priority')
  const record = newRecording(seed,junctions.priority.id)
  const frames = [s]
  while (s.outcome === 'driving') {
    const wait = decision === 'yield' && s.z < -32 && s.traffic[1].x > -4 || decision === 'wait-upstream' && s.tick < 500
    const input = scanned(s.tick, {...neutral,brake:wait,gas:!wait && Math.round(s.speed*3.6)<29})
    record.inputs.push(input)
    s = step(s,input,true,true,true)
    frames.push(s)
  }
  return {s,frames,record}
}

it.each([5,85,5033])('allows a safe crossing of both junctions under seed %i', seed => {
  const {s,frames} = drive(seed,'yield')
  expect(s).toMatchObject({outcome:'finished',events:[]})
  const waiting = frames.find(f => f.traffic[0].yieldingAtSign && f.traffic[0].speed === 0)!
  expect(waiting.traffic[0].x - 2.2).toBeCloseTo(priorityRoad.approaches[0].sideLine,2)
  expect(waiting.traffic[1].yieldingAtSign).toBeUndefined()
  expect(s.traffic[0].x).toBeLessThan(0)
  expect(s.z).toBeLessThanOrEqual(priorityRoad.finishZ)
})

it('records forcing the right-hand car to brake after B2, even below 30 km/h', () => {
  const {s,frames,record} = drive(85,'continue')
  expect(Math.max(...frames.map(f => f.speed*3.6))).toBeLessThan(30)
  expect(s.events).toEqual([{tick:expect.any(Number),rule:'priorityEnd',side:'right',actor:1}])
  expect(eventsFor(s)[0].section).toContain('24 §')
  const at = s.events[0].tick
  expect(frames[at].z).toBeLessThan(priorityRoad.approaches[1].signZ)
  expect(frames[at-1].traffic[1].yielding).toBe(false)
  expect(frames[at].traffic[1].yielding).toBe(true)
  expect(reconstruct(JSON.parse(JSON.stringify(record)))).toEqual(frames)
})

it('lets the side-road driver proceed if the learner waits upstream, and permits a rolling crossing after B2', () => {
  const {s,frames} = drive(85,'wait-upstream')
  expect(frames[499].traffic[0].x).toBeLessThan(0)
  expect(s).toMatchObject({outcome:'finished',events:[]})
  expect(frames.filter(f => f.z < 0).every(f => f.speed > 0)).toBe(true)
})

it('places B5 on both side approaches of the priority junction and leaves the second crossing unsigned', () => {
  const signs = debugNetwork(start(85,'priority')).filter(shape => shape.kind === 'junction-sign')
  expect(signs.map(shape => shape.code)).toEqual(['B1','B5','B5','B2'])
  const triangles = priorityRoad.signs.filter(sign => sign.code === 'B5')
  expect(triangles.map(sign => Math.sign(sign.x)*sign.yaw)).toEqual([Math.PI/2,Math.PI/2])
  expect(debugNetwork(start()).some(shape => shape.kind === 'junction-sign')).toBe(false)
  const invalid = structuredClone(data)
  invalid.approaches[1].signZ = -60
  expect(() => readPriorityRoad(invalid)).toThrow('priority-road.approaches')
})
