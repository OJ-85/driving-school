import { beforeAll, expect, it } from 'vitest'
import { kallioId, approachPoint, approachWidth, stopZone, streetPosition } from '../src/content/kallio-approach'
import { approachCrossingStripes, kallioWalkerPoint, kallioYieldId, kallioYieldText } from '../src/content/kallio-crossings'
import { debugTraffic } from '../src/view/debug-traffic'
import { prepareCollisions } from '../src/sim/collisions'
import { neutral } from '../src/sim/vehicle'
import { assess } from '../src/learning/assessment'
import { driveScenario, playRecording } from '../src/sim/headless'
import { startKallio, stepKallio } from '../src/sim/kallio'
import { kallioDrivingHint, navigationSpeech } from '../src/view/driving-speech'
import { unpackReplay } from '../src/learning/history'
import { reconstruct } from '../src/sim/replay'
import { kallioGuide } from '../src/view/kallio-guide'
import type { KallioState } from '../src/sim/kallio'

beforeAll(prepareCollisions)
it('paints the mapped church crossing across both lanes and clear of the stopping bay',()=>{
  expect(approachCrossingStripes).toHaveLength(8)
  const positions=approachCrossingStripes.map(streetPosition)
  expect(Math.min(...positions.map(p=>p.right))).toBeLessThan(-2.8)
  expect(Math.max(...positions.map(p=>p.right))).toBeGreaterThan(2.8)
  for (const [i,stripe] of approachCrossingStripes.entries()) {
    const p=positions[i]
    expect(Math.abs(p.right)+stripe.width/2).toBeLessThan(approachWidth/2)
    expect(p.at-stripe.length/2).toBeGreaterThan(8)
    expect(p.at+stripe.length/2).toBeLessThan(stopZone.start)
    expect(Math.abs(Math.cos(p.heading-stripe.heading))).toBeGreaterThan(0.95)
  }
})
it('gives directions from the current pose and asks for a stop only when the whole car fits',()=>{
  const start = startKallio()
  const at = (along:number,right=1.75)=>({...start,...approachPoint(along,right),along})
  expect(kallioDrivingHint(start,'en')).toBe('Follow Itäinen Papinkatu to the church. Stay in the right lane. · To the bay 48 m')
  expect(navigationSpeech(at(stopZone.start-25.1),'sv')?.recording).toBe('kallio/church-approach')
  for (const pose of [at(stopZone.start-25),at(stopZone.start+1),at(stopZone.end-1),at(62,-1.75),{...at(62),heading:at(62).heading+Math.PI}]) {
    expect(navigationSpeech(pose,'sv')).toEqual({recording:'kallio/church-bay',text:'Sakta ner och kör helt in i den gröna rutan.'})
  }
  expect(navigationSpeech(at(62),'fi')).toEqual({recording:'kallio/church-stop',text:'Pysäytä auto tähän.'})
  const finish = stepKallio(at(62),neutral)
  expect(navigationSpeech(finish,'en')).toBeUndefined()
  expect(kallioDrivingHint(finish,'en')).toBe('You stopped in the bay')
})
it('drives the imported bend, coasts below 30 and stops fully inside the marked lane',async()=>{
  const {report,replay}=await driveScenario(kallioId,85,900,s=>{
    if (s.world!=='kallio') throw Error('Wrong world')
    return {...neutral,gas:s.tick<220,brake:s.along>=60}
  },true)
  expect(report.state).toMatchObject({outcome:'finished',tick:632,speed:0,events:[]})
  const record=unpackReplay(replay!),frames=reconstruct(record) as KallioState[]
  const guide=kallioGuide(frames,'en',record.inputs)!
  expect(guide.timeline.map(m=>m.key)).toEqual(['destination','bay-inside','bay-brake','bay-stop'])
  expect(guide.timeline.find(m=>m.key==='bay-stop')?.tick).toBe(632)
  expect(guide.timeline.find(m=>m.key==='bay-brake')?.tick).toBe(record.inputs.findIndex(i=>i.brake)+1)
  expect(guide.describe(frames[632]).reading).toMatch(/Behind .* · Ahead .*\nLeft .* · Right /)
  expect(kallioGuide(frames.slice(0,632),'fi',record.inputs)!.timeline.some(m=>m.key==='bay-stop')).toBe(false)
  expect(assess(report.state,'en').scores[0]).toMatchObject({grade:5,strength:'You stopped in the bay'})
  expect((await playRecording(replay)).state).toEqual(report.state)
})
it('detects kerb contact at the car body, reproduces its exact frame and grades it',async()=>{
  const {report,replay}=await driveScenario(kallioId,85,200,()=>({...neutral,gas:true,steer:1}),true)
  expect(report.state).toMatchObject({outcome:'collision',tick:85,eventTick:85})
  expect((await playRecording(replay,84)).state.outcome).toBe('driving')
  expect((await playRecording(replay,85)).state).toEqual(report.state)
  expect(assess(report.state,'sv').events[0]).toMatchObject({tick:85,title:'Kontakt med kantstenen'})
})
it('requires the whole car in the right lane and distinguishes speeding from passing the bay',()=>{
  const start = startKallio()
  for (const [at,right] of [[stopZone.start,1.75],[stopZone.start+5,-1.75],[stopZone.end,1.75]]) {
    expect(stepKallio({...start,...approachPoint(at,right)},neutral).outcome).toBe('driving')
  }
  let state=start
  while (state.outcome==='driving') state=stepKallio(state,{...neutral,gas:true})
  expect(state.outcome).toBe('off-route')
  expect(state.events.map(e=>e.rule)).toEqual(['speed','miss'])
})

