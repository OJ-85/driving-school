import { expect, it } from 'vitest'
import { schoolCue } from '../src/view/school-cue'
import { schoolGuide } from '../src/view/school-guide'
import { nearChildren, postedLimit, schoolChildRanges, schoolZone, startSchool, stepSchool, type SchoolState } from '../src/sim/school-zone'
import { neutral, type Input } from '../src/sim/vehicle'

const cue=(s:SchoolState)=>schoolCue(s,(name,language)=>language+'-'+name,'en')
const at=(z:number,kmh:number)=>({...startSchool(),z,speed:kmh/3.6})
const {entryZ,exitZ}=schoolZone.map

it('distinguishes upcoming and active speed limits from the school exercise target',()=>{
  expect(cue(startSchool())).toMatch(/^Ease off.*30 km\/h.*27 m/)
  expect(cue(at(entryZ+3,30))).not.toContain('Brake')
  expect(cue(at(entryZ+3,30.01))).toContain('Brake (en-brake)')
  expect(cue(at(entryZ+2.2,25))).toMatch(/Children.*17 m.*Exercise target at most 20 km\/h/)
  expect(cue(at(10,25))).toMatch(/^Brake.*Exercise target/)
  expect(cue(at(0,20))).not.toContain('Brake')
  expect(cue({...at(0,20),brake:1})).toMatch(/^Ease off the brake/)
  expect(cue({...at(0,0),brake:1})).not.toContain('Ease off')
  expect(cue(at(0,20.01))).toMatch(/^Brake.*Passing the children/)
  expect(cue(at(-7,30.01))).toMatch(/^Brake.*Children passed.*30 km\/h/)
  expect(cue(at(exitZ+2.201,36))).toMatch(/^Brake.*30 km\/h.*1 m/)
  expect(cue(at(exitZ+2.2,36))).toContain('Speed limit 40 km/h')
  expect(cue(at(exitZ,40))).not.toContain('Brake')
  expect(cue(at(exitZ,40.01))).toContain('Brake')
})

it('only gives the route task with coaching disabled, including when speeding',()=>{
  for (const language of ['fi','sv','en'] as const) {
    const task=schoolCue(startSchool(),undefined,language,false)
    expect(task).toContain('Koulukatu')
    for (const z of [50,20,0,-10,-30]) expect(schoolCue(at(z,43),undefined,language,false)).toBe(task)
  }
})

it('matches the replay at the front and rear of each distinct group, independent of authoring order',()=>{
  const base=startSchool()
  const children=[-13,9,10].map(z=>({...base.children[0],z}))
  expect(schoolChildRanges(children)).toEqual([{start:18,finish:8},{start:-5,finish:-14}])
  let s={...base,children}
  const frames=[s],inputs:Input[]=[]
  while(s.outcome==='driving') {
    const input={...neutral,brake:s.speed*3.6>18,gas:s.speed*3.6<17}
    inputs.push(input)
    s=stepSchool(s,input)
    frames.push(s)
  }
  const guide=schoolGuide(frames,'en',inputs)!
  const markers=guide.observations.filter(m=>/^(gate|clear)/.test(m.key))
  expect(markers.map(m=>m.key)).toEqual(['gate','clear','gate-1','clear-1'])
  for (const {tick,key} of markers) {
    const active=key.startsWith('gate')
    for(const frame of [frames[tick-1],frames[tick]]) {
      const expected=frame.tick===tick?active:!active
      expect(nearChildren(frame.z,children)).toBe(expected)
      expect(cue(frame).includes('Passing the children')).toBe(expected)
      expect(guide.describe(frame).reading.includes('Distance until clear')).toBe(expected)
    }
  }
  expect(cue(frames[markers[1].tick])).toContain('Exercise zone in')
  expect(cue(frames[markers[3].tick])).toContain('Children passed')
})

it('keeps the brake prompt steady through deceleration and leaves time for delayed inputs',()=>{
  for(const analog of [false,true]) for(let delay=0;delay<=36;delay++) {
    let s=startSchool(),min=s.speed
    const requests:boolean[]=[]
    const starts:number[]=[]
    while(s.outcome==='driving') {
      const advice=cue(s)
      const brake=advice.startsWith('Brake')
      if (brake && !requests.at(-1)) starts.push(s.tick)
      requests.push(brake)
      const cap=advice.includes('20 km/h')?17:26
      s=stepSchool(s,{...neutral,gas:s.speed*3.6<cap,brake:requests[s.tick-delay]??false,analog:analog||undefined})
      min=Math.min(min,s.speed)
    }
    const label=(analog?'direct':'keyboard')+' delay '+delay
    expect(s,label).toMatchObject({outcome:'finished',events:[]})
    expect(min,label).toBeGreaterThan(0)
    if(!delay) expect(starts,label).toHaveLength(2)
  }
})

it('preserves the original sign and gate events if the driver ignores both prompts',()=>{
  let s=startSchool()
  const frames=[s],inputs:Input[]=[]
  while(s.outcome==='driving') {
    const input={...neutral,gas:true}
    inputs.push(input)
    s=stepSchool(s,input)
    frames.push(s)
  }
  const guide=schoolGuide(frames,'en',inputs)!
  expect(s.events.map(e=>e.tick)).toEqual([48,142,225,372])
  for (const {key,tick} of guide.observations) {
    const marker=({ 'sign-30':'Exercise zone in',gate:'Passing the children',clear:'Children passed','sign-40':'Speed limit 40' } as Record<string,string>)[key]
    expect(cue(frames[tick-1])).not.toContain(marker)
    expect(cue(frames[tick])).toContain(marker)
    expect(cue(frames[tick])).toContain('Brake (en-brake)')
    expect(postedLimit(frames[tick].z)).toBe(key==='sign-40'?40:30)
  }
})
