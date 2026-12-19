import {beforeAll,expect,it} from 'vitest'
import {createHash} from 'node:crypto'
import {assessmentCases,type ReviewCases} from './assessment-cases'
import {areas,assess,examFailure} from '../src/learning/assessment'
import {unpackReplay} from '../src/learning/history'
import {reconstruct} from '../src/sim/replay'
import {gazeLabels} from '../src/sim/observation'

let data:ReviewCases
beforeAll(async()=>{ data=await assessmentCases() })

it('binds the review version to the recorded inputs, evidence, scores and decisions',async()=>{
  const {version,...content}=data
  expect(createHash('sha256').update(JSON.stringify(content)).digest('hex')).toBe(version)
  expect((await assessmentCases()).version).toBe(version)
  expect(new Set([...data.drives,...data.decisions].map(d=>d.id)).size).toBe(19)
  expect(data.areas).toEqual(areas)
  expect(new Set(data.drives.flatMap(d=>d.scores.map(s=>s.grade)))).toEqual(new Set([1,2,3,4,5,null]))
  for(const area of areas) {
    const grades=data.drives.flatMap(d=>d.scores.filter(s=>s.area===area).map(s=>s.grade))
    expect(grades).toContain(5)
    expect(grades.some(g=>g!==null && g<5)).toBe(true)
  }
})

it('matches every exported frame and the worst evidence in each scored area to the saved run',()=>{
  for(const drive of data.drives) {
    const frames=reconstruct(unpackReplay(drive.replay))
    expect(drive.frames.map(f=>[f.x,f.z,f.heading,f.speed,f.gaze,f.signal])).toEqual(
      frames.map(s=>[s.x,s.z,s.heading,s.speed,gazeLabels[s.gaze],s.signal]))
    const end=frames.at(-1)!
    expect(end.outcome).not.toBe('driving')
    const report=assess(end)
    expect(drive.scores).toEqual(report.scores.map(({area,grade,worst,strength})=>({
      area,grade,strength,worst:worst && {tick:worst.tick,title:worst.title},
    })))
    expect(drive.events.map(({measured:_,...event})=>event)).toEqual(report.events)
    expect(drive.observations.every(o=>o.tick>=0 && o.tick<=end.tick)).toBe(true)
  }
})

it('distinguishes measured clearance, confirmation, contact and the kerb',()=>{
  const byId=(id:string)=>data.drives.find(d=>d.id===id)!
  for(const id of ['A01','A12']) {
    const drive=byId(id)
    const event=drive.events.find(e=>e.measured!==undefined) ?? drive.events[0]
    const end=reconstruct(unpackReplay(drive.replay)).at(-1)!
    if(end.world!=='street' && end.world!=='departure') throw Error('Wrong recording')
    const tick=event.measured ?? event.tick
    expect(tick).toBe(event.tick-(end.world==='street'?1:0))
    expect(drive.frames[tick].gap!.distance).toBeCloseTo(end.events.find(e=>e.closePass)!.closePass!.gap,5)
    expect(drive.observations.find(e=>e.label==='Pienin väli')?.tick).toBe(tick)
  }
  expect(byId('A06').frames[217].traffic?.braking).toBe(true)
  expect(byId('A06').frames[239].gap?.distance).toBe(0)
  expect(byId('A09').frames.at(-1)!.gap!.distance).toBeGreaterThan(0)
  expect(byId('A03').frames.at(-1)!.cabin!.at(-1)).toContain('0/3')
  expect(byId('A08').frames.at(-1)!.cabin!.at(-1)).toContain('3/3')
})

it('holds the observation sequence and approach constant in the speed comparison',()=>{
  const high=data.drives.find(d=>d.id==='A10')!,low=data.drives.find(d=>d.id==='A13')!
  expect(high.road).toEqual({name:'Koivukatu',limit:30})
  expect(high.road).toEqual(low.road)
  expect(high.frames.slice(0,400)).toEqual(low.frames.slice(0,400))
  const peak=(drive:typeof high)=>Math.max(...drive.frames.map(f=>3.6*f.speed))
  expect(peak(high)).toBeCloseTo(43.2)
  expect(high.events).toMatchObject([{tick:high.frames.findIndex(f=>f.speed>30/3.6),title:'Nopeusrajoitus ylittyi'}])
  expect(high.scores[0].grade).toBe(3)
  expect(peak(low)).toBeLessThanOrEqual(30)
  expect(low.events).toEqual([])
})

it('exercises the actual pass and failure boundaries without treating them as recorded drives',()=>{
  expect(data.decisions.map(test=>test.reason===null)).toEqual([true,false,false,false,true,false])
  for(const test of data.decisions) expect(test.reason).toBe(examFailure(test.grades,test.danger,test.interrupted))
  expect(new Set(data.decisions.map(test=>test.reason)).size).toBe(5)
})
