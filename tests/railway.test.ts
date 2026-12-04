import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { railway, startRailway, stepRailway, trainBody, trainPhase } from '../src/sim/railway'
import { newRecording, reconstruct } from '../src/sim/replay'
import { assess } from '../src/learning/assessment'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)
function drive(seed:number,mode:'wait'|'rush'|'clear'|'unchecked') {
  const variant = mode === 'clear' || mode === 'unchecked' ? railway.scenarios.clear : railway.scenarios.train
  const recording = newRecording(seed,variant.id)
  let s = startRailway(seed,variant), stopped = false
  while (s.outcome === 'driving') {
    const wait = mode === 'wait' && s.z < 35 && trainPhase(s.train) !== 'clear'
    const look = s.z < 37 && mode !== 'unchecked' ? (s.tick%60 < 30 ? -1 : 1) : 0
    const input:Input = {...neutral,brake:wait,gas:!wait,look}
    recording.inputs.push(input)
    s = stepRailway(s,input)
    stopped ||= s.speed === 0
  }
  expect(reconstruct(recording).at(-1)).toEqual(s)
  return {s,stopped,recording}
}
it.each([85,86])('waits for the entire train from either direction (%i) and replays the crossing',seed => {
  const {s,stopped,recording} = drive(seed,'wait')
  expect(stopped).toBe(true)
  expect(s).toMatchObject({outcome:'finished',events:[]})
  const frames = reconstruct(recording)
  expect(frames.some(f => f.world === 'railway' && trainPhase(f.train) === 'on-road')).toBe(true)
  const crossing = frames.find(f => f.z <= railway.map.deckHalfWidth+2.2)
  expect(crossing?.world === 'railway' && trainPhase(crossing.train)).toBe('clear')
})
it('grades entering before train clearance and physical contact at separate frames',() => {
  const {s,recording} = drive(85,'rush')
  expect(s.outcome).toBe('collision')
  const [entry,contact] = s.events
  expect([entry.rule,contact.rule]).toEqual(['yield','contact'])
  expect(entry.tick).toBeLessThan(contact.tick)
  expect(assess(s).events.map(event => event.tick)).toEqual([entry.tick,contact.tick])
  expect(reconstruct(recording)[entry.tick-1]).toMatchObject({events:[]})
})
it('permits a rolling crossing of a clear track and grades a missing observation',() => {
  expect(drive(85,'clear')).toMatchObject({s:{outcome:'finished',events:[]},stopped:false})
  expect(drive(85,'unchecked').s.events.map(e => e.rule)).toEqual(['look'])
})
it('uses the tail of the train and full width of the road for clearance',() => {
  for (const direction of [-1,1]) {
    const x = direction*(trainBody.y+railway.map.halfWidth)
    expect(trainPhase({x,direction,speed:13})).toBe('on-road')
    expect(trainPhase({x:x+direction*0.01,direction,speed:13})).toBe('clear')
  }
})
it('distinguishes stale checks, stopping on the deck and stopping before the track',() => {
  const s = {...startRailway(85,railway.scenarios.clear),z:railway.map.deckHalfWidth+2.21,tick:600,leftTick:1,rightTick:598}
  expect(stepRailway(s,neutral).events.map(e => e.rule)).toEqual(['look'])
  expect(stepRailway({...s,speed:0},neutral).events).toEqual([])
  expect(stepRailway({...s,z:-3,speed:0},neutral).events.map(e => e.rule)).toEqual(['stopped'])
})
