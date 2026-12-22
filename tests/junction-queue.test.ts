import {beforeAll,expect,it} from 'vitest'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {neutral,passedPlayerLane,type State} from '../src/sim/intersection'
import {newRecording,reconstruct,yieldExample} from '../src/sim/replay'
import {junctionGuide} from '../src/view/junction-guide'
import {junctionReplay} from '../src/view/junction-replay'

beforeAll(prepareCollisions)

it.each([
  ['fi','auto','Auto 1 ohitti','katsoi oikealle','Auto 2 ohitti'],
  ['sv','bil','Bil 1 passerade','tittade åt höger','Bil 2 passerade'],
  ['en','car','Car 1 cleared','looking right','Car 2 cleared'],
] as const)('shows both cars during a held right look without counting another check in %s',(language,car,first,looking,second)=>{
  const record=yieldExample(newRecording(85,'koivula-right','busy'))!
  const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
  const guide=junctionGuide(frames,language,record.inputs)!
  expect(guide.checks.filter(row=>row.key==='right')).toMatchObject([{tick:31}])
  expect(guide.checks[1].label).toContain(car+' 1')
  expect(guide.timeline.filter(m=>m.key==='last-right')).toMatchObject([{tick:391}])
  expect(guide.timeline.find(m=>m.key==='last-right')?.label).toContain(car+' 2')
  expect(guide.describe(frames[589]).reading).toContain(language==='en'?'3.3 s':'3,3 s')
  expect(guide.timeline.filter(m=>m.key.startsWith('right-car-'))).toMatchObject([{key:'right-car-2',tick:284}])
  expect(guide.timeline.filter(m=>m.key.startsWith('passed'))).toMatchObject([
    {key:'passed',tick:284},{key:'passed-2',tick:468},
  ])
  expect(guide.describe(frames[283]).message).not.toContain(first)
  const change=guide.describe(frames[284])
  expect(change.message).toContain(first)
  expect(change.message).toContain(looking)
  expect(change.message).toContain(car+' 2')
  expect(guide.describe(frames[468]).message).toContain(second)
  expect(guide.describe(frames[468]).message).not.toContain(car+' 3')
  expect(guide.describe(frames[589]).message).not.toContain(second)
})

it('distinguishes a continuous look across two cars from a new look at car 2',()=>{
  const record=yieldExample(newRecording(85,'koivula-right','busy'))!
  for(const release of [false,true]) {
    const inputs=record.inputs.map((input,i)=>({...input,look:i<30 ? -1 as const :
      release && i>=240 && i<300 ? 0 as const : 1 as const}))
    const frames=reconstruct({...record,inputs}) as State[]
    const guide=junctionGuide(frames,'en',inputs)!
    const markers=guide.timeline.filter(m=>m.key==='right-car-2' || m.key==='last-right')
    expect(markers).toMatchObject(release ? [{key:'last-right',tick:301}] : [{key:'right-car-2',tick:284}])
    expect(guide.describe(frames[589]).reading).toContain(release ? 'Last look · 4.8 s before entry' : 'Right · 9.3 s before entry')
  }
})

it('preserves the identity of each crossing after render slot reuse and when the recording ends early',()=>{
  const record=newRecording(85,'koivula-right','busy')
  record.inputs=Array(3800).fill({...neutral,brake:true})
  const frames=reconstruct(record) as State[]
  const guide=junctionReplay(frames)!
  expect(guide.passes.length).toBeGreaterThan(10)
  const slots=new Set<number>()
  for(const {number,tick} of guide.passes) {
    const carAt=(index:number)=>frames[index].traffic.find(c=>c.id===number-1)!
    slots.add(carAt(tick).slot!)
    expect(passedPlayerLane(carAt(tick-1),frames[tick-1].x)).toBe(false)
    expect(passedPlayerLane(carAt(tick),frames[tick].x)).toBe(true)
  }
  expect(slots.size).toBeLessThan(guide.passes.length)
  expect(new Set(guide.passes.map(p=>p.number)).size).toBe(guide.passes.length)
  const partial=junctionReplay(frames.slice(0,guide.passes[1].tick))!
  expect(partial.passes).toEqual(guide.passes.slice(0,1))
  expect(partial.moments.entry).toBeUndefined()
})

it('identifies the car that had to brake and keeps mirrors and late looks out of the approach',()=>{
  const record=newRecording(85,'koivula-right','busy')
  record.inputs=Array.from({length:422},(_,i)=>({...neutral,brake:i<80,gas:i>=80,
    check:i<340?'mirror-right':undefined,look:i>400?1:0}))
  const frames=reconstruct(record) as State[]
  const guide=junctionGuide(frames,'en',record.inputs)!
  expect(guide.checks[1].tick).toBeUndefined()
  expect(guide.timeline.some(m=>m.key.startsWith('right-car-'))).toBe(false)
  expect(guide.timeline.some(m=>m.key==='late-right')).toBe(true)
  expect(guide.describe(frames[284]).message).toMatch(/Car 1 cleared.*Car 2 is following/)
  expect(guide.describe(frames[410]).message).toContain('Car 2 from the right had to brake')
  expect(guide.describe(frames[421]).message).toContain('Car 2 from the right had to brake')
  expect(guide.describe(frames[422]).message).toContain('collided with car 2')
  expect(guide.timeline.filter(m=>m.key.startsWith('passed'))).toHaveLength(1)
})

it('keeps quiet traffic numbered and the scripted exercise unnumbered',()=>{
  for(const density of ['quiet',undefined] as const) {
    const record=yieldExample(newRecording(85,'koivula-right',density))!
    const frames=reconstruct(record) as State[]
    const guide=junctionGuide(frames,'en',record.inputs)!
    const passed=guide.timeline.filter(m=>m.key.startsWith('passed'))
    expect(passed).toMatchObject([{key:'passed',tick:284}])
    expect(passed[0].label.includes('car 1')).toBe(!!density)
    expect(guide.describe(frames[284]).message.includes('Car 1 cleared')).toBe(!!density)
  }
})
