import { beforeAll, expect, it } from 'vitest'
import { kallioId, approachPoint, approachWidth, stopZone, streetPosition } from '../src/content/kallio-approach'
import { approachCrossingStripes } from '../src/content/kallio-crossings'
import { prepareCollisions } from '../src/sim/collisions'
import { neutral } from '../src/sim/vehicle'
import { assess } from '../src/learning/assessment'
import { driveScenario, playRecording } from '../src/sim/headless'
import { startKallio, stepKallio } from '../src/sim/kallio'
import { kallioDrivingHint, navigationSpeech } from '../src/view/driving-speech'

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
