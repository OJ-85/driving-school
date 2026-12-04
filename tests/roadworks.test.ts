import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { assess } from '../src/learning/assessment'
import { newRecording, reconstruct } from '../src/sim/replay'
import { controllerX, roadworks, startRoadworks, stepRoadworks, workLimit, workSteering } from '../src/sim/roadworks'
import { HZ, neutral, type Input } from '../src/sim/vehicle'

const variant = roadworks.scenarios.controller
const {map,triggers} = roadworks
beforeAll(prepareCollisions)

function drive(mode:'wait'|'slow'|'rush'|'early'|'unsignalled',seed=85) {
  const recording = newRecording(seed,variant.id)
  let s = startRoadworks(seed,variant), stopped = false
  while (s.outcome === 'driving') {
    const wait = (mode === 'wait' || mode === 'unsignalled') && !s.released && s.z < 46
    const speed = mode === 'slow' && !s.released ? 2 : 7.8
    const input:Input = {...neutral,brake:wait || mode === 'slow' && s.speed > speed+0.1,
      gas:mode === 'rush' || !wait && s.speed < speed,
      steer:workSteering(mode === 'early' ? {...s,released:true} : s)}
    if (s.released && mode !== 'unsignalled') {
      if (s.z > map.nearZ && s.z < map.controllerZ+5 && s.x > 0) input.signal = 'left'
      if (s.z < map.farZ-2 && s.x < 0) input.signal = 'right'
    }
    recording.inputs.push(input)
    s = stepRoadworks(s,input)
    stopped ||= s.speed === 0
  }
  const frames = reconstruct(recording)
  expect(frames.at(-1)).toEqual(s)
  return {s,stopped,frames}
}

it.each([85,12345])('waits for the separate release, passes the closure and returns right (seed %i)',seed => {
  const {s,stopped,frames} = drive('wait',seed)
  expect(s).toMatchObject({outcome:'finished',events:[]})
  expect(stopped).toBe(true)
  const clear = s.clearedTick!
  expect(frames[clear]).toMatchObject({released:false, speed:0})
  const release = frames.find(f => f.world === 'roadworks' && f.released)!
  expect(release.tick-clear).toBe(triggers.releaseDelaySeconds*HZ)
  expect(release.z).toBeGreaterThan(map.controllerZ+2.2)
  expect(frames.find(f => f.z < map.nearZ)!.x).toBeLessThan(-0.9)
  expect(s.x).toBeGreaterThan(0.9)
})
it('permits a rolling arrival after the controller has already released traffic',() => {
  expect(drive('slow')).toMatchObject({s:{outcome:'finished',events:[]},stopped:false})
})
it('records speeding, passing the stop order, and touching the closure on separate frames',() => {
  const {s,frames} = drive('rush')
  expect(s.outcome).toBe('collision')
  expect(s.events.map(e => e.rule)).toEqual(['limit','stop','closed'])
  const [limit,stop,closed] = s.events.map(e => e.tick)
  expect(limit).toBeLessThan(stop)
  expect(stop).toBeLessThan(closed)
  expect(assess(s).events.map(e => e.tick)).toEqual([limit,stop,closed])
  expect(frames[stop-1].z-2.2).toBeGreaterThan(map.controllerZ)
  expect(frames[stop].z-2.2).toBeLessThanOrEqual(map.controllerZ)
  expect(frames[stop]).toMatchObject({released:false})
})
it('grades cutting into oncoming traffic and omitting lane-change signals',() => {
  const early = drive('early').s
  expect(early.outcome).toBe('collision')
  expect(early.events.map(e => e.rule)).toEqual(expect.arrayContaining(['stop','lane','contact']))
  expect(drive('unsignalled').s).toMatchObject({outcome:'finished',events:[{rule:'signal'}]})
})
it('uses the lead edge at each speed sign and detects contact with the controller',() => {
  const s = startRoadworks(85,variant)
  for (const [z,before,after] of [[map.limitZ,map.limit,map.workLimit],[map.restoreZ,map.workLimit,map.limit]]) {
    expect(workLimit({...s,z:z+2.21})).toBe(before)
    expect(workLimit({...s,z:z+2.19})).toBe(after)
  }
  const hit = stepRoadworks({...s,x:controllerX(false)-0.6,z:map.controllerZ+1.6},neutral)
  expect(hit.outcome).toBe('collision')
  expect(hit.events.at(-1)?.rule).toBe('worker')
})
