import { expect, it } from 'vitest'
import { plannedKallioId } from '../src/content/kallio-route-drive'
import { freeSignalText } from '../src/content/free-driving'
import { assess } from '../src/learning/assessment'
import { retryTurnStart } from '../src/learning/turn-retry'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { newRecording, reconstruct, retryBeforeEvent } from '../src/sim/replay'
import { kallioGuide } from '../src/view/kallio-guide'
import type { Input, Signal } from '../src/sim/vehicle'
import { controllerDrive } from './kallio-controller'

const route={from:'1525997449',to:'1525997444'}
function recording(frames:Input[],ticks:number,ends=route) {
  return {...newRecording(85,plannedKallioId),kallioRoute:ends,inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,ticks)}
}

it.each([
  ['missing',{},undefined],
  ['wrong',{1374:'left'},undefined],
  ['late',{1374:'right'},8],
  ['late',{1392:'right'},-10],
  ['cancelled',{1212:'right',1404:'off'},undefined],
] as const)('assesses %s signals on the completed turn and reopens its recorded evidence',async(fault,changes,lead)=>{
  const inputs:Readonly<Record<number,Signal>>=changes
  const {state,frames}=await controllerDrive(route,{signalAt:tick=>inputs[tick]})
  const event=state.events[0]
  expect(state).toMatchObject({outcome:'finished',tick:1799,turnSignals:{correct:0}})
  expect(state.events).toHaveLength(1)
  expect(event).toMatchObject({rule:'signal',signalFault:fault,side:'right',started:1383,tick:1470,junction:'1525997431',street:'Neljäs linja'})
  if (event.rule!=='signal') throw Error('Expected a turn-signal event')
  expect(event.signalLeadTicks).toBe(lead)
  for (const language of ['fi','sv','en'] as const) {
    const report=assess(state,language), street=language==='sv' ? 'Fjärde Linjen' : 'Neljäs linja'
    expect(report.events[0]).toMatchObject({title:freeSignalText[language][fault]+' · '+street,section:'Tieliikennelaki 48 §',practiceId:plannedKallioId})
    expect(report.events[0].lawCheckedOn).toBe('2026-12-19')
    if (lead!==undefined) expect(report.events[0].tip).toContain((Math.abs(lead)/60).toLocaleString(language,{maximumFractionDigits:2})+' s')
  }
  const record=recording(frames,state.tick)
  const [entry]=assess(state,'sv').events
  const start=retryTurnStart(record,state,entry,'sv')
  expect(start).toBe(1383)
  expect(retryBeforeEvent(record,start!).state.tick).toBe(1143)
  const guide=kallioGuide(reconstruct(record),'en',record.inputs)!
  const signal=guide.checks.find(m=>m.key==='signal-'+event.started)!
  if(fault==='missing') expect(signal).toMatchObject({missing:'Missing'})
  else {
    expect(signal).toMatchObject({view:'driver',tick:lead===undefined?fault==='wrong'?1375:1213:event.started-lead})
    expect(signal.label).toContain({late:'Too late',wrong:'Wrong direction',cancelled:'Cancelled during turn'}[fault])
  }
  const saved=packReplay(record)
  expect((await playRecording(saved,event.tick-1)).state).toMatchObject({events:[]})
  expect((await playRecording(saved,event.tick)).state).toMatchObject({events:[event]})
  expect((await playRecording(saved)).state).toEqual(state)
})

it('recognizes the street actually taken and preserves a version 47 drive without signal assessment',async()=>{
  const {state,frames}=await controllerDrive(route,{signalAt:()=>undefined})
  const old=packReplay({...recording(frames,state.tick),version:47})
  const previous=(await playRecording(old)).state
  expect(previous).toMatchObject({outcome:'finished',tick:1799,events:[]})
  expect(previous).not.toHaveProperty('turnSignals')
  const other={from:route.from,to:'edge-139217744-2-1'} // The navigation asks for a left onto Siltasaarenkatu.
  const diverged=(await playRecording(packReplay(recording(frames,state.tick,other)),1489)).state
  expect(diverged).toMatchObject({outcome:'off-route',events:[
    {tick:1470,rule:'signal',side:'right',street:'Neljäs linja'}, {tick:1489,rule:'miss'},
  ]})
})

it('uses the working indicators and does not count the hazard lights as a directional signal',async()=>{
  const {state,frames}=await controllerDrive(route)
  expect(state).toMatchObject({outcome:'finished',signal:'off',turnSignals:{correct:1},events:[]})
  expect(assess(state,'en').scores.some(s=>s.grade===5 && s.strength?.includes(freeSignalText.en.strength))).toBe(true)
  const record=recording(frames,state.tick)
  record.inputs[1212]={...record.inputs[1212],hazardLights:true}
  const masked=(await playRecording(packReplay(record))).state
  expect(masked).toMatchObject({events:[{rule:'signal',signalFault:'missing'}]})
})
