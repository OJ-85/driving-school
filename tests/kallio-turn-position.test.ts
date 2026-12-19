import { expect, it } from 'vitest'
import { plannedKallioId, turnPositionText } from '../src/content/kallio-route-drive'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { newRecording } from '../src/sim/replay'
import { kallioDrivingHint } from '../src/view/driving-speech'
import { controllerDrive } from './kallio-controller'

const right={from:'1525997449',to:'1525997444'}
const left={...right,to:'edge-38026874-1-1'}
const approach=(offset:number)=>({laneOffsetAt:(along:number)=>along>55 && along<76 ? offset : 1.75})

it.each([[right,2.3],[left,1.3]] as const)('credits positioning towards the turning side on a two-way street',async(ends,offset)=>{
  const {state}=await controllerDrive(ends,approach(offset))
  expect(state).toMatchObject({outcome:'finished',turnPosition:{correct:1},events:[]})
  for (const language of ['fi','sv','en'] as const) {
    expect(assess(state,language).scores.some(s=>s.strength?.includes(turnPositionText[language].strength))).toBe(true)
  }
})

it.each([[right,'right',1.3,'Too far left'],[left,'left',2.3,'too far right']] as const)(
  'replays the approach position before a confirmed turn and preserves the previous grading',async(ends,side,offset,title)=>{
    const {state,frames}=await controllerDrive(ends,approach(offset))
    expect(state).toMatchObject({outcome:'finished',turnPosition:{correct:0},events:[
      {rule:'turnPosition',side,tick:1267,street:'Neljäs linja',right:expect.closeTo(offset,1),overlapsCentre:false},
    ]})
    const saved=assess(state)
    const report=translateSavedAssessment(saved,state,'en')
    expect(report.events[0]).toMatchObject({title:expect.stringContaining(title),section:'21 §',practiceId:plannedKallioId})
    expect(report.events[0].tip).toContain('12 m')
    expect(report.events[0].lawCheckedOn).toBe('2026-12-15')
    expect(report.events[0].tip).toContain(offset+' m')
    expect(translateSavedAssessment(saved,state,'sv').events[0].title).toContain('Fjärde Linjen')
    const record=packReplay({...newRecording(85,plannedKallioId),kallioRoute:ends,inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)})
    const {state:frame}=await playRecording(record,state.events[0].tick)
    if (frame.world!=='kallio') throw Error('Expected Kallio replay')
    expect(frame.events).toEqual([])
    expect(frame.turnPosition?.sample?.tick).toBe(frame.tick)
    expect(kallioDrivingHint(frame,'en')).toContain(turnPositionText.en[side])
    expect((await playRecording(record)).state).toEqual(state)
    const legacy=(await playRecording({...record,version:53})).state
    expect(legacy).toMatchObject({outcome:'finished',events:[]})
    expect(legacy).not.toHaveProperty('turnPosition')
  })

it('distinguishes a car straddling the centreline from one already driving in the opposing lane',async()=>{
  const overlap=await controllerDrive(right,approach(0.5))
  expect(overlap.state.events).toMatchObject([{rule:'turnPosition',overlapsCentre:true}])
  expect(assess(overlap.state,'en').events[0].title).toContain(turnPositionText.en.overlap)
  const opposing=await controllerDrive(right,approach(-1.7))
  expect(opposing.state.events).toMatchObject([{rule:'lane'}])
  expect(opposing.state.turnPosition?.correct).toBe(0)
})

it('grades the turn actually taken even if the driver was told to turn the other way',async()=>{
  const {frames}=await controllerDrive(right,approach(1.3))
  const record=packReplay({...newRecording(85,plannedKallioId),kallioRoute:left,inputs:frames.flatMap(f=>Array(6).fill(f))})
  const {state}=await playRecording(record,1489)
  expect(state).toMatchObject({events:[{rule:'turnPosition',side:'right'},{rule:'miss'}]})
})
