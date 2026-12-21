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
  ['missing',{},undefined,'You turned right without signalling.'],
  ['late',{763:{signal:'right'}},763,'0.48 s before'],
  ['late',{792:{signal:'right'}},792,'as the turn began'],
  ['late',{820:{signal:'right'},829:{signal:'off'},830:{signal:'right'}},820,'0.47 s after'],
  ['late',{861:{signal:'right'}},861,'1.15 s after'],
  ['wrong',{700:{signal:'left'},810:{signal:'right'}},700,'You signalled left and turned right.'],
  ['wrong',{700:{signal:'right'},805:{signal:'left'},817:{signal:'right'}},805,'You signalled left and turned right.'],
  ['cancelled',{700:{signal:'right'},825:{signal:'off'},830:{signal:'right'}},825,'went off 0.55 s after'],
  ['cancelled',{700:{signal:'right'},858:{signal:'off'}},858,'went off 1.1 s after'],
  ['missing',{700:{signal:'right',hazardLights:true}},undefined,'You turned right without signalling.'],
] as const)('assesses a %s signal once on the street actually taken',(fault,actions,changedAt,tip) => {
  const end=reconstruct(drive('right',{690:{check:'mirror-right'},695:{check:'shoulder-right'},...actions})).at(-1)!
  if (end.world!=='free-drive') throw Error('Wrong world')
  expect(end.outcome).toBe('finished')
  const timing={started:792,side:'right',...(changedAt!==undefined && {changedAt})}
  expect(end.events).toStrictEqual([{tick:861,rule:'signal',street:'Torikatu',signalFault:fault,timing}])
  expect(assess(end,'en').events[0].tip).toContain(tip)
  for (const language of ['fi','sv','en'] as const) {
    const report=assess(end,language)
    expect(report.events[0]).toMatchObject({title:freeSignalText[language][fault]+' · Torikatu',section:'Tieliikennelaki 48 §'})
    expect(report.suggestion).toBe('koivula-signposted-koskela')
  }
})

it.each(['right','left'] as const)('credits an early %s signal and preserves the drive in a packed replay',async direction => {
  const record=drive(direction,{690:{check:direction==='left' ? 'mirror-left' : 'mirror-right'},695:{check:direction==='left' ? 'shoulder-left' : 'shoulder-right'},700:{signal:direction}})
  const end=reconstruct(record).at(-1)!
  if (end.world!=='free-drive') throw Error('Wrong world')
  expect(end.outcome).toBe('finished')
  expect(freeLanes[end.lane].to.id).toBe(direction==='right' ? 'east' : 'west')
  expect(end.signal).toBe('off')
  expect(end.events).toEqual([])
  expect(assess(end,'en').scores.some(s=>s.grade===5 && s.strength===freeSignalText.en.strength)).toBe(true)
  expect((await playRecording(packReplay(record))).state).toEqual(end)
})

it.each([
  ['right','mirror-right', 125,[]], ['left','mirror-left',-125,[]], ['left','mirror-center',-125,[]],
  ['right','mirror-center',125,['mirror']], ['left','mirror-right',-125,['mirror']],
  ['right','mirror-right',-125,['shoulder']], ['left','mirror-left',60,['shoulder']],
] as const)('checks observations on the actual %s exit after %s and a head turn of %i degrees', async (side,mirror,yaw,expected)=>{
  const record=drive(side,{690:{check:mirror},695:{head:{yaw,pitch:0}},700:{signal:side}})
  const frames=reconstruct(record)
  const end=frames.at(-1)!
  if (end.world!=='free-drive') throw Error('Wrong world')
  const faults=end.events.filter(e=>e.rule==='turnObservation')
  expect(faults.map(e=>e.missed)).toEqual(expected)
  expect(end.turnObservation?.demonstrated).toBe(!expected.length)
  if (faults.length) {
    const [fault]=faults, onset=frames[fault.tick]
    expect(fault).toMatchObject({street:'Torikatu',side,position:{x:onset.x,z:onset.z}})
    for (const language of ['fi','sv','en'] as const) {
      const report=assess(end,language)
      expect(report.events[0].title).toContain('Torikatu')
      expect(report.suggestion).toBe(side==='right' ? 'koivula-cycle-turn' : 'koivula-left-turn')
    }
  } else expect(assess(end,'en').scores.some(s=>s.grade===5 && s.strength?.includes('blind spot'))).toBe(true)
  expect((await playRecording(packReplay(record))).state).toEqual(end)
})

it('rejects checks from the wrong approach or during the bend and replays the earlier assessment',async()=>{
  const record=drive('right',{
    90:{check:'mirror-right'},100:{check:'shoulder-right'},700:{signal:'right'},
    792:{check:'mirror-right'},799:{check:'shoulder-right'},
  })
  const end=reconstruct(record).at(-1)!
  if (end.world!=='free-drive') throw Error('Wrong world')
  expect(end.events.map(e=>[e.tick,e.rule])).toEqual([[792,'turnObservation'],[792,'turnObservation']])
  const old=await playRecording(packReplay({...record,version:28}))
  expect(old.state).toMatchObject({world:'free-drive',events:[],x:end.x,z:end.z})
  expect(old.state).not.toHaveProperty('turnObservation')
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
