import {beforeAll,expect,it} from 'vitest'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {advanceSession,newRecording,reconstruct,startRecording,type Session} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {cycleTurnGuide} from '../src/view/cycle-turn-guide'
import {leftTurnGuide} from '../src/view/left-turn-guide'
import {turnCue} from '../src/view/exercises'

beforeAll(prepareCollisions)

function drive(left:boolean) {
  const record=newRecording(85,left ? 'koivula-protected-left' : 'koivula-cycle-turn')
  let state=startRecording(record)
  while(state.outcome==='driving') {
    if(state.world!=='left-turn' && state.world!=='cycle-turn') throw Error('Expected turn')
    const cue=turnCue(state),wait=state.tick<(left ? 540 : 330)
    const input:Input={...neutral,gas:!wait && state.speed*3.6<28.5,brake:wait,
      steer:cue.startsWith('Ohjaa vasemmalle') ? -1 : cue.startsWith('Ohjaa oikealle') ? 1 : 0}
    if(state.tick===2) input.signal=left?'left':'right'
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  expect(state.outcome).toBe('finished')
  if(state.world!=='left-turn' && state.world!=='cycle-turn') throw Error('Expected completed turn')
  const turn=state.events.find(e=>e.rule==='mirror')!.tick
  function look(at:number,check:Input['check'],duration=1) {
    for(let i=at-1;i<at-1+duration;i++) record.inputs[i].check=check
  }
  const frames=()=>reconstruct(unpackReplay(packReplay(record)))
  return {record,turn,look,frames}
}

function guide(frames:Session[],language:'fi'|'sv'|'en'='en') {
  return leftTurnGuide(frames,language) ?? cycleTurnGuide(frames,language)!
}

it.each([true,false])('keeps the first and final distinct checks before a delayed turn (left %s)',left=>{
  const {record,turn,look,frames}=drive(left)
  const mirror=left?'mirror-left':'mirror-right'
  const shoulder=left?'shoulder-left':'shoulder-right'
  look(5,left?'mirror-center':mirror,7)
  look(15,shoulder,4)
  look(100,mirror)
  look(110,shoulder)
  look(turn-90,mirror,15)
  look(turn-33,shoulder,40)
  look(turn+12,mirror)
  const saved=frames()
  expect(saved.at(-1)).toMatchObject({events:[]})
  for(const [language,time] of [['fi','1,5 s ennen käännöstä'],['sv','1,5 s före svängen'],['en','1.5 s before turning']] as const) {
    const {timeline}=guide(saved,language)
    const checks=timeline.filter(m=>['mirrorCheck','shoulderCheck','lastMirror','lastShoulder'].includes(m.key))
    expect(checks.map(m=>m.tick)).toEqual([5,15,turn-90,turn-33])
    expect(checks[2].label).toContain(time)
    expect(checks[3].label).toContain(language==='en'?'0.55 s':'0,55 s')
    const end=saved.at(-1)!
    if(end.world==='cycle-turn') {
      const {reading}=cycleTurnGuide(saved,language)!.describe(end)
      expect(reading).toContain(time)
      expect(reading).toContain(language==='en'?'0.55 s':'0,55 s')
    }
    if(left && language==='en') {
      expect(checks[0].label).toContain('Interior mirror')
      expect(checks[2].label).toContain('Left side mirror')
    }
    expect(timeline.some(m=>m.key.startsWith('late'))).toBe(false)
  }
  const partial=guide(saved.slice(0,200))
  expect(partial.timeline.some(m=>m.label.includes('s before turning'))).toBe(false)
  expect(guide(reconstruct({...record,version:7})).timeline).toEqual(guide(saved).timeline)
})

it.each([true,false])('ignores wrong-side glances and keeps a first glance on the turn tick late (left %s)',left=>{
  const {turn,look,frames}=drive(left)
  look(4,left?'mirror-right':'mirror-center')
  look(10,left?'shoulder-right':'shoulder-left')
  look(turn,left?'mirror-left':'mirror-right',4)
  look(turn+4,left?'shoulder-left':'shoulder-right')
  const {timeline}=guide(frames())
  expect(timeline.filter(m=>m.key.startsWith('late')).map(m=>m.tick)).toEqual([turn,turn+4])
  expect(timeline.find(m=>m.key==='lateMirror')!.label).toContain('At turn start')
  expect(timeline.find(m=>m.key==='lateShoulder')!.label).toContain('0.07 s after')
  expect(timeline.some(m=>m.key.endsWith('Check') || m.key.startsWith('last'))).toBe(false)
})

it('counts a held mirror once and recognises a second head turn after returning to centre',()=>{
  const {record,turn,look,frames}=drive(false)
  look(4,'mirror-right',45)
  for(const at of [100,turn-12]) record.inputs[at-1].head={yaw:125,pitch:0}
  const {timeline}=guide(frames())
  expect(timeline.filter(m=>m.key==='mirrorCheck').map(m=>m.tick)).toEqual([4])
  expect(timeline.some(m=>m.key==='lastMirror')).toBe(false)
  expect(timeline.find(m=>m.key==='lastShoulder')?.tick).toBe(turn-12)
})

it.each([true,false])('replays signal changes against the recorded turn start (left %s)',left=>{
  const {record,look,turn,frames}=drive(left)
  look(5,left?'mirror-left':'mirror-right')
  look(10,left?'shoulder-left':'shoulder-right')
  const side=left?'left':'right',opposite=left?'right':'left'
  const good=frames()
  expect(good.at(-1)).toMatchObject({events:[]})
  const normal=guide(good)
  expect(normal.timeline.find(m=>m.key==='indicate')?.label).toContain('s before turning')
  expect(normal.timeline.find(m=>m.key==='indicatorOff')!.tick).toBeGreaterThan(turn)
  expect(normal.timeline.some(m=>m.key==='signal')).toBe(false)

  function fault(at:number,reason:string) {
    const saved=frames(),panel=guide(saved)
    expect(panel.timeline.find(m=>m.key==='signal')?.tick).toBe(at)
    const frame=saved[at]
    if(frame.world!=='left-turn' && frame.world!=='cycle-turn') throw Error('Expected turn')
    const detail=frame.world==='left-turn' ? leftTurnGuide(saved,'en')!.describe(frame) :
      cycleTurnGuide(saved,'en')!.describe(frame)
    expect(detail.message).toContain(reason)
    return panel.timeline
  }
  delete record.inputs[2].signal
  fault(turn,'off when the turn began')
  record.inputs[turn-1].signal=side
  expect(fault(turn,'just as the turn began').find(m=>m.key==='indicate')!.label).toContain('At turn start')
  delete record.inputs[turn-1].signal
  record.inputs[2].signal=opposite
  record.inputs[turn+29].signal=side
  const wrong=fault(turn,'opposite direction')
  expect(wrong.find(m=>m.key==='oppositeIndicator')?.tick).toBe(3)
  expect(wrong.find(m=>m.key==='indicate')?.label).toContain('0.5 s after the turn began')
  record.inputs[2].signal=side
  record.inputs[turn-31].signal='off'
  expect(fault(turn,'went off before the turn').find(m=>m.key==='indicatorOff')!.label).toContain('0.5 s before turning')
  delete record.inputs[turn-31].signal
  record.inputs[turn+11].signal='off'
  const early=fault(turn+12,'went off during the turn')
  expect(early.find(m=>m.key==='indicatorOff')!.label).toContain('0.2 s after the turn began')
  expect(guide(frames(),'fi').timeline.find(m=>m.key==='indicatorOff')!.label).toContain('0,2 s käännöksen alusta')
  expect(guide(frames(),'sv').timeline.find(m=>m.key==='indicatorOff')!.label).toContain('0,2 s från svängens början')
})
