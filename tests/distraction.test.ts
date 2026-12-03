import {beforeAll,describe,expect,it} from 'vitest'
import {assess} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {advanceSession,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {prepareCollisions} from '../src/sim/collisions'
import {playRecording} from '../src/sim/headless'
import {neutral,type Input} from '../src/sim/vehicle'
import {readOvertakingRoads} from '../src/content/overtaking-road'
import {overtaking,type OvertakingState} from '../src/sim/overtaking'
import {attentionPhase,type DistractionKind} from '../src/sim/distraction'

beforeAll(prepareCollisions)
function drive(kind:DistractionKind,controls:(s:OvertakingState)=>Partial<Input>,ticks=2200) {
  const record=newRecording(85,'peltotie-'+kind)
  let state=startRecording(record)
  while (state.outcome==='driving' && state.tick<ticks) {
    if (state.world!=='overtaking') throw Error('Expected Peltotie')
    const input={...neutral,...controls(state)}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  if (state.world!=='overtaking' || !state.distraction) throw Error('Missing distraction')
  return {state,record,d:state.distraction}
}
function follow(s:OvertakingState) {
  const {startTick,releaseTick}=s.hardBrake!
  const wait=s.tick>=startTick+10 && s.tick<releaseTick+120
  return {gas:!wait && s.speed<(s.tick<startTick ? 14 : 12),brake:wait}
}
describe.each(['phone','passenger'] as const)('Peltotie %s',kind=>{
  it('lets the learner ignore or defer the request and follow the braking lead car safely',()=>{
    for (const action of [undefined,'defer'] as const) {
      const {state,d}=drive(kind,s=>({...follow(s),attention:s.tick===158?action:undefined}))
      expect(state).toMatchObject({outcome:'finished',events:[]})
      expect(d.deferredAt).toBe(action ? 159 : null)
      expect(d.awayMetres).toBe(0)
    }
  })
  it('records the actual duration, distance and gaze while controls and traffic keep moving',async()=>{
    const {state,record,d}=drive(kind,s=>({...follow(s),attention:s.tick===158?'engage':s.tick===258?'return':undefined}))
    expect(state.events.map(e=>e.rule)).toEqual([kind])
    expect(assess(state).events[0]).toMatchObject({area:'Oman toiminnan hallinta',tick:159})
    expect(d).toMatchObject({engagedAt:159,returnedAt:259,awayTicks:100})
    const frames=reconstruct(unpackReplay(packReplay(record)))
    expect(frames[240]).toMatchObject({gaze:kind==='phone'?'down':'right',lead:{braking:true}})
    expect(frames[259].gaze).toBe('forward')
    expect(d.awayMetres).toBeCloseTo(frames[158].z-frames[258].z,8)
    expect((await playRecording(packReplay(record))).state).toEqual(state)
  })
  it('ignores out-of-window choices, restores attention automatically and respects early return',()=>{
    const {d}=drive(kind,s=>({...follow(s),attention:s.tick===10 || s.tick===450?'engage':undefined}),600)
    expect(d.engagedAt).toBeNull()
    const {d:auto}=drive(kind,s=>({...follow(s),attention:s.tick===158?'engage':undefined}),450)
    expect(auto.returnedAt).toBe(auto.engagedAt!+240)
    expect(attentionPhase(auto,450)).toBe('over')
  })
})
function park(s:OvertakingState): Partial<Input> {
  const t=s.tick
  return {steer:t>=270 && t<275 ? 1 : t>=345 && t<350 ? -1 : 0,signal:t===250?'right':undefined,
    brake:t>=400,selectGear:t>400 && s.speed===0?'P':undefined}
}
it('requires a stationary parked car fully off the road and records the actual rest stop',()=>{
  const {state,d,record}=drive('fatigue',park)
  expect(state).toMatchObject({outcome:'finished',speed:0,gear:'P',events:[]})
  expect(d.enteredAt).toBeGreaterThan(d.cueTick)
  expect(reconstruct(record).at(-1)).toEqual(state)
  const {state:unsignaled}=drive('fatigue',s=>({...park(s),signal:undefined}))
  expect(unsignaled.events.map(e=>e.rule)).toEqual(['restSignal'])
  const {state:inLane}=drive('fatigue',s=>({brake:true,selectGear:s.speed===0?'P':undefined}),900)
  expect(inLane).toMatchObject({outcome:'driving',gear:'P',distraction:{enteredAt:null}})
})
it('grades continuing past the rest area, and validates the drivable bay against the road map',()=>{
  const {state}=drive('fatigue',()=>({}))
  expect(state.outcome).toBe('danger')
  expect(assess(state).events).toMatchObject([{tick:state.tick,severity:'vaaratilanne'}])
  const file=structuredClone(overtaking)
  file.map.restArea.width=1
  expect(()=>readOvertakingRoads(file)).toThrow('restArea')
  const road=readOvertakingRoads(overtaking)
  expect(road.get('peltotie-fatigue')!.surfaces).toHaveLength(road.get('peltotie-phone')!.surfaces.length+1)
})
