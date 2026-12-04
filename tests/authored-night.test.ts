import { expect,it } from 'vitest'
import { nightDraft,nightFieldLimits } from '../src/content/authored-night'
import { readAuthoredScenario } from '../src/content/authored-scenario'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { nightRoad } from '../src/sim/night-road'
import { advanceSession,authoredRecording,needsCollisionEngine,reconstruct,startRecording } from '../src/sim/replay'
import { HZ,neutral } from '../src/sim/vehicle'

it('uses the authored positions and speeds for the night meeting, sighting and replay', async () => {
  const draft = {...nightDraft('meeting'),carKmh:36,oncomingDistanceM:90,oncomingKmh:36,walkerDistanceM:95,walkerSpeed:2}
  const record = authoredRecording(readAuthoredScenario(JSON.parse(JSON.stringify(draft))))
  expect(needsCollisionEngine(record.version)).toBe(false)
  record.inputs = Array.from({length:300},(_,i)=>({...neutral,gas:true,spotHazard:true,highBeam:i<60 || i>=270}))
  const frames = reconstruct(record)
  const start = frames[0], oneSecond = frames[HZ]
  if (start.world!=='night-road' || oneSecond.world!=='night-road') throw Error('Expected Metsätie')
  expect(start).toMatchObject({speed:10,oncomingZ:start.z-90,walkerZ:start.z-95})
  expect(oneSecond.oncomingZ-start.oncomingZ).toBe(10)
  expect(oneSecond.walkerZ-start.walkerZ).toBe(2)
  expect(oneSecond.events.map(e=>e.rule)).toEqual(['glare'])
  expect(oneSecond.spottedTick).toBeGreaterThan(0)
  expect((await playRecording(JSON.parse(JSON.stringify(packReplay(record))),HZ)).state).toEqual(oneSecond)
})

it.each(['moose','deer','reindeer'] as const)('starts the authored %s on approach and replays its exact crossing', async template => {
  const record = authoredRecording(readAuthoredScenario({...nightDraft(template),carKmh:0,animalDistanceM:60,triggerDistanceM:28,animalSpeed:2}))
  let frame = startRecording(record)
  while (frame.world==='night-road' && frame.outcome==='driving') {
    const waiting = frame.tick<9*HZ || (frame.animal!.startedAt!==null && frame.animal!.clearedAt===null)
    const input = {...neutral,brake:waiting,gas:!waiting,spotHazard:true}
    record.inputs.push(input)
    frame = advanceSession(frame,input,record.version)
  }
  expect(frame).toMatchObject({world:'night-road',outcome:'finished',events:[]})
  const frames = reconstruct(record).filter(f=>f.world==='night-road')
  const animal = frames[0].animal!
  expect(animal.z).toBe(frames[0].z-60)
  expect(frames[9*HZ].animal!.startedAt).toBeNull()
  const tick = frames.at(-1)!.animal!.startedAt!
  expect(frames[tick-1].z-animal.z).toBeGreaterThan(28)
  expect(frames[tick].z-animal.z).toBeLessThanOrEqual(28)
  const direction = Math.sign(nightRoad.scenarios[template].animal.endX-animal.x)
  expect(frames[tick+HZ-1].animal!.x).toBeCloseTo(animal.x+direction*2)
  const packed = JSON.parse(JSON.stringify(packReplay(record)))
  expect((await playRecording(packed,tick)).state).toEqual(frames[tick])
  expect((await playRecording(packed)).state).toEqual(frame)
})

it('validates imported night encounters and rejects inconsistent replay headers',()=>{
  const meeting=nightDraft('meeting'), animal=nightDraft('moose')
  for (const [field,[min,max]] of Object.entries(nightFieldLimits)) {
    const draft = field in meeting ? meeting : animal
    for (const value of [min-.1,max+.1,'3',NaN]) expect(()=>readAuthoredScenario({...draft,[field]:value})).toThrow()
  }
  for (const patch of [{template:'constructor'},{carKmh:44},{walkerSpeed:0}])
    expect(()=>readAuthoredScenario({...meeting,...patch})).toThrow()
  const record=authoredRecording(meeting)
  for (const patch of [{version:11},{scenarioId:nightRoad.scenarios.deer.id},{seed:0},{authored:undefined},{entryKmh:30}])
    expect(()=>startRecording({...record,...patch})).toThrow()
})
