import { expect, it } from 'vitest'
import { createGamepad, type DrivingGamepad } from '../src/controls/gamepad'
import { nextSeat, type Checklist } from '../src/controls/cabin-pad'
import { playRecording, driveScenario } from '../src/sim/headless'
import { moveVehicle, neutral } from '../src/sim/vehicle'

function device(index: number, mapping: GamepadMappingType = 'standard'): DrivingGamepad {
  return { index, mapping, id: 'Ohjain ' + index, connected: true, axes: [0.1, 0, -0.8, 0],
    buttons: Array.from({length: 17}, () => ({ pressed: false, value: 0, touched: false })) }
}

it('requires a single fresh exam navigation command and consumes it before the next screen',()=>{
  const pad=device(0)
  let connected=true
  const read=createGamepad(()=>connected ? [pad] : [],()=>{})
  function sample(...keys:number[]) {
    pad.buttons.forEach((button,i)=>Object.assign(button,{pressed:keys.includes(i)}))
    return read('en','exam-menu')
  }
  expect(sample(0).exam).toBeUndefined()
  for(const [index,exam] of [[0,'accept'],[1,'back'],[2,'review'],[12,'up'],[13,'down'],[14,'left'],[15,'right']] as const) {
    sample()
    expect(sample(index)).toMatchObject({exam,menu:undefined,replay:undefined,cabin:undefined,actions:[]})
    expect(sample(index).exam).toBeUndefined()
    expect(read()).toMatchObject({actions:[],menu:undefined,replay:undefined})
  }
  for(const keys of [[0,15],[0,2],[13,14],[0,4]]) {
    sample()
    expect(sample(...keys).exam).toBeUndefined()
    expect(sample(keys[0]).exam).toBeUndefined()
  }
  sample()
  Object.assign(pad.buttons[0],{pressed:true})
  expect(read('fi','inspection').cabin).toBe('finish')
  expect(sample(0).exam).toBeUndefined()
  connected=false
  expect(sample().disconnected).toBe(true)
  connected=true
  expect(sample(0).exam).toBeUndefined()
  sample()
  expect(sample(0).exam).toBe('accept')
})

it('cycles seat heights from an unset seat and wraps after the high position',()=>{
  expect(nextSeat(null)).toBe('seat-low')
  expect(nextSeat('seat-low')).toBe('seat-middle')
  expect(nextSeat('seat-middle')).toBe('seat-high')
  expect(nextSeat('seat-high')).toBe('seat-low')
})

it('keeps checklist commands separate from gears, indicators, menus and replay controls',()=>{
  const pad=device(0)
  const read=createGamepad(()=>[pad],()=>{})
  function sample(task:Checklist|undefined,...keys:number[]) {
    pad.buttons.forEach((button,i)=>Object.assign(button,{pressed:keys.includes(i)}))
    return read('en',task)
  }
  sample(undefined)
  for(const [keys,inspection,exit] of [
    [[0],'finish','leave-vehicle'],[[1],'seat',undefined],[[2],'door','parking-brake'],
    [[3],'belt','stop-engine'],[[5],'inspect-component','open-driver-door'],
    [[4,2],'approve-component',undefined],[[4,3],'hold-component',undefined],
    [[4,2,3],undefined,undefined],[[0,1],undefined,undefined],
  ] as const) {
    for(const task of ['inspection','exit'] as const) {
      expect(sample(task,...keys)).toMatchObject({
        cabin:task==='inspection'?inspection:exit,actions:[],menu:undefined,replay:undefined,
      })
      expect(sample(task,...keys).cabin).toBeUndefined()
      expect(sample(undefined,...keys)).toMatchObject({actions:[],menu:undefined,replay:undefined})
      expect(sample(undefined).actions).toEqual([])
    }
  }
  expect(sample('inspection',14).check).toBe('mirror-left')
  expect(sample('exit',11).check).toBe('shoulder-left')
  expect(sample('inspection',9).actions).toEqual(['pause'])
  expect(sample(undefined,0,5).actions).toEqual(['drive','signalRight'])
})

