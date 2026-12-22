import {beforeAll,expect,it} from 'vitest'
import {cycleTurnDraft} from '../src/content/authored-turns'
import {carHalfSize,prepareCollisions,riderFootprints} from '../src/sim/collisions'
import {cycleTurn,riderCrossing,startCycleTurn,type CycleTurnState} from '../src/sim/cycle-turn'
import {cycleTurnExample} from '../src/sim/cycle-turn-example'
import {authoredRecording,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'
import {cycleTurnGuide,riderPosition} from '../src/view/cycle-turn-guide'

beforeAll(prepareCollisions)

it.each(Object.values(cycleTurn.scenarios))('compares $id with an uninterrupted rider and fresh checks',variant=>{
  for (const seed of [0,85,1972,123456,2147483647]) {
    const source=newRecording(seed,variant.id)
    source.inputs.push({...neutral,gas:true})
    const original=structuredClone(source)
    const demo=cycleTurnExample(source)!
    expect(source).toEqual(original)
    const frames=reconstruct(demo) as CycleTurnState[]
    expect(frames[0]).toEqual(startRecording(source))
    const last=frames.at(-1)!
    expect(last).toMatchObject({outcome:'finished',events:[],mirrorChecked:true,shoulderChecked:true,signal:'off'})
    expect(frames.every(f=>!f.yielding && f.cyclistSpeed===f.cruise)).toBe(true)
    const guide=cycleTurnGuide(frames,'en','Yellow car')!
    const at=(key:string)=>guide.timeline.find(m=>m.key===key)!.tick
    const order=['mirrorCheck','indicate','shoulderCheck','brake','crossing','stopped','across',
      'lastMirror','resumed','lastShoulder','turn','indicatorOff'].map(at)
    expect(order.every((tick,i)=>!i || tick>order[i-1])).toBe(true)
    expect(frames.slice(at('stopped'),at('resumed')).every(f=>f.speed===0)).toBe(true)
    expect(frames.slice(at('indicate'),at('indicatorOff')).every(f=>f.signal==='right')).toBe(true)
    expect(riderCrossing(frames[at('stopped')])).toBe('crossing')
    expect(riderCrossing(frames[at('resumed')])).toBe('across')
    expect(guide.describe(frames[at('shoulderCheck')]).reading).toContain('Alongside the car')
    expect(guide.describe(frames[at('lastShoulder')]).reading).toContain('Ahead of the car')
    expect(guide.describe(last).message).toContain('Your result is unchanged')
    expect(guide.describe(last).reading).toMatch(/^Yellow car/)
  }
})

it('compares the footprints along the approach and includes the rider length',()=>{
  const bike=startCycleTurn()
  const scooter=startCycleTurn(85,cycleTurn.scenarios.scooter)
  const half=carHalfSize.y+riderFootprints.bicycle.y
  for (const sign of [-1,1]) {
    const z=sign*half
    expect(riderPosition({...bike,z:0,cyclistZ:z})).toBe('alongside')
    expect(riderPosition({...scooter,z:0,cyclistZ:z})).toBe(sign===1 ? 'behind' : 'ahead')
    expect(riderPosition({...bike,z:0,cyclistZ:z+sign*.001})).toBe(sign===1 ? 'behind' : 'ahead')
  }
})

it.each([1,7,34,76] as const)('uses the original simulation for version %s',version=>{
  const source={...newRecording(85,cycleTurn.scenarios.standard.id),version}
  const demo=cycleTurnExample(source)!
  expect(demo.version).toBe(version)
  expect(demo).toEqual(cycleTurnExample(source))
  expect(reconstruct(demo).at(-1)).toMatchObject({outcome:'finished',events:[]})
})

it('excludes edited turns and unrelated exercises',()=>{
  expect(cycleTurnExample(authoredRecording(cycleTurnDraft('scooter')))).toBeUndefined()
  expect(cycleTurnExample(newRecording())).toBeUndefined()
})
