import {beforeAll,describe,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {beforeJunction,junctions,passedPlayerLane,scenario,stopLineGap,stopTolerance,type State} from '../src/sim/intersection'
import {junctionReplay} from '../src/view/junction-replay'
import {junctionDraft} from '../src/content/authored-scenario'
import {authoredRecording,exampleConflict,newRecording,reconstruct,startRecording,yieldExample} from '../src/sim/replay'

beforeAll(async()=>{ await prepareCollisions() })

describe('Koivukatu comparison drive',()=>{
  it.each([undefined,'quiet','busy'] as const)('matches the %s start and lets approaching cars pass',density=>{
    for(const seed of [0,85,1972,123456,2147483647]) {
      const source=newRecording(seed,scenario.id,density)
      const demo=yieldExample(source)!
      const frames=reconstruct(demo)
      expect(frames[0]).toEqual(startRecording(source))
      expect(frames.at(-1)).toMatchObject({outcome:'finished',events:[],sawLeft:true,sawRight:true})
      const entry=frames.find(s=>s.world==='street' && !beforeJunction(s.z))
      if(entry?.world!=='street') throw Error('Missing junction entry')
      const queue=entry.traffic.filter(car=>passedPlayerLane(car,entry.x))
      expect(queue).toHaveLength(density==='busy'?2:1)
      expect(frames.every(s=>s.world==='street' && s.traffic.every(car=>car.speed===car.cruiseSpeed))).toBe(true)
      expect(demo.inputs.some(input=>input.brake)).toBe(density==='busy')
    }
  })
  it('leaves the mistake untouched and repeats the same inputs',()=>{
    const source=exampleConflict()
    const original=structuredClone(source)
    const demo=yieldExample(source)!
    expect(demo.inputs).not.toBe(source.inputs)
    expect(demo).toEqual(yieldExample(source))
    expect(source).toEqual(original)
    expect(reconstruct(source).at(-1)).toMatchObject({tick:239,outcome:'collision'})
  })
  it('ignores other exercises and edited junctions',()=>{
    expect(yieldExample(newRecording(85,'koivula-empty'))).toBeUndefined()
    expect(yieldExample(authoredRecording(junctionDraft('right')))).toBeUndefined()
    expect(yieldExample(authoredRecording(junctionDraft('stop')))).toBeUndefined()
  })
  it('uses the original simulator version for an older saved drive',()=>{
    const source={...newRecording(),version:1 as const}
    const demo=yieldExample(source)!
    expect(demo.version).toBe(1)
    expect(reconstruct(demo).at(-1)).toMatchObject({outcome:'finished',events:[]})
  })
})

describe.each(['yield','stop','rainYield','winterYield'] as const)('%s comparison drive',junction=>{
  it.each([undefined,'quiet','busy'] as const)('checks the gap in %s traffic without forcing anyone to brake',density=>{
    for (const seed of [0,85,1972,123456,2147483647]) {
      const source=newRecording(seed,junctions[junction].id,density)
      const demo=yieldExample(source)!
      const frames=reconstruct(demo) as State[]
      expect(frames[0]).toEqual(startRecording(source))
      expect(source.inputs).toEqual([])
      expect(frames.at(-1)).toMatchObject({outcome:'finished',events:[],sawLeft:true,sawRight:true})
      expect(frames.every(frame=>frame.traffic.every(car=>!car.yielding && car.speed===car.cruiseSpeed))).toBe(true)
      const {moments}=junctionReplay(frames)!
      const entry=frames[moments.entry!]
      const queue=new Set(frames[0].traffic.map(car=>car.id))
      const clear=frames.findIndex(f=>f.traffic.every(c=>!queue.has(c.id) || passedPlayerLane(c,f.x)))
      expect(clear).toBeGreaterThan(0)
      const finalScan=frames.slice(clear,entry.tick)
      expect(finalScan.some(f=>f.gaze==='left')).toBe(true)
      expect(finalScan.some(f=>f.gaze==='right')).toBe(true)
      if (junction==='rainYield') expect(frames.slice(1).every(frame=>frame.rain?.wipers)).toBe(true)
      if (junction==='stop' || junction==='winterYield') {
        expect(moments.blocked).toBeLessThan(moments.visible!)
        expect(moments.visible).toBeLessThanOrEqual(moments.left!)
        expect(moments.left).toBeLessThan(entry.tick)
      }
      if (junction==='stop') {
        const stopped=frames[moments.stopped!]
        expect(stopped.speed).toBe(0)
        expect(stopLineGap(stopped.z)).toBeGreaterThanOrEqual(0)
        expect(stopLineGap(stopped.z)).toBeLessThanOrEqual(stopTolerance)
        expect(stopped.tick).toBeLessThan(moments.left!)
        expect(frames[moments.left!].speed).toBe(0)
      }
    }
  })
})

it('preserves a STOP drive from before the fence check was introduced',()=>{
  const source={...newRecording(85,'koivula-stop'),version:10 as const}
  const demo=yieldExample(source)!
  expect(demo.version).toBe(10)
  expect(reconstruct(demo).at(-1)).toMatchObject({stoppedAtLine:true,outcome:'finished',events:[]})
})
