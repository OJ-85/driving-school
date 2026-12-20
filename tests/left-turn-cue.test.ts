import {beforeAll,expect,it} from 'vitest'
import {keyboardSteer} from '../src/controls/steering'
import {prepareCollisions} from '../src/sim/collisions'
import {leftTurn,leftTurnLineDistance,oncomingClearedZ,startLeftTurn,stepLeftTurn,type LeftTurnState} from '../src/sim/left-turn'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {turnCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const cue=(s:LeftTurnState)=>turnCue(s,undefined,'en')
const arrow=()=>startLeftTurn(85,leftTurn.scenarios.protected)
const prepared={mirrorChecked:true,shoulderChecked:true,signal:'left' as const}

it('asks for one missing action at a time using the configured keys, even at the turn point',()=>{
  const prompt=(s:LeftTurnState)=>turnCue(s,(action,lang)=>lang+'-'+action,'sv')
  const s={...startLeftTurn(),traffic:[],z:3}
  const wrong=stepLeftTurn(s,{...neutral,check:'mirror-right'})
  expect(prompt(wrong)).toMatch(/sv-mirror-left.*sv-mirror-center/)
  expect(prompt(wrong)).not.toContain('sv-shoulder')
  for(const check of ['mirror-center','mirror-left'] as const) {
    const mirror=stepLeftTurn(wrong,{...neutral,check})
    expect(prompt(mirror)).toContain('sv-shoulder-left')
    expect(prompt(mirror)).not.toContain('mirror')
    const shoulder=stepLeftTurn(mirror,{...neutral,check:'shoulder-left'})
    expect(prompt({...shoulder,hazardsSince:1})).toContain('sv-hazardLights')
    expect(prompt({...shoulder,signal:'right'})).toContain('sv-signalLeft')
    const ready=stepLeftTurn(shoulder,{...neutral,signal:'left'})
    expect(prompt(ready)).toContain('sv-steerLeft')
    expect(prompt(stepLeftTurn(ready,{...neutral,signal:'off'}))).toContain('sv-signalLeft')
  }
})

it('waits for the rear edge, then checks the following car even if it is slowing down',()=>{
  const s={...startLeftTurn(),...prepared,z:3}
  const first={...s.traffic[0],z:oncomingClearedZ}
  const next={...s.traffic[1],z:-17,speed:1,brakingForLead:true}
  expect(cue({...s,traffic:[first,next]})).toMatch(/^Wait for car 1/)
  first.z+=0.001
  expect(cue({...s,traffic:[first,next]})).toMatch(/^Wait for car 2/)
  expect(cue({...s,traffic:[first,s.traffic[1]]})).toMatch(/^Steer left .*gap/)
  expect(cue({...s,traffic:[first,next],turning:true})).toMatch(/^Steer left .*Lehmustie/)
})

it('uses the leading corner, the amber decision and the same line crossing as the replay',()=>{
  const s={...arrow(),...prepared,z:7.8,heading:0.2}
  expect(leftTurnLineDistance(s)).toBeLessThan(0)
  expect(cue(s)).toContain('passed the stop line')
  expect(cue(s)).not.toContain('Wait for the green arrow')
  const before={...s,heading:0,tick:17*HZ-1}
  const committed=stepLeftTurn(before,neutral)
  expect(committed.amberCommitted).toBe(true)
  expect(cue(committed)).toContain('Amber')
  expect(cue(committed)).not.toContain('Wait for the green arrow')
  expect(cue(stepLeftTurn({...before,z:17},neutral))).toContain('Wait for the green arrow')
  expect(cue({...before,tick:8*HZ})).toMatch(/Wait for the green arrow.*Red and amber/)
})

it('distinguishes an opposing queue from a car still crossing under a green arrow',()=>{
  const s={...arrow(),...prepared,z:3,tick:9*HZ}
  const car={...s.traffic[0],z:-7.7,speed:0}
  expect(cue({...s,traffic:[car]})).toMatch(/^Steer left .*Green/)
  expect(cue({...s,traffic:[{...car,z:-7.6}]})).toMatch(/^Wait for car 1.*Green/)
  expect(cue({...s,traffic:[{...car,amberCommitted:true,speed:7}]})).toMatch(/^Wait for car 1.*Green/)
  for(const lang of ['fi','sv','en'] as const) {
    const quiet=(turning:boolean)=>turnCue({...s,turning},()=>{throw Error('Detailed coaching disabled')},lang,false)
    expect(quiet(false)).toBe(quiet(true))
    expect(quiet(false)).toContain('Lehmustie')
  }
})

it.each([0,120,350])('brakes through a closing gap after %i ticks without flickering or losing the exit',wait=>{
  let s=startLeftTurn(),wheel=0,stopped=false
  const warnings:string[]=[]
  while(s.outcome==='driving') {
    const prompt=cue(s)
    const car=prompt.match(/^Wait for car (\d)/)?.[1]
    if(car && warnings.at(-1)!==car) warnings.push(car)
    if(car && s.speed===0) stopped=true
    if(warnings.length && s.traffic[1].z<=oncomingClearedZ && !car)
      throw Error('Wait withdrawn at '+s.tick+' while braking: '+prompt)
    wheel=keyboardSteer(wheel,prompt.startsWith('Steer left')?-1:prompt.startsWith('Steer right')?1:0,s.speed)
    const brake=s.tick<wait || !!car
    const input:Input={...neutral,brake,gas:!brake && Math.round(s.speed*3.6)<14,steer:wheel}
    if(prompt.includes('left mirror')) input.check='mirror-center'
    if(prompt.includes('left shoulder')) input.check='shoulder-left'
    if(prompt.includes('Signal left')) input.signal='left'
    s=stepLeftTurn(s,input)
  }
  expect(warnings).toEqual(wait===0 ? ['1','2'] : ['2'])
  expect(stopped).toBe(true)
  expect(s).toMatchObject({outcome:'finished',events:[]})
})
