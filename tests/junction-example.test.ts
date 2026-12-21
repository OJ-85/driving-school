import {beforeAll,describe,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {beforeJunction,passedPlayerLane,scenario} from '../src/sim/intersection'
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
    expect(yieldExample({...newRecording(),scenarioId:'koivula-stop'})).toBeUndefined()
    expect(yieldExample(authoredRecording(junctionDraft('right')))).toBeUndefined()
  })
  it('uses the original simulator version for an older saved drive',()=>{
    const source={...newRecording(),version:1 as const}
    const demo=yieldExample(source)!
    expect(demo.version).toBe(1)
    expect(reconstruct(demo).at(-1)).toMatchObject({outcome:'finished',events:[]})
  })
})
