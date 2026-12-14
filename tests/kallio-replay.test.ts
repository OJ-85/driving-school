import { expect, it } from 'vitest'
import { plannedKallioId } from '../src/content/kallio-route-drive'
import { observationLog } from '../src/sim/observation'
import { newRecording, reconstruct } from '../src/sim/replay'
import { kallioReplayChecks } from '../src/view/kallio-replay'
import { approachRuler, kallioGuide } from '../src/view/kallio-guide'
import type { KallioState } from '../src/sim/kallio'
import { controllerDrive } from './kallio-controller'

const left={from:'1525997449',to:'edge-38026874-1-1'}
const twoRights={from:'edge-36732482-2-0',to:'edge-139217744-2-1'}

async function recording(ends:typeof left,options?:Parameters<typeof controllerDrive>[1]) {
  const {frames,state}=await controllerDrive(ends,options)
  const inputs=frames.flatMap(frame=>Array(6).fill(frame)).slice(0,state.tick)
  const record={...newRecording(85,plannedKallioId),kallioRoute:ends,inputs}
  return {record,frames:reconstruct(record) as KallioState[]}
}

it('makes a clean turn reviewable in order, even when a check and signal share a tick',async()=>{
  const {record,frames}=await recording(left,{observeAt:tick=>tick===1086 ? {check:'mirror-left'} : tick===1212 ? {check:'shoulder-left'} : {}})
  expect(frames.at(-1)).toMatchObject({outcome:'finished',events:[]})
  const gaze=observationLog(frames).map(({tick,gaze})=>({tick,label:gaze}))
  const checks=kallioReplayChecks(frames,record.inputs,gaze,'en')
  expect([...checks]).toEqual([
    [1087,'mirror-left'],[1213,'shoulder-left · Left indicator on'],[1267,'Approach position · 1.7 m right of the centreline'],
    [1365,'Left turn began · Neljäs linja'],[1512,'Entered · Neljäs linja'],[1585,'Indicator off'],
  ])
  expect(kallioReplayChecks(frames,record.inputs,[],'sv').get(1365)).toBe('Vänstersvängen började · Fjärde Linjen')
  expect(kallioReplayChecks(frames,record.inputs,[],'fi').get(1267)).toContain('1,7 m keskilinjan oikealla puolella')
  const guide=kallioGuide(frames,'en',record.inputs)!
  expect(guide.checks.map(m=>'tick' in m && m.tick)).toEqual([1087,1213,1213])
  expect(guide.timeline.map(m=>m.tick)).toEqual([1267,1365,1512])
  expect(guide.describe(frames[1267]).reading).toContain('1.7 m to the right of the centreline')
  expect(guide.describe(frames[1365]).reading).toContain('2.53 s before the turn')
  expect(approachRuler(frames[1266])).toBeUndefined()
  const [a,b]=approachRuler(frames[1267])!.offset.split(' L').map(s=>s.replace('M','').split(' ').map(Number))
  expect(Math.hypot(a[0]-b[0],a[1]-b[1])).toBeCloseTo(frames[1267].turnPosition!.sample!.right,8)
})

it('keeps both actual turns without inventing a missing indicator or a turn on a truncated approach',async()=>{
  const {record,frames}=await recording(twoRights,{signalAt:()=>undefined})
  const checks=kallioReplayChecks(frames,record.inputs,[],'en')
  expect([...checks.values()].filter(label=>label.includes('turn began'))).toEqual([
    'Right turn began · Neljäs linja','Right turn began · Siltasaarenkatu',
  ])
  expect([...checks.values()].some(label=>label.includes('indicator'))).toBe(false)
  expect(kallioReplayChecks(frames.slice(0,1000),record.inputs,[],'en').size).toBe(0)
  expect(kallioGuide(frames.slice(0,1000),'en',record.inputs)!.checks).toEqual([])
  expect(kallioGuide(frames,'en',record.inputs)!.checks.filter(m=>'missing' in m && m.key.startsWith('signal-'))).toHaveLength(2)
})

it('offers only the measurements present in older drives',async()=>{
  const {record}=await recording(left)
  const older=reconstruct({...record,version:53})
  const checks=kallioReplayChecks(older,record.inputs,[],'en')
  expect([...checks.keys()]).toEqual([1213,1365,1512,1585])
  const early=reconstruct({...record,version:48})
  const guide=kallioGuide(early,'sv',record.inputs)!
  expect(guide.checks).toHaveLength(1)
  expect(guide.checks[0].key).toContain('signal-')
  expect(guide.timeline.map(m=>m.tick)).toEqual([1365,1512])
  expect(kallioGuide(reconstruct({...record,version:47}),'en',record.inputs)).toBeUndefined()
})

it('distinguishes an accepted centre mirror from a late blind spot and a missing signal',async()=>{
  const {record,frames}=await recording(left,{signalAt:()=>undefined,observeAt:tick=>tick===1086?
    {check:'mirror-center'}:tick===1392?{head:{yaw:-125,pitch:0}}:{}})
  const guide=kallioGuide(frames,'en',record.inputs)!
  expect(guide.checks[0]).toMatchObject({tick:1087,view:'driver'})
  expect(guide.checks[0].label).toMatch(/mirror.*before turning/i)
  expect(guide.checks[1]).toMatchObject({tick:1393,view:'driver'})
  expect(guide.checks[1].label).toContain('Too late')
  expect(guide.checks[2]).toMatchObject({missing:'Missing'})
  expect(guide.describe(frames[1365]).message).toContain('after the turn began')
})
