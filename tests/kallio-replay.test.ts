import { expect, it } from 'vitest'
import { plannedKallioId } from '../src/content/kallio-route-drive'
import { observationLog } from '../src/sim/observation'
import { newRecording, reconstruct } from '../src/sim/replay'
import { kallioReplayChecks } from '../src/view/kallio-replay'
import { controllerDrive } from './kallio-controller'

const left={from:'1525997449',to:'edge-38026874-1-1'}
const twoRights={from:'edge-36732482-2-0',to:'edge-139217744-2-1'}

async function recording(ends:typeof left,options?:Parameters<typeof controllerDrive>[1]) {
  const {frames,state}=await controllerDrive(ends,options)
  const inputs=frames.flatMap(frame=>Array(6).fill(frame)).slice(0,state.tick)
  const record={...newRecording(85,plannedKallioId),kallioRoute:ends,inputs}
  return {record,frames:reconstruct(record)}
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
})

it('keeps both actual turns without inventing a missing indicator or a turn on a truncated approach',async()=>{
  const {record,frames}=await recording(twoRights,{signalAt:()=>undefined})
  const checks=kallioReplayChecks(frames,record.inputs,[],'en')
  expect([...checks.values()].filter(label=>label.includes('turn began'))).toEqual([
    'Right turn began · Neljäs linja','Right turn began · Siltasaarenkatu',
  ])
  expect([...checks.values()].some(label=>label.includes('indicator'))).toBe(false)
  expect(kallioReplayChecks(frames.slice(0,1000),record.inputs,[],'en').size).toBe(0)
})

it('offers only the measurements present in older drives',async()=>{
  const {record}=await recording(left)
  const older=reconstruct({...record,version:53})
  const checks=kallioReplayChecks(older,record.inputs,[],'en')
  expect([...checks.keys()]).toEqual([1213,1365,1512,1585])
})
