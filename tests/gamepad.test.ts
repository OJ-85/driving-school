import { expect, it } from 'vitest'
import { createGamepad, type DrivingGamepad } from '../src/controls/gamepad'
import { nextSeat, type Checklist } from '../src/controls/cabin-pad'
import { playRecording, driveScenario } from '../src/sim/headless'
import { moveVehicle, neutral } from '../src/sim/vehicle'
import { adjustDisc } from '../src/view/parking-disc'

function device(index: number, mapping: GamepadMappingType = 'standard'): DrivingGamepad {
  return { index, mapping, id: 'Ohjain ' + index, connected: true, axes: [0.1, 0, -0.8, 0],
    buttons: Array.from({length: 17}, () => ({ pressed: false, value: 0, touched: false })) }
}

it('keeps hazard clip controls isolated from the chooser and only repeats timeline steps',()=>{
  const pad=device(0)
  let attached=true
  const read=createGamepad(()=>attached?[pad]:[],()=>{})
  const sample=(time:number|undefined,...keys:number[])=>{
    pad.buttons.forEach((button,i)=>Object.assign(button,{pressed:keys.includes(i)}))
    return read('en','clip',time)
  }
  sample(0)
  for (const [i,clip] of [[0,'start'],[1,'leave'],[2,'review'],[3,'next'],[4,'cue'],[5,'deadline'],[8,'drive'],
    [9,'pause'],[12,'up'],[13,'down'],[14,'left'],[15,'right']] as const) {
    expect(sample(1,i)).toMatchObject({clip,actions:[],picker:undefined,replay:undefined,menu:undefined})
    expect(sample(500,i).clip).toBeUndefined()
    expect(sample(501,i).clip).toBe(i===14 || i===15 ? clip : undefined)
    sample(502)
  }
  expect(sample(undefined,13,9).clip).toBeUndefined()
  expect(sample(undefined,13).clip).toBeUndefined()
  attached=false
  expect(sample(undefined).disconnected).toBe(true)
  attached=true
  expect(sample(undefined,13).clip).toBeUndefined()
  expect(sample(2200,13).clip).toBeUndefined()
  sample(2300)
  expect(sample(undefined,15).clip).toBe('right')
  expect(sample(4000,15).clip).toBeUndefined()
})

it('edits both disc fields independently using the same clock as typed answers',()=>{
  expect(adjustDisc('','left')).toBe('23:00')
  expect(adjustDisc('23:17','right')).toBe('00:17')
  expect(adjustDisc('9.59','up')).toBe('09:00')
  expect(adjustDisc('09:00:00','down')).toBe('09:59')
  expect(adjustDisc('10:17','clear')).toBe('')
  expect(adjustDisc('bad','up')).toBe('00:01')
})

it('requires a fresh disc command after arrival and repeats only the clock arrows',()=>{
  const pad=device(0)
  let attached=true
  const read=createGamepad(()=>attached?[pad]:[],()=>{})
  function sample(time:number,...keys:number[]) {
    pad.buttons.forEach((button,i)=>Object.assign(button,{pressed:keys.includes(i)}))
    return read('en','disc',time)
  }
  read()
  Object.assign(pad.buttons[12],{pressed:true})
  expect(read().check).toBe('mirror-center')
  expect(sample(1,12)).toMatchObject({disc:undefined,check:undefined,look:0})
  expect(sample(800,12).disc).toBeUndefined()
  sample(801)
  for(const [key,disc] of [[12,'up'],[13,'down'],[14,'left'],[15,'right'],[2,'clear'],[0,'submit']] as const){
    expect(sample(900,key)).toMatchObject({disc,actions:[],check:undefined,menu:undefined,replay:undefined,picker:undefined})
    expect(sample(1399,key).disc).toBeUndefined()
    expect(sample(1400,key).disc).toBe(key>=12 ? disc : undefined)
    sample(1401)
  }
  expect(sample(1500,0,12).disc).toBeUndefined()
  expect(sample(1600,0).disc).toBeUndefined()
  expect(sample(1700,4,13)).toMatchObject({actions:[],horn:false,disc:undefined})
  expect(sample(1800,9).actions).toEqual(['pause'])
  attached=false
  expect(sample(1900).disconnected).toBe(true)
  attached=true
  expect(sample(2000,0).disc).toBeUndefined()
  expect(sample(2600,0).disc).toBeUndefined()
  expect(read('en','result').menu).toBeUndefined()
})

it('isolates paused navigation, resume and confirmation from driving controls',()=>{
  const pad=device(0)
  const read=createGamepad(()=>[pad],()=>{})
  function sample(...keys:number[]) {
    pad.buttons.forEach((button,i)=>Object.assign(button,{pressed:keys.includes(i)}))
    return read('en','paused')
  }
  sample()
  for(const [key,pause] of [[2,'activate'],[3,'map'],[12,'up'],[13,'down'],[14,'left'],[15,'right']] as const) {
    expect(sample(key)).toMatchObject({pause,actions:[],picker:undefined,replay:undefined,menu:undefined})
    expect(sample(key).pause).toBeUndefined()
    expect(read('en','result').replay).toBeUndefined()
    sample()
  }
  for(const keys of [[2,13],[9,0],[1,15],[4,2]]) {
    expect(sample(...keys)).toMatchObject({pause:undefined,menu:undefined,actions:[]})
    expect(sample(keys[0])).toMatchObject({pause:undefined,menu:undefined,actions:[]})
    sample()
  }
  expect(sample(9).actions).toEqual(['pause'])
  expect(sample(0).menu).toBe('primary')
  expect(sample(1).menu).toBe('leave')
})

