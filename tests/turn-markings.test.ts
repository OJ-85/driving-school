import { beforeAll, expect, it } from 'vitest'
import { turnRoads, junctionNetwork, junctionFile, steeredFiles } from '../src/content/road-scenarios'
import { readTurnRoads } from '../src/content/turn-roads'
import { prepareCollisions } from '../src/sim/collisions'
import { advanceSession, newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { onTurnSolidLine } from '../src/sim/turn-route'
import { neutral } from '../src/sim/vehicle'
import { eventsFor } from '../src/learning/assessment'
import { debugNetwork } from '../src/view/debug-network'

beforeAll(prepareCollisions)

it.each(['left-turn','cycle-turn'] as const)('builds the %s arrow from its exit and ends the solid line before the junction', world => {
  const road = turnRoads[world]
  const {arrow,solid,approach,direction} = road
  const at = startRecording(newRecording(85,steeredFiles[world].scenarios.standard.id))
  const tip = arrow[5]
  expect((tip.x-approach.end.x)*direction).toBeGreaterThan(1)
  expect(arrow.every(p => p.x > road.center.x && p.x < road.center.x+road.entrySide)).toBe(true)
  expect(solid.z-solid.length/2).toBeGreaterThan(road.center.z+road.exitSide)
  const old = debugNetwork(at,4), marked = debugNetwork(at,7)
  expect(marked.length).toBe(old.length+2)
  expect(marked.find(s => s.points === arrow)?.kind).toBe('mark')
  expect(onTurnSolidLine({x:solid.x+0.86,z:solid.z,heading:0},road)).toBe(true)
  expect(onTurnSolidLine({x:solid.x+0.86,z:road.center.z,heading:0},road)).toBe(false)
})

it('rejects approach markings that extend out of the street or through the intersection', () => {
  for (const invalid of [{solidLength:300,arrowDistance:8},{solidLength:24,arrowDistance:0}]) {
    const file = structuredClone(steeredFiles['left-turn'])
    file.map.approachPaint = invalid
    expect(() => readTurnRoads(junctionNetwork,junctionFile.map.id,steeredFiles['cycle-turn'],file)).toThrow('approachPaint')
  }
})

it.each([['koivula-left-turn',-1,'solidLine',17],['koivula-cycle-turn',-1,'solidLine',31],
  ['koivula-left-turn',0,'laneArrow',199],['koivula-cycle-turn',0,'laneArrow',199]] as const)(
  'replays the %s marking decision at its original tick with steering %i', (id,steer,rule,tick) => {
    const record = newRecording(85,id)
    let s = startRecording(record)
    while (s.outcome === 'driving') {
      const input = {...neutral,gas:true,steer}
      record.inputs.push(input)
      s = advanceSession(s,input,record.version)
    }
    const label = rule === 'solidLine' ? 'K3' : 'M1'
    const frames = reconstruct(record)
    expect(eventsFor(frames[tick-1]).some(e => e.section.includes(label))).toBe(false)
    expect(eventsFor(frames[tick]).filter(e => e.section.includes(label))).toHaveLength(1)
    expect(eventsFor(s).filter(e => e.section.includes(label))).toHaveLength(1)
    const legacy = reconstruct({...record,version:4}).at(-1)!
    expect(eventsFor(legacy).every(e => !e.section.includes(label))).toBe(true)
    expect(legacy).toMatchObject({outcome:s.outcome,tick:s.tick,x:s.x,z:s.z})
  })
