import {beforeAll,describe,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {type AssistSettings} from '../src/sim/driver-assists'
import {playRecording} from '../src/sim/headless'
import {advanceSession,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {packReplay,unpackReplay} from '../src/learning/history'
import {compareAssists} from '../src/view/assist-comparison'

beforeAll(prepareCollisions)
const id = 'course-driver-assists'
function drive(settings: AssistSettings, controls:(tick:number)=>Partial<Input>, duration=1500) {
  const record = newRecording(85,id,undefined,undefined,settings)
  let state = startRecording(record)
  while (state.tick < duration && state.outcome === 'driving') {
    const input = {...neutral,...controls(state.tick)}
    record.inputs.push(input)
    state = advanceSession(state,input,record.version)
  }
  if (state.world !== 'course' || !state.assists) throw Error('Expected the driver-assists course')
  return {state,run:state.assists,record}
}

describe('ABS and stability control on the snowy avoidance course', () => {
  it('lets the driver brake, clear both gates and reconstruct a saved drive',async () => {
    const {state,record} = drive({abs:true,esc:true},t=>({brake:t<12,steer:t<9 ? 1 : t>=235 && t<249 ? -1 : 0}))
    expect(state).toMatchObject({outcome:'finished',contact:null,gatesPassed:2})
    const saved = packReplay(record)
    expect(reconstruct(unpackReplay(saved)).at(-1)).toEqual(state)
    expect((await playRecording(saved)).state).toEqual(state)
  })
  it('locks the wheels under heavy foot braking only with ABS off and allows steering with ABS on', () => {
    const input = () => ({steer:1,brake:true})
    const off = drive({abs:false,esc:false},input,45), on = drive({abs:true,esc:false},input,45)
    expect(off.run.locked).toBe(true)
    expect(off.run.lockTicks).toBeGreaterThan(35)
    expect(on.run).toMatchObject({locked:false,lockTicks:0,absActive:true})
    expect(on.state.x).toBeGreaterThan(off.state.x+0.15)
    const release = drive({abs:false,esc:false},t=>({brake:t<20,steer:1}),40)
    expect(release.run.locked).toBe(false)
    expect(release.run.lockTicks).toBeLessThan(30)
  })
  it('limits sideslip during abrupt steering, including when ABS is disabled', () => {
    for (const abs of [false,true]) {
      const turn = (t:number) => ({steer:t < 50 ? 1 : -1})
      const on = drive({abs,esc:true},turn,75), off = drive({abs,esc:false},turn,75)
      expect(on.run.escActive).toBe(true)
      expect(off.run.maxSlip).toBeGreaterThan(on.run.maxSlip*2)
      expect(on.run.lockTicks).toBe(0)
    }
    const gentle = drive({abs:true,esc:true},()=>({steer:0.03,brake:0.05}),45)
    expect(gentle.run).toMatchObject({absActive:false,escActive:false,locked:false})
  })
  it('compares identical recorded inputs, stops each run at its first terminal event, and labels a truncated alternative', () => {
    const {record,state} = drive({abs:true,esc:true},t=>({steer:t<40 ? 1 : t<80 ? -1 : 0,brake:t>=6 && t<25,gas:t>80}))
    const rows = compareAssists(record)
    expect(rows).toHaveLength(4)
    expect(rows.filter(row=>row.selected)).toMatchObject([{tick:state.tick}])
    expect(rows.some(row=>row.tick<state.tick && row.result==='Kartio-osuma')).toBe(true)
    expect(rows.some(row=>row.tick===state.tick && row.result.startsWith('Ajo kesken'))).toBe(true)
    expect(record.assists).toEqual({abs:true,esc:true})
  })
  it('requires both switches in version 14 and preserves the earlier snow course', () => {
    const record = newRecording(85,id)
    expect(record).toMatchObject({version:14,assists:{abs:true,esc:true}})
    expect(() => startRecording({...record,assists:{abs:true}})).toThrow()
    expect(() => startRecording({...record,version:2})).toThrow()
    expect(() => startRecording({...record,scenarioId:'course-avoidance-snow'})).toThrow()
    const old = newRecording(85,'course-avoidance-snow')
    expect(old.version).toBe(2)
    expect(startRecording(old)).not.toHaveProperty('assists')
    expect(() => newRecording(85,old.scenarioId,undefined,undefined,record.assists)).toThrow()
  })
})