it('uses standard mapping, filters stick drift and fires each switch once per press', () => {
  const pad = device(1)
  let pads: (DrivingGamepad | null)[] = [device(0, ''), pad]
  const messages: string[] = []
  const read = createGamepad(() => pads, text => messages.push(text))
  expect(read()).toMatchObject({ steer: 0, look: -1, actions: [], disconnected: false })
  Object.assign(pad.axes, { 0: -0.56 })
  for (const n of [0, 8, 9, 10, 11]) Object.assign(pad.buttons[n], { pressed: true, value: 1 })
  Object.assign(pad.buttons[7], { value: 0.45 })
  const held = read()
  expect(held.steer).toBeCloseTo(-0.5)
  expect(held).toMatchObject({ gas: 0.45, check: 'shoulder-left', actions: ['drive','hazardLights','pause','headlights'], menu: 'primary' })
  expect(read().actions).toEqual([])
  Object.assign(pad.buttons[4], { pressed: true, value: 1 })
  expect(read().actions).toEqual([])
  Object.assign(pad.buttons[4], { pressed: false, value: 0 })
  expect(read().actions).toEqual(['signalLeft'])
  expect(messages).toHaveLength(1)
  pads = [device(0, ''), null]
  expect(read()).toMatchObject({ steer: 0, gas: 0, look: 0, disconnected: true, actions: [] })
  expect(read().disconnected).toBe(false)
  pads = [null, pad]
  expect(read().actions).toEqual([])
})

it('emits one replay command per fresh press, with menu and switch combinations taking priority',()=>{
  const pad=device(0)
  let connected=true
  const read=createGamepad(()=>connected?[pad]:[],()=>{})
  const set=(n:number,pressed:boolean)=>Object.assign(pad.buttons[n],{pressed,value:Number(pressed)})
  read()
  for(const [n,action] of [[2,'play'],[3,'camera'],[5,'compare-junction'],[12,'jump'],[13,'replay-lead'],
    [14,'previous-moment'],[15,'next-moment']] as const) {
    set(n,true)
    expect(read().replay).toBe(action)
    expect(read().replay).toBeUndefined()
    set(n,false)
    expect(read().replay).toBeUndefined()
  }
  set(4,true)
  set(14,true)
  expect(read()).toMatchObject({actions:['frontFog'],replay:undefined})
  set(4,false)
  expect(read().replay).toBeUndefined()
  set(0,true)
  set(2,true)
  expect(read()).toMatchObject({menu:'primary',replay:undefined})
  connected=false
  expect(read().disconnected).toBe(true)
  connected=true
  expect(read()).toMatchObject({menu:undefined,replay:undefined})
})

it('preserves partial steering and pedals through packing and headless replay', async () => {
  const { report, replay } = await driveScenario('course-start-stop', 85, 100, s =>
    s.tick === 0 ? { brake: 0.4, selectGear: 'D' } : { gas: 0.55, steer: -0.3 }, true)
  expect(report.state).toMatchObject({gear: 'D'})
  expect(report.state.speed).toBeGreaterThan(0)
  expect(replay!.runs[1].input).toMatchObject({gas: 0.55, steer: -0.3})
  expect((await playRecording(replay)).state).toEqual(report.state)
  const car = { speed: 5, gear: 'D' as const, steering: 0, pedal: 0, brake: 0, x: 0, z: 0, heading: 0 }
  const motion = moveVehicle(car, {...neutral, brake: 0.25, gas: 1, steer: -0.5})
  expect(motion.pedal).toBe(0)
  expect(motion.brake).toBeCloseTo(0.25 * 0.18)
  expect(motion.steering).toBeCloseTo(-0.5 * 0.52 * 0.065)
  for (const invalid of [{gas: 1.01}, {brake: -0.01}, {steer: -2}, {gas: NaN}]) {
    const input = {...neutral, ...invalid}
    await expect(playRecording({...replay, runs: [{input, ticks: 1}]})).rejects.toThrow(/ajosyötteen/)
  }
})

it('holding the left bumper reaches the extra switches, horn and clutch stick', () => {
  const pad = device(0)
  const read = createGamepad(() => [pad], () => {})
  read()
  const press = (n: number, on = true) => Object.assign(pad.buttons[n], { pressed: on, value: on ? 1 : 0 })
  press(4)
  expect(read().actions).toEqual([])
  for (const n of [0, 1, 2, 3, 12, 14, 15, 8]) press(n)
  expect(read()).toMatchObject({ actions: ['restart','parkingBrake','second','third','wipers','frontFog','demister','rearFog'], menu: undefined, check: undefined })
  for (const n of [0, 1, 2, 3, 12, 14, 15, 8]) press(n, false)
  press(13)
  expect(read()).toMatchObject({ horn: true, actions: [] })
  press(13, false); press(4, false)
  // The layer was used, so releasing the bumper does not signal.
  expect(read()).toMatchObject({ horn: false, actions: [] })
  press(1)
  expect(read()).toMatchObject({ menu: 'leave', actions: ['reverse'] })
  expect(read().clutch).toBeUndefined()
  Object.assign(pad.axes, { 3: 1 })
  expect(read().clutch).toBe(1)
  Object.assign(pad.axes, { 3: 0 })
  expect(read().clutch).toBe(0)
})
