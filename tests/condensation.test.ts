import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { fullMist, viewObscured } from '../src/sim/condensation'
import { startCrossing, stepCrossing } from '../src/sim/crossing'
import { newRecording, reconstruct } from '../src/sim/replay'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'
import { neutral } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it('opens a cold cabin at rest and preserves the existing snowfall lesson', () => {
  expect(startCrossing('coldStart',85)).toMatchObject({speed:0,glass:{moisture:fullMist,blower:false}})
  expect(startCrossing('snowfall',85)).not.toHaveProperty('glass')
})

it('assesses driving with obscured windows, including after switching off the blower', () => {
  const initial = startCrossing('coldStart',85)
  let early = initial
  for (let i=0;i<60;i++) early=stepCrossing(early,{...neutral,gas:true,demister:true})
  expect(early.events).toEqual([{tick:early.eventTick,rule:'mist'}])
  let ready = initial
  while (viewObscured(ready.glass!)) ready=stepCrossing(ready,{...neutral,demister:true})
  ready=stepCrossing(ready,{...neutral,gas:true})
  expect(ready.events).toEqual([])
  while (ready.outcome==='driving') ready=stepCrossing(ready,{...neutral,gas:ready.speed*3.6<28})
  expect(ready).toMatchObject({outcome:'finished',events:[]})
  let remisted = initial
  for (let i=0;i<400;i++) remisted=stepCrossing(remisted,{...neutral,demister:true})
  expect(remisted.glass!.moisture).toBe(0)
  for (let i=0;i<400;i++) remisted=stepCrossing(remisted,{...neutral,demister:false})
  expect(viewObscured(remisted.glass!)).toBe(true)
  expect(remisted.events).toEqual([])
  for (let i=0;i<20;i++) remisted=stepCrossing(remisted,{...neutral,gas:true})
  expect(remisted.events[0].rule).toBe('mist')
})

it('reconstructs clearing and misting at the original ticks from a packed drive', async () => {
  const record = newRecording(85,'koivula-pedestrian-cold-start')
  record.inputs = Array.from({length:260},(_,i)=>i === 10 || i === 180 ? {...neutral,demister:i===10} : neutral)
  const frames = reconstruct(record)
  for (const tick of [260,180,181,11,0]) {
    expect((await playRecording(packReplay(record),tick)).state).toEqual(frames[tick])
  }
  expect(frames[180]).toMatchObject({glass:{moisture:fullMist-170*3,blower:true}})
  expect(frames[260]).toMatchObject({glass:{moisture:fullMist-170*3+80,blower:false}})
})
