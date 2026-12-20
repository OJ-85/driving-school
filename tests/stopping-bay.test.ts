import {beforeAll,expect,it} from 'vitest'
import {drills} from '../src/content/course-scenarios'
import {defaultLabel} from '../src/controls/bindings'
import {assess} from '../src/learning/assessment'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {startPractice,stepPractice,type PracticeState} from '../src/sim/practice'
import {newRecording} from '../src/sim/replay'
import {stopMargins,stopPrompt} from '../src/sim/stop-bay'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {handlingCue} from '../src/view/handling-cues'
import {stoppingGuide} from '../src/view/stopping-guide'
import {replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)

function drive(control:(s:PracticeState)=>Partial<Input>) {
  const record=newRecording(85,drills.stop.id)
  let state=startPractice('stop')
  while(state.outcome==='driving' && state.tick<2000) {
    const input={...neutral,...(state.tick===0 ? {brake:true,selectGear:'D' as const} : control(state))}
    record.inputs.push(input)
    state=stepPractice(state,input)
  }
  return {state,record,frames:replayDrive({state,record})}
}

for(const analog of [false,true]) it.each([1.5,2.4,6,9])('stops inside the bay at %s m/s with analog='+analog,speed=>{
  for(const step of [1,8,16,24]) {
    let brake=false
    const {state}=drive(s=>{
      if(s.tick%step===0) brake=stopPrompt(s)
      return {brake,gas:!brake && s.speed<speed,analog:analog||undefined}
    })
    expect(state).toMatchObject({outcome:'finished',speed:0,gear:'D',contact:null})
    expect(stopMargins(state).inside).toBe(true)
    expect(assess(state).events).toEqual([])
  }
})

it.each([0,HZ/4,HZ/2])('fits the whole car after braking %s ticks after the first visible cue at full speed',delay=>{
  let prompt:number|undefined
  const {state}=drive(s=>{
    if(prompt===undefined && handlingCue(s,'fi',defaultLabel).startsWith('Jarruta nyt')) prompt=s.tick
    const brake=prompt!==undefined && s.tick>=prompt+delay
    return {brake,gas:!brake}
  })
  expect(prompt).toBeDefined()
  expect(stopMargins(state).inside).toBe(true)
  expect(state).toMatchObject({outcome:'finished',speed:0,gear:'D',contact:null})
  expect(assess(state).events).toEqual([])
})

it('measures from the frame before the pedal press and ignores selecting D at rest',()=>{
  const {frames,record,state}=drive(s=>({brake:s.tick>=280,gas:s.tick<280}))
  const guide=stoppingGuide(frames,'en',record.inputs)!
  expect(guide.timeline.filter(m=>m.key.startsWith('brake-')).map(m=>m.tick)).toEqual([281])
  expect(guide.describe(frames[280]).reading).not.toContain('Since braking')
  const entered=frames.findIndex(f=>stopMargins(f).inside)
  expect(guide.timeline.find(m=>m.key.startsWith('inside-'))?.tick).toBe(entered)
  expect(guide.timeline.at(-1)).toMatchObject({tick:state.tick,label:'Stopped in the target bay',view:'above'})
  expect(guide.describe(state).reading).toBe('Whole car inside the bay\nSince braking began · '+(frames[280].z-state.z).toFixed(2)+' m')
  for(const [language,cue] of [['fi','Jarruta nyt'],['sv','Bromsa nu'],['en','Brake now']] as const) {
    expect(handlingCue(frames[279],language,()=> 'TestKey')).toContain(cue+' (TestKey)')
  }
})

it('shows only the current movement after a short stop and ignores reapplying the pedal during it',()=>{
  const {frames,record,state}=drive(s=>{
    if(s.tick<240) return {gas:true}
    if(s.tick<326) return {brake:s.tick!==260}
    const brake=stopPrompt(s)
    return {brake,gas:!brake}
  })
  expect(state.outcome).toBe('finished')
  const guide=stoppingGuide(frames,'en',record.inputs)!
  const stops=guide.timeline.filter(m=>m.key.startsWith('stop-'))
  const brakes=guide.timeline.filter(m=>m.key.startsWith('brake-'))
  expect(stops).toHaveLength(2)
  expect(brakes).toHaveLength(2)
  expect(guide.describe(frames[stops[0].tick]).reading).toContain('Until the whole car fits')
  expect(guide.describe(frames[brakes[1].tick-1]).reading).not.toContain('Since braking')
  expect(guide.describe(state).reading).toContain((frames[brakes[1].tick-1].z-state.z).toFixed(2)+' m')
})

it('distinguishes overshooting from stopping short and allows correcting before finishing in D',()=>{
  const {frames,record,state}=drive(s=>{
    if(s.tick<310) return {gas:true}
    if(s.tick<400) return {brake:true}
    if(s.tick===400) return {brake:true,selectGear:'R'}
    const brake=stopPrompt(s) || stopMargins(s).inside
    return brake && !s.speed ? {brake,selectGear:'D'} : {brake,gas:!brake}
  })
  expect(state.outcome).toBe('finished')
  expect(handlingCue(frames[400],'en',defaultLabel)).toMatch(/far edge.*select R/)
  expect(handlingCue(frames[401],'en',defaultLabel)).toContain('mirrors and blind spots')
  const guide=stoppingGuide(frames,'sv',record.inputs)!
  expect(guide.describe(frames[400]).reading).toMatch(/Över bortre kantlinjen · 1,55 m/)
  expect(guide.timeline.filter(m=>m.key.startsWith('past-'))).toHaveLength(1)
  expect(guide.timeline.filter(m=>m.key.startsWith('inside-'))).toHaveLength(2)
  expect(guide.timeline.at(-1)).toMatchObject({tick:state.tick,label:'D valt · Stopp i målrutan'})
  expect(guide.describe(state).reading).toContain('Hela bilen i rutan')
})

it('does not invent a brake point or stop for an uninterrupted run off the course',()=>{
  const {frames,record,state}=drive(()=>({gas:true}))
  expect(state.contact).toBe('edge')
  const guide=stoppingGuide(frames,'fi',record.inputs)!
  expect(guide.timeline.at(-1)).toMatchObject({tick:state.tick,label:'Osuma radan reunaan'})
  expect(guide.timeline.some(m=>/^(brake|stop)-/.test(m.key))).toBe(false)
  expect(guide.describe(state).reading).not.toContain('Jarrutuksen alusta')
  expect(stopMargins({x:1,z:-10,heading:Math.PI/4}).side).toBeLessThan(0)
})
