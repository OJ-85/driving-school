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
    const input:Input={...neutral,gas:!wait,brake:wait,
      steer:cue.startsWith('Ohjaa vasemmalle') ? -1 : cue.startsWith('Ohjaa oikealle') ? 1 : 0}
    if(state.tick===2) input.signal=left?'left':'right'
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  expect(state.outcome).toBe('finished')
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
