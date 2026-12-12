import { expect, it } from 'vitest'
import { plannedKallioId } from '../src/content/kallio-route-drive'
import { freeTurnObservationText } from '../src/content/free-driving'
import { assess } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { newRecording } from '../src/sim/replay'
import type { Input } from '../src/sim/vehicle'
import { controllerDrive } from './kallio-controller'

const right={from:'1525997449',to:'1525997444'},left={...right,to:'edge-38026874-1-1'}
const twoRights={from:'edge-36732482-2-0',to:'edge-139217744-2-1'}
const head=(yaw:number)=>({head:{yaw,pitch:0}})
const at=(schedule:Record<number,Pick<Input,'check'|'head'>>)=>(tick:number)=>schedule[tick] ?? {}

it.each([
  [right,at({1086:{check:'mirror-right'},1188:head(125)}),[]],
  [left,at({1086:{check:'mirror-center'},1188:head(-125)}),[]],
  [right,at({1086:{check:'mirror-center'},1188:head(125)}),['mirror']],
  [left,at({1086:{check:'mirror-right'},1188:head(65)}),['mirror','shoulder']],
  [right,at({0:{check:'mirror-right'},6:head(125)}),['mirror','shoulder']],
] as const)('uses the mirror and shoulder observations made on the actual approach',async(ends,observeAt,missed)=>{
  const {state}=await controllerDrive(ends,{observeAt})
  const faults=state.events.filter(e=>e.rule==='turnObservation')
  expect(faults.map(e=>e.missed)).toEqual(missed)
  expect(state.turnObservation?.correct).toBe(missed.length ? 0 : 1)
  for (const language of ['fi','sv','en'] as const) {
    const report=assess(state,language)
    if (!missed.length) expect(report.scores).toContainEqual(expect.objectContaining({grade:5,strength:freeTurnObservationText[language].strength}))
    else for (const e of report.events) {
      expect(e.title).toContain(language==='sv' ? 'Fjärde Linjen' : 'Neljäs linja')
      expect(e.practiceId).toBe(plannedKallioId)
    }
  }
})

it('reopens the beginning of steering, measures a late shoulder check and preserves version 48 feedback',async()=>{
  const {state,frames}=await controllerDrive(right,{observeAt:at({1086:{check:'mirror-right'},1392:head(125)}),signalAt:()=>undefined})
  expect(state.events).toMatchObject([
    {tick:1383,rule:'turnObservation',missed:'shoulder',checkedAt:1393,side:'right',street:'Neljäs linja'},
    {tick:1470,rule:'signal',signalFault:'missing'},
  ])
  expect(assess(state,'en').events[0].tip).toContain('0.17 s after the turn began')
  const record={...newRecording(85,plannedKallioId),kallioRoute:right,inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)}
  const event=state.events[0]
  if (event.rule!=='turnObservation') throw Error('Expected observation evidence')
  const saved=packReplay(record),onset=(await playRecording(saved,event.tick)).state
  expect(onset).toMatchObject({...event.position,tick:1383,gaze:'forward'})
  expect((await playRecording(saved,1393)).state).toMatchObject({gaze:'shoulder-right'})
  expect((await playRecording(saved)).state).toEqual(state)
  const old=(await playRecording(packReplay({...record,version:48}))).state
  expect(old).toMatchObject({events:[state.events[1]],tick:state.tick,outcome:'finished'})
  expect(old).not.toHaveProperty('turnObservation')
})

it('does not carry checks between two right turns or score an exit that was only on the itinerary',async()=>{
  const firstOnly=await controllerDrive(twoRights,{observeAt:at({468:{check:'mirror-right'},570:head(125)})})
  expect(firstOnly.state.turnObservation?.correct).toBe(1)
  expect(firstOnly.state.events).toMatchObject([
    {tick:1832,rule:'turnObservation',street:'Siltasaarenkatu',missed:'mirror'},
    {tick:1832,rule:'turnObservation',street:'Siltasaarenkatu',missed:'shoulder'},
  ])
  const {state,frames}=await controllerDrive(right,{observeAt:at({1086:{check:'mirror-left'},1188:head(-125)})})
  const record={...newRecording(85,plannedKallioId),kallioRoute:{...right,to:'edge-139217744-2-1'},
    inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)}
  const other=(await playRecording(packReplay(record),1489)).state
  expect(other).toMatchObject({outcome:'off-route',events:[
    {tick:1383,rule:'turnObservation',side:'right',street:'Neljäs linja',missed:'mirror'},
    {tick:1383,rule:'turnObservation',side:'right',street:'Neljäs linja',missed:'shoulder'},{tick:1489,rule:'miss'},
  ]})
})
