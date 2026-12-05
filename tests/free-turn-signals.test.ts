import { beforeAll, expect, it } from 'vitest'
import { freeDriveId, freeLanes, freeSignalText } from '../src/content/free-driving'
import { assess } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording } from '../src/sim/headless'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

// Both runs start at the ordinary spawn and use the accelerator, wheel and stalk.
function drive(direction:'left'|'right'|'straight', actions:Readonly<Record<number,Partial<Input>>>) {
  const record=newRecording(85,freeDriveId)
  const right=direction==='right', start=right ? 776 : 833
  for (let tick=1;tick<=990;tick++) {
    const steer=direction!=='straight' && tick>=start && tick<start+83 ? (right ? 1 : -1) : 0
    record.inputs.push({...neutral,gas:tick<150 || tick%100<18,steer,...actions[tick]})
  }
  record.inputs.push({...neutral,cabin:'finish'})
  return record
}

it.each([
  ['missing',{}],
  ['late',{820:{signal:'right'}}],
  ['wrong',{700:{signal:'left'}}],
  ['cancelled',{700:{signal:'right'},825:{signal:'off'}}],
  ['cancelled',{700:{signal:'right'},858:{signal:'off'}}],
  ['missing',{700:{signal:'right',hazardLights:true}}],
] as const)('assesses a %s signal once on the street actually taken',(fault,actions) => {
  const end=reconstruct(drive('right',actions)).at(-1)!
  if (end.world!=='free-drive') throw Error('Wrong world')
  expect(end.outcome).toBe('finished')
  expect(end.events).toEqual([{tick:expect.any(Number),rule:'signal',street:'Torikatu',signalFault:fault}])
  for (const language of ['fi','sv','en'] as const) {
    const report=assess(end,language)
    expect(report.events[0]).toMatchObject({title:freeSignalText[language][fault]+' · Torikatu',section:'Tieliikennelaki 48 §'})
    expect(report.suggestion).toBe('koivula-signposted-koskela')
  }
})

it.each(['right','left'] as const)('credits an early %s signal and preserves the drive in a packed replay',async direction => {
  const record=drive(direction,{700:{signal:direction}})
  const end=reconstruct(record).at(-1)!
  if (end.world!=='free-drive') throw Error('Wrong world')
  expect(end.outcome).toBe('finished')
  expect(freeLanes[end.lane].to.id).toBe(direction==='right' ? 'east' : 'west')
  expect(end.signal).toBe('off')
  expect(end.events).toEqual([])
  expect(assess(end,'en').scores.some(s=>s.grade===5 && s.strength===freeSignalText.en.strength)).toBe(true)
  expect((await playRecording(packReplay(record))).state).toEqual(end)
})

it('only scores confirmed turns and keeps the original scores for old recordings',async () => {
  const correction=drive('straight',{})
  for (let tick=720;tick<756;tick++) correction.inputs[tick-1].steer=tick<738 ? 1 : -1
  const frames=reconstruct(correction)
  expect(frames.some(s=>s.world==='free-drive' && s.turnSignals?.turn)).toBe(true)
  const straight=frames.at(-1)!
  expect(assess(straight).events).toEqual([])
  expect(assess(straight).scores.some(s=>s.strength===freeSignalText.fi.strength)).toBe(false)
  const record=drive('right',{})
  for (const version of [21,22] as const) {
    const {state}=await playRecording(packReplay({...record,version}))
    expect(state).toMatchObject({world:'free-drive',events:[],outcome:'finished'})
    expect(state).not.toHaveProperty('turnSignals')
  }
})