it('allows Start to resume with a mirror still held from the drive',()=>{
  const pad=device(0)
  const read=createGamepad(()=>[pad],()=>{})
  read()
  Object.assign(pad.buttons[14],{pressed:true})
  expect(read().check).toBe('mirror-left')
  Object.assign(pad.buttons[9],{pressed:true})
  expect(read().actions).toEqual(['pause'])
  expect(read('fi','paused').actions).toEqual([])
  Object.assign(pad.buttons[9],{pressed:false})
  expect(read('fi','paused').pause).toBeUndefined()
  Object.assign(pad.buttons[9],{pressed:true})
  expect(read('fi','paused')).toMatchObject({actions:['pause'],pause:undefined,menu:undefined})
  expect(read()).toMatchObject({actions:[],check:'mirror-left'})
})

it('repeats only while browsing exercises and stops on focus loss or a chord',()=>{
  const pad=device(0)
  const read=createGamepad(()=>[pad],()=>{})
  function sample(time:number|undefined,...keys:number[]) {
    pad.buttons.forEach((button,i)=>Object.assign(button,{pressed:keys.includes(i)}))
    return read('en','ready',time).picker
  }
  sample(0)
  expect(sample(1,15)).toBe('right')
  expect(sample(500,15)).toBeUndefined()
  expect(sample(501,15)).toBe('right')
  expect(sample(650,15)).toBeUndefined()
  expect(sample(651,15)).toBe('right')
  expect(sample(undefined,15)).toBeUndefined()
  expect(sample(2000,15)).toBeUndefined()
  expect(sample(2100,14)).toBe('left')
  expect(sample(2700,14,12)).toBeUndefined()
  expect(sample(2800,14)).toBeUndefined()
  expect(sample(3000,5)).toBe('next-mode')
  expect(sample(3800,5)).toBeUndefined()
})

it('keeps drive selection separate from signals, replay and driving',()=>{
  const pad=device(0)
  let attached=true
  const read=createGamepad(()=>attached?[pad]:[],()=>{})
  function sample(context:'ready'|'result'|'exam-menu'|undefined,...keys:number[]) {
    pad.buttons.forEach((button,i)=>Object.assign(button,{pressed:keys.includes(i)}))
    return read('en',context)
  }
  sample('ready')
  for(const [key,picker] of [[4,'previous-mode'],[5,'next-mode'],[12,'up'],[13,'down'],
    [14,'left'],[15,'right'],[2,'activate'],[3,'brief']] as const) {
    expect(sample('ready',key)).toMatchObject({picker,actions:[],exam:undefined,menu:undefined,replay:undefined})
    expect(sample('ready',key).picker).toBeUndefined()
    expect(sample('result',key).replay).toBeUndefined()
    expect(sample(undefined).actions).toEqual([])
  }
  for(const keys of [[0,5],[2,4],[12,15],[4,5]]) {
    expect(sample('ready',...keys)).toMatchObject({menu:undefined,picker:undefined,replay:undefined})
    expect(sample('ready',keys[0]).picker).toBeUndefined()
    sample('ready')
  }
  expect(sample('result',2).replay).toBe('play')
  expect(sample('result',3).replay).toBe('camera')
  expect(sample('exam-menu',14).exam).toBe('left')
  expect(sample('result',12).picker).toBe('up')
  expect(sample('result',13).picker).toBe('down')
  expect(sample('result',15).picker).toBe('right')
  expect(sample('ready',0).menu).toBe('primary')
  expect(sample('ready',1).menu).toBe('leave')
  attached=false
  expect(sample('ready').disconnected).toBe(true)
  attached=true
  expect(sample('ready',5).picker).toBeUndefined()
  sample('ready')
  expect(sample(undefined,5).actions).toEqual(['signalRight'])
  expect(sample('result',5).picker).toBeUndefined()
})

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

it('keeps the keyboard clutch position until a new stick pull',()=>{
  const pad=device(0)
  const read=createGamepad(()=>[pad],()=>{})
  const sample=(pull:number,override=false)=>{
    Object.assign(pad.axes,{3:pull})
    return read('en',undefined,undefined,override)
  }
  sample(0)
  expect(sample(1)).toMatchObject({clutch:1,inputStarted:true})
  expect(sample(.8,true).clutch).toBeUndefined()
  expect(sample(.9)).toMatchObject({clutch:undefined,inputStarted:false})
  expect(sample(0).clutch).toBeUndefined()
  expect(sample(1)).toMatchObject({clutch:1,inputStarted:true})
  expect(sample(0).clutch).toBe(0)
})

it('recognises each new controller input without retriggering for held controls',()=>{
  const pad=device(0)
  Object.assign(pad.axes,{0:.01,2:0})
  const read=createGamepad(()=>[pad],()=>{}), active=()=>read().inputStarted
  expect(active()).toBe(false)
  Object.assign(pad.buttons[7],{value:.3})
  expect(active()).toBe(true)
  expect(active()).toBe(false)
  Object.assign(pad.buttons[5],{pressed:true})
  expect(active()).toBe(true)
  expect(active()).toBe(false)
  Object.assign(pad.axes,{0:.7})
  expect(active()).toBe(true)
  expect(active()).toBe(false)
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
