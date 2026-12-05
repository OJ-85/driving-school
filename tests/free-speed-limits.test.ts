import { beforeAll, expect, it } from 'vitest'
import { freeDriveId, freeLanes, freeLimitAt, freeLimitSigns } from '../src/content/free-driving'
import { assess } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { freeCue, startFreeDrive, stepFreeDrive } from '../src/sim/free-driving'
import { playRecording } from '../src/sim/headless'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { debugNetwork } from '../src/view/debug-network'

beforeAll(prepareCollisions)

function turnCheck(tick:number):Input['check'] {
  if (tick===690) return 'mirror-right'
  if (tick===695) return 'shoulder-right'
}

it('changes the limit at the right-side signs on both blocks in both directions',()=>{
  const marked=freeLanes.filter(lane=>lane.street.name==='Torikatu')
  expect(marked).toHaveLength(4)
  expect(freeLimitSigns).toHaveLength(8)
  for(const lane of marked) {
    const index=freeLanes.indexOf(lane)
    const limit=(at:number)=>freeLimitAt(index,{x:lane.start.x+at*lane.dx,z:lane.start.z+at*lane.dz})
    for(const [at,value] of [[16,40],[lane.length-16,30]]) {
      const expectedX=lane.from.x+at*lane.dx-5.8*lane.dz
      const expectedZ=lane.from.z+at*lane.dz+5.8*lane.dx
      const sign=freeLimitSigns.find(s=>s.x===expectedX && s.z===expectedZ)!
      expect(sign.limit).toBe(value)
      expect(Math.sin(sign.yaw)).toBeCloseTo(-lane.dx)
      expect(Math.cos(sign.yaw)).toBeCloseTo(-lane.dz)
      expect(limit(at-0.01)).toBe(value===40 ? 30 : 40)
      expect(limit(at)).toBe(value)
    }
  }
})

it('allows 35 km/h between signs and slowing for the 30 km/h approach',()=>{
  let car=startFreeDrive(0), highest=0
  for(let tick=1;tick<=2200 && car.x<78;tick++) {
    const target=car.speedLimit===40 && car.x<64 ? 36 : 28
    const base={...neutral,check:turnCheck(tick),gas:tick<150 || tick%100<18,steer:tick>=776 && tick<859 ? 1 : 0,signal:tick===700 ? 'right' as const : undefined}
    const speed=car.speed*3.6
    car=stepFreeDrive(car,tick<945 ? base : {...base,gas:speed<target,brake:speed>target+0.3})
    if(car.speedLimit===40) highest=Math.max(highest,car.speed*3.6)
  }
  expect(highest).toBeGreaterThan(35)
  expect(car.x).toBeGreaterThan(77)
  expect(car.speedLimit).toBe(30)
  expect(car.events).toEqual([])
})

it('ties each speeding event to its posted limit and restores earlier maps and scoring',async()=>{
  const record=newRecording(85,freeDriveId)
  record.freeDestination='none'
  for(let tick=1;tick<=1340;tick++) record.inputs.push({...neutral,check:turnCheck(tick),gas:tick<150 || tick%100<18 || tick>=900 && tick<1110,
    steer:tick>=776 && tick<859 ? 1 : 0,signal:tick===700 ? 'right' : undefined})
  record.inputs.push({...neutral,cabin:'finish'})
  const frames=reconstruct(record), end=frames.at(-1)!
  if(end.world!=='free-drive') throw Error('Wrong world')
  const speeding=end.events.filter(e=>e.rule==='speed')
  expect(speeding.map(e=>e.limit)).toEqual([40,30])
  for(const event of speeding) {
    const at=frames[event.tick]
    if(at.world!=='free-drive') throw Error('Wrong frame')
    expect(event.speedKmh).toBeCloseTo(at.speed*3.6)
    for(const lang of ['fi','sv','en'] as const) {
      expect(freeCue(at,lang)).toContain('Torikatu · '+event.limit+' km/h')
      expect(assess(end,lang).events.find(e=>e.tick===at.tick)?.title).toContain('Torikatu · '+event.limit+' km/h')
    }
  }
  expect((await playRecording(packReplay(record))).state).toEqual(end)
  for(const version of [21,22,23,24] as const) {
    const old=reconstruct({...record,version})
    const at=old[end.events[0].tick], last=old.at(-1)!
    if(at.world!=='free-drive' || last.world!=='free-drive') throw Error('Wrong old world')
    expect(freeCue(at,'en')).toContain('Torikatu · 30 km/h')
    expect(last.events.map(e=>e.rule)).toEqual(['speed'])
    expect(last.events[0].tick).toBeLessThan(end.events[0].tick)
    expect(last.events[0]).not.toHaveProperty('limit')
    expect(debugNetwork(at,version).filter(s=>s.kind==='speed-limit')).toHaveLength(1)
  }
  expect(debugNetwork(end,record.version).filter(s=>s.kind==='speed-limit')).toHaveLength(9)
})
