import { beforeAll, expect, it, vi } from 'vitest'
import type original from '../src/content/roundabout.json'
import { readRoundaboutNetwork } from '../src/content/roundabout-network'
import { roundaboutNetwork as network, steeredFiles } from '../src/content/road-scenarios'
import { circulatingPose, onRoundaboutRoad, roundaboutSteering } from '../src/sim/roundabout-road'
import { startRoundabout, stepRoundabout } from '../src/sim/roundabout'
import { prepareCollisions } from '../src/sim/collisions'
import { neutral } from '../src/sim/vehicle'
import { debugNetwork } from '../src/view/debug-network'
import { roundaboutCue } from '../src/view/exercises'

vi.mock('../src/content/roundabout.json', async load => {
  const {default:file} = await load<{default:typeof original}>()
  const changed = structuredClone(file)
  changed.map.arms.south.width = 9
  changed.map.arms.east.width = 10
  changed.map.arms.north = {street:'Testitie',width:8.6,length:85,limit:40}
  changed.map.flareStart = 20
  changed.map.yieldDistance = 16
  return {default:changed}
})
beforeAll(prepareCollisions)

it('connects each approach and exit to a continuous one-way ring', () => {
  for (const [i,arm] of network.arms.entries()) {
    const next = network.arms[(i+1)%4]
    expect(arm.entry.from).toBe(arm.incoming.to)
    expect(arm.entry.to).toBe(arm.ringSegment.from)
    expect(arm.ringSegment.to).toBe(next.ringSegment.from)
    expect(arm.entry.to).toBe(next.exit.from)
    expect(arm.exit.to).toBe(arm.outgoing.from)
    for (const p of [arm.entry.pointAt(1),next.exit.pointAt(0),arm.ringSegment.pointAt(0)]) {
      expect(p.x).toBeCloseTo(arm.entry.to.x)
      expect(p.z).toBeCloseTo(arm.entry.to.z)
    }
  }
})

it('uses the authored widths for painted yields, driving boundaries and the circulating car’s exit', () => {
  const state = startRoundabout()
  const shapes = debugNetwork(state)
  expect(shapes.filter(s => s.kind === 'pavement')).toHaveLength(8)
  for (const arm of network.arms) {
    expect(shapes).toContainEqual({kind:'road',points:arm.throat,width:0})
    for (const polygon of arm.paint) expect(shapes).toContainEqual({kind:'mark',points:polygon,width:0})
  }
  expect(network.approach.paint[0][0].z).toBe(16)
  expect(network.streetAt({x:2,z:22}).name).toBe('Koivukatu')
  expect(network.streetAt({x:2,z:-19.99}).limit).toBe(30)
  expect(network.streetAt({x:2,z:-20})).toMatchObject({name:'Testitie',limit:40})
  expect(network.streetAt({x:-2,z:-20}).limit).toBe(30)
  expect(shapes.filter(s => s.kind === 'speed-limit')).toEqual(network.signs.map(({x,z,limit}) => ({
    kind:'speed-limit',points:[{x,z}],width:0,limit,
  })))
  expect(onRoundaboutRoad({x:4.45,z:30})).toBe(true)
  expect(onRoundaboutRoad({x:4.55,z:30})).toBe(false)
  expect(onRoundaboutRoad({x:4.45,z:-30})).toBe(false)
  expect(onRoundaboutRoad({x:0,z:-86})).toBe(false)
  expect(circulatingPose(100).z).toBeCloseTo(2.45)
})

it('coaches the full second exit on the edited road', () => {
  let s = startRoundabout()
  while (s.outcome === 'driving') {
    const signal = s.phase === 'past-first' ? 'right' as const : undefined
    s = stepRoundabout(s,{...neutral,gas:s.tick>=230 && s.speed*3.6<27,brake:s.tick<230,steer:roundaboutSteering(s),signal})
  }
  expect(s).toMatchObject({outcome:'finished',phase:'exit',events:[]})
  expect(roundaboutCue(s)).toContain('Testitie')
})

it('rejects unusable geometry and seeds outside the circulating lane', () => {
  const rejects = (field:string, edit:(file:typeof original)=>void) => {
    const file = structuredClone(steeredFiles.roundabout)
    edit(file)
    expect(() => readRoundaboutNetwork(file)).toThrow('koivula-roundabout.'+field)
  }
  rejects('map', f => { f.map.yieldDistance = f.map.outerRadius })
  rejects('map.arms.east', f => { f.map.arms.east.length = 5 })
  rejects('spawn', f => { f.spawn.x = -2 })
  rejects('triggers.finishDistance', f => { f.triggers.finishDistance = 90 })
  rejects('traffic', f => { f.scenarios.standard.traffic[0].spawnSpread = 70 })
})