it('explains which part of the car missed the bay, including the heading on a slant',()=>{
  const start=startKallio()
  for(const [along,right,turn,label] of [
    [56,1.75,0,'Still outside the bay'],[68,1.75,0,'Beyond the bay'],
    [62,.6,0,'Outside the lane'],[62,1.75,.52,'Car angled across the lane'],
  ] as const) {
    const pose=approachPoint(along,right)
    const frame={...start,...pose,along,heading:pose.heading+turn,tick:1}
    const guide=kallioGuide([{...start,speed:1},frame],'en',[neutral])!
    expect(guide.describe(frame).reading).toContain(label)
    expect(guide.timeline.map(m=>m.key)).toEqual(['destination','outside-1'])
    expect(stepKallio(frame,neutral).outcome).not.toBe('finished')
  }
})

it('waits for the pedestrian, drives through the mapped crossing and earns credit in the stopping bay',async()=>{
  let stoppedBeforeCrossing=false
  const {report,replay}=await driveScenario(kallioYieldId,85,1600,s=>{
    if (s.world!=='kallio' || !s.walker) throw Error('Missing Kallio pedestrian')
    const wait=s.walker.started && s.walker.x>0 && s.along>=36
    if (wait && s.speed===0 && s.along<44) stoppedBeforeCrossing=true
    return {...neutral,gas:s.along<60 && s.speed<6 && !wait,brake:wait || s.along>=60}
  },true)
  expect(stoppedBeforeCrossing).toBe(true)
  const record=unpackReplay(replay!)
  const guide=kallioGuide(reconstruct(record),'sv',record.inputs)!
  const keys=guide.timeline.map(m=>m.key)
  expect(keys).toEqual(expect.arrayContaining(['walk-315726910','clear-315726910','crossing-brake-315726910','bay-brake','bay-stop']))
  expect(keys.some(key=>key.startsWith('outside-'))).toBe(false)
  expect(keys.indexOf('bay-brake')).toBeGreaterThan(keys.indexOf('crossing-brake-315726910'))
  expect(report.state).toMatchObject({outcome:'finished',speed:0,walker:{yielded:true},events:[]})
  expect(assess(report.state,'en').scores).toContainEqual(expect.objectContaining({grade:5,strength:kallioYieldText.en.strength}))
  expect((await playRecording(replay)).state).toEqual(report.state)
  const waiting=(await playRecording(replay,430)).state
  if (waiting.world!=='kallio' || !waiting.walker) throw Error('Missing replay pedestrian')
  expect(debugTraffic(waiting)[0]).toMatchObject({action:'Ylittää suojatietä',position:kallioWalkerPoint(waiting.walker.x)})
  expect(navigationSpeech(waiting,'sv')).toMatchObject({recording:'kallio/church-yield',text:kallioYieldText.sv.cue})
})

it('distinguishes obstructing the crossing from a pedestrian collision and restores the impact frame',async()=>{
  const {report,replay}=await driveScenario(kallioYieldId,85,750,s=>({...neutral,gas:s.tick<220}),true)
  expect(report.state).toMatchObject({outcome:'collision',tick:426,eventTick:426,events:[{tick:421,rule:'yield'},{tick:426,rule:'contact'}]})
  const marked=assess(report.state,'en')
  expect(marked.events[1]).toMatchObject({severity:'vaaratilanne',section:'27 §, 1 mom.',practiceId:kallioYieldId})
  expect(marked.suggestion).toBe(kallioYieldId)
  expect((await playRecording(replay,425)).state.outcome).toBe('driving')
  expect((await playRecording(replay,426)).state).toEqual(report.state)
})

it('lets the pedestrian cross when the learner stops early and stays outside the approach trigger',async()=>{
  let waited=false
  const {report}=await driveScenario(kallioYieldId,85,1800,s=>{
    if (s.world!=='kallio' || !s.walker) throw Error('Missing Kallio pedestrian')
    const hold=s.along>=19 && s.walker.x>0
    if (hold && s.speed===0 && s.walker.x<2 && s.along<26) waited=true
    return {...neutral,gas:!hold && s.along<60 && s.speed<6,brake:hold || s.along>=60}
  },false)
  expect(waited).toBe(true)
  expect(report.state).toMatchObject({outcome:'finished',walker:{yielded:true},events:[]})
})

it('records the clearance and speed of a near miss on the walking line',async()=>{
  const {report,replay}=await driveScenario(kallioYieldId,85,510,s=>({...neutral,
    gas:s.tick<220 || s.tick>=356,brake:s.tick>=315 && s.tick<356}),true)
  expect(report.state).toMatchObject({outcome:'driving',events:[{tick:497,rule:'nearMiss',closePass:{gap:expect.closeTo(0.108,2),speedKmh:expect.closeTo(22.84,1)}}]})
  const record=unpackReplay(replay!)
  const guide=kallioGuide(reconstruct(record),'en',record.inputs)!
  expect(guide.timeline.find(m=>m.key.startsWith('closest-'))).toMatchObject({tick:496,label:expect.stringContaining('11 cm')})
  expect(assess(report.state).events[0]).toMatchObject({practiceId:kallioYieldId,severity:'vaaratilanne'})
  expect((await playRecording(replay)).state).toEqual(report.state)
})
