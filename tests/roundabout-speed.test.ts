import {beforeAll,expect,it} from 'vitest'
import {roundaboutDraft} from '../src/content/authored-scenario'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {authoredRecording,newRecording,reconstruct,retryBeforeEvent,startRecording,type Recording} from '../src/sim/replay'
import {roundaboutStreet,startRoundabout,stepRoundabout,type RoundaboutState} from '../src/sim/roundabout'
import {roundabout,roundaboutSteering} from '../src/sim/roundabout-road'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {roundaboutGuide} from '../src/view/roundabout-guide'

beforeAll(prepareCollisions)

it('accepts 30 exactly and identifies a small excess on the approach before rounding',()=>{
  const coast=(excess:number)=>stepRoundabout({...startRoundabout(85),speed:30/3.6+0.45/HZ+excess},neutral)
  const exact=coast(0)
  expect(exact.speed).toBe(30/3.6)
  expect(exact.events).toEqual([])
  const above=coast(.001)
  expect(roundaboutStreet(above)).toMatchObject({name:'Koivukatu',limit:30})
  expect(above.events).toEqual([{tick:1,rule:'speed',limit:30,speedKmh:above.speed*3.6}])
  expect(roundaboutGuide([above],'en')!.describe(above).reading).toContain('> 30 km/h')
})

const prompt={first:'approach',standard:'past-first',third:'past-second'} as const
function finish(route:keyof typeof prompt,record:Recording,start:RoundaboutState,cap:number) {
  let s=start
  while(s.outcome==='driving') {
    const input:Input={...neutral,brake:s.tick<400,gas:s.tick>=400 && s.speed*3.6<cap,steer:roundaboutSteering(s)}
    if(s.phase===prompt[route] && s.signal==='off') input.signal='right'
    record.inputs.push(input)
    s=stepRoundabout(s,input,record.version)
  }
  expect(s.outcome).toBe('finished')
  return s
}

it.each(['first','standard','third'] as const)('grades the %s exit once, with a correctable replay and the live limit',route=>{
  const record=newRecording(85,roundabout.scenarios[route].id)
  const end=finish(route,record,startRecording(record) as RoundaboutState,Infinity)
  const frames=reconstruct(unpackReplay(packReplay(record))) as RoundaboutState[]
  expect(frames.at(-1)).toEqual(end)
  const tick=frames.findIndex(f=>f.speed>30/3.6)
  expect(roundaboutStreet(frames[tick]).name).toBe('Puistoympyrä')
  expect(end.events).toEqual([{tick,rule:'speed',speedKmh:frames[tick].speed*3.6,limit:30}])
  expect(end.eventTick).toBe(tick)
  const original=assess(end)
  expect(original.weakest).toMatchObject({grade:3,practiceId:record.scenarioId})
  expect(original.events[0].lawCheckedOn).toBeTruthy()
  for(const lang of ['fi','sv','en'] as const) {
    const guide=roundaboutGuide(frames,lang)!
    const event=translateSavedAssessment(original,end,lang).events[0]
    expect(guide.timeline.filter(m=>m.key==='speed')).toEqual([expect.objectContaining({tick})])
    expect(guide.describe(frames[tick]).message).toContain(event.tip)
    expect(guide.describe(end).reading).toContain(route==='standard' ? 'Puistotie 30 km/h' : 'Lehmustie 40 km/h')
  }
  const retry=retryBeforeEvent(record,tick)
  const fixed=finish(route,retry.record,retry.state as RoundaboutState,27)
  expect(fixed.events).toEqual([])
  expect(reconstruct(retry.record).at(-1)).toEqual(fixed)
  const legacy=reconstruct(unpackReplay(packReplay({...record,version:38}))).at(-1)
  expect(legacy).toMatchObject({events:[],tick:end.tick,speed:end.speed,x:end.x,z:end.z})
})

it('changes the limit when the front reaches Lehmustie while the centre is still in the ring',()=>{
  const drive=(x:number)=>stepRoundabout({...startRoundabout(85,roundabout.scenarios.first),
    x,z:2,heading:Math.PI/2,speed:9,phase:'exit',signal:'right'},neutral)
  const inside=drive(roundabout.map.flareStart-2.5),outside=drive(roundabout.map.flareStart-2.3)
  expect(inside.events).toContainEqual(expect.objectContaining({rule:'speed',limit:30}))
  expect(outside.x).toBeLessThan(roundabout.map.flareStart)
  expect(outside.speed).toBeGreaterThan(30/3.6)
  expect(roundaboutStreet(outside)).toMatchObject({name:'Lehmustie',limit:40})
  expect(outside.events).toEqual([])
})

it('preserves the two-lane speed cap, including at the inner lane',()=>{
  const s=startRoundabout(85,roundabout.scenarios.twoLane)
  expect(roundaboutStreet(s)).toMatchObject({name:'Asemanaukio',limit:30})
  const next=stepRoundabout({...s,speed:30/3.6,pedal:1},{...neutral,gas:true})
  expect(next.speed).toBe(30/3.6)
  expect(next.events).toEqual([])
})

it('checks edited and stock headers separately and keeps historical traffic and outcomes intact',()=>{
  const stock=newRecording(85,roundabout.scenarios.standard.id)
  const editor=authoredRecording({...roundaboutDraft('standard'),entryGapM:0})
  expect([stock.version,editor.version]).toEqual([74,75])
  const end=finish('standard',editor,startRecording(editor) as RoundaboutState,Infinity)
  expect(end.events.map(e=>e.rule)).toEqual(['speed'])
  expect(reconstruct(unpackReplay(packReplay(editor))).at(-1)).toEqual(end)
  const old=reconstruct(unpackReplay(packReplay({...editor,version:39}))).at(-1)
  expect(old).toMatchObject({events:[],tick:end.tick,trafficDistance:end.trafficDistance,outcome:end.outcome})
  for(const change of [{version:75},{scenarioId:'koivula-left-turn'},{trafficDensity:'busy'},{entryKmh:30},{authored:editor.authored}]) {
    expect(()=>startRecording({...stock,...change} as Recording)).toThrow()
  }
  expect(()=>startRecording({...editor,version:74})).toThrow()
})
