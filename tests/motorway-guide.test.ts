import {beforeAll,expect,it} from 'vitest'
import {motorway,winterMotorway} from '../src/content/motorway-road'
import {prepareCollisions} from '../src/sim/collisions'
import type {Input} from '../src/sim/vehicle'
import {startMotorway,stepMotorway} from '../src/sim/motorway'
import {motorwayGap,motorwayGuide} from '../src/view/motorway-guide'
import {groupRoadMoments} from '../src/view/rural-entry-replay'
import {motorwayInput} from './motorway-driver'

beforeAll(prepareCollisions)
function drive(checks=true) {
  let s=startMotorway(motorway.seed,winterMotorway)
  const frames=[s],inputs:Input[]=[]
  while(s.outcome==='driving') {
    const input=motorwayInput(s,26)
    if(!checks) input.check=undefined
    inputs.push(input)
    s=stepMotorway(s,input)
    frames.push(s)
  }
  expect(s.outcome).toBe('finished')
  return {frames,inputs}
}

it('follows the nearest vehicles in the merging lane as one passes',()=>{
  const {frames,inputs}=drive()
  const early=motorwayGap(frames[0])
  expect(early.front?.index).toBe(0)
  expect(early.rear?.index).toBe(1)
  const alongside=frames.find(f=>motorwayGap(f).beside)!
  const gap=motorwayGap(alongside)
  expect(gap.front?.index).toBe(0)
  expect(gap.rear?.index).toBe(2)
  const guide=motorwayGuide(frames,'en',inputs)!
  expect(guide.describe(alongside).reading).toContain('Cars side by side')
  const merged=frames[frames.at(-1)!.mergedAt!]
  expect(motorwayGap(merged).front?.index).toBe(1)
  expect(motorwayGap(merged).rear?.index).toBe(2)
  expect(guide.describe(merged).reading).toContain('Exercise target · 2')
  expect(guide.describe(frames.at(-1)!).reading).not.toContain('Gap')
})

it('only calls a check missing once the driver crosses the lane boundary',()=>{
  const {frames,inputs}=drive(false)
  const first=frames.findIndex(f=>f.phase==='merging')
  const second=frames.findIndex(f=>f.phase==='leaving')
  for(const [length,count] of [[first,0],[first+1,2],[second,2],[second+1,4]]) {
    const guide=motorwayGuide(frames.slice(0,length),'fi',inputs)!
    expect(guide.checks).toHaveLength(count)
    expect(guide.checks.every(c=>c.status==='missing' && c.tick===undefined)).toBe(true)
  }
})

it('keeps the posted limit, the advance notification and the ramp in order across languages',()=>{
  const {frames,inputs}=drive()
  const tickAt=(z:number)=>frames.findIndex(f=>f.z<=z)
  const {changesAtZ,z}=winterMotorway.variableSign
  for(const lang of ['en','sv','fi'] as const) {
    const guide=motorwayGuide(frames,lang,inputs)!
    const limits=guide.observations.filter(m=>/^(ahead|limit)-/.test(m.key))
    expect(limits.map(m=>[m.key,m.tick])).toEqual([
      ['ahead-80',tickAt(changesAtZ)],['limit-80',tickAt(z)],['limit-60',tickAt(motorway.map.rampSignZ)],
    ])
    for(const {tick,label} of limits) {
      expect(guide.describe(frames[tick-1]).reading).not.toContain(label)
      expect(guide.describe(frames[tick]).reading).toContain(label)
    }
    const {tick,label}=limits[0]
    const menu=groupRoadMoments(guide.observations,[{tick,label:'gaze'}])
    expect(menu.labels.get(tick)).toBe('gaze · '+label)
    expect(guide.checks.map(c=>c.status)).toEqual(['valid','valid','valid','valid'])
  }
})
