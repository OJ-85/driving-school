import {beforeAll,expect,it} from 'vitest'
import {motorway} from '../src/content/motorway-road'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {overtaking} from '../src/sim/overtaking'
import {newRecording,reconstruct} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'
import {motorwayGuide} from '../src/view/motorway-guide'
import {peltotieGuide} from '../src/view/peltotie-guide'
import {brakeLine,brakePressed,startedBraking} from '../src/view/replay-brake'

beforeAll(prepareCollisions)
function recording(id:string,count:number,press:(tick:number)=>boolean) {
  const record=newRecording(85,id)
  for(let tick=1;tick<=count;tick++) record.inputs.push({...neutral,brake:press(tick)})
  const {inputs}=unpackReplay(packReplay(record))
  const frames=reconstruct({...record,inputs})
  return {frames,inputs}
}

it('tracks a held brake and a second tap after a one-frame release in both guides',()=>{
  for(const id of [motorway.scenarios.koivula.id,overtaking.scenarios.meet.id]) {
    const {frames,inputs}=recording(id,40,tick=>tick===1 || tick===2 || tick===4)
    const guide=motorwayGuide(frames,'fi',inputs) ?? peltotieGuide(frames,'fi',inputs)!
    const brakes=guide.observations.filter(m=>m.key.startsWith('brake-'))
    expect(brakes.map(m=>m.tick)).toEqual([1,4])
    expect(brakeLine(frames[0],inputs)).toBe('')
    expect(brakeLine(frames[1],inputs)).not.toBe('')
    expect(brakeLine(frames[2],inputs)).not.toBe('')
    expect(brakeLine(frames[3],inputs)).toBe('')
    expect(brakeLine(frames[4],inputs)).not.toBe('')
  }
})

it('counts analog pedal transitions without adding markers for pressure changes',()=>{
  const inputs=[0,.25,.5,.25,0,.1].map(brake=>({...neutral,brake,analog:true as const}))
  const ticks=[0,1,2,3,4,5,6]
  expect(ticks.filter(t=>brakePressed(inputs,t))).toEqual([2,3,4,6])
  expect(ticks.filter(t=>startedBraking(inputs,t))).toEqual([2,6])
})

it('measures a new response after releasing the pedal just before the brake lights',()=>{
  const id=overtaking.scenarios.suddenStop.id
  for(const respond of [true,false]) {
    const {frames,inputs}=recording(id,275,tick=>tick===238 || respond && tick>=252)
    const guide=peltotieGuide(frames,'en',inputs)!
    const lights=frames[240],end=frames.at(-1)!
    if(lights.world!=='overtaking' || end.world!=='overtaking') throw Error('Wrong road')
    expect(lights.lead.braking).toBe(true)
    expect(lights.brake).toBeGreaterThan(0)
    expect(guide.describe(lights).reading).not.toContain('already braking')
    expect(guide.describe(end).reading).toContain(respond ? 'Brake lights to your braking · 0.2\u00a0s' : 'did not brake')
    const presses=guide.observations.filter(m=>m.key.startsWith('brake-'))
    expect(presses.map(m=>m.tick)).toEqual(respond ? [238,252] : [238])
  }
})
