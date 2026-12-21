import {expect,it} from 'vitest'
import {handlingText} from '../src/content/handling-text'
import type {LessonLanguage} from '../src/content/lesson-translations'
import {startPractice,stepPractice,type PracticeState} from '../src/sim/practice'
import {exitConfig,exitCyclistZ} from '../src/sim/vehicle-exit'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {handlingGuidance} from '../src/view/handling-cues'

const step=(s:PracticeState,input:Partial<Input>={})=>stepPractice(s,{...neutral,...input})
const guidance=(s:PracticeState,lang:LessonLanguage='en')=>handlingGuidance(s,lang,(name,language)=>{
  if(language!==lang) throw Error('Wrong binding language')
  return name
})!

// Use only the displayed buttons and keys, never cyclist position or the clock.
function follow(seed:number,delay:number,lang:LessonLanguage) {
  let s=startPractice('exit',30,seed)
  const copy=handlingText[lang],queue:string[]=[]
  let last='',action=''
  while(s.outcome==='driving' && s.tick<15*HZ) {
    if(s.tick%6===0){
      action=guidance(s,lang).action
      if(action===copy.open && exitCyclistZ(s.exit!,s.tick)>=exitConfig.cyclist.clearAt)
        throw Error('Prompted opening before the cyclist cleared the door')
    }
    queue.push(action)
    const cue=queue.length>delay ? queue.shift()! : ''
    const input:Partial<Input>={}
    if(cue!==last){
      if(cue.includes('(parkingBrake)'))input.parkingBrake=true
      if(cue===copy.engine)input.cabin='stop-engine'
      if(cue===copy.open)input.cabin='open-driver-door'
      if(cue===copy.leave)input.cabin='leave-vehicle'
    }
    if(cue.includes('(mirror-left)'))input.check='mirror-left'
    if(cue.includes('(shoulder-left)'))input.check='shoulder-left'
    s=step(s,input)
    last=cue
  }
  expect(s.outcome,JSON.stringify({seed,delay,last})).toBe('finished')
  expect(s.exit).toMatchObject({parkingBrake:true,engineOff:true,events:[]})
  const {mirrorTick,shoulderTick}=s.exit!.openingChecks!
  expect(mirrorTick).toBeGreaterThan(s.exit!.lastCyclistTick??0)
  expect(shoulderTick).toBeGreaterThan(mirrorTick!)
}

it.each(['fi','sv','en'] as const)('guides every cyclist starting position in %s',lang=>{
  for(let seed=0;seed<=100;seed++)for(const delay of [0,24,30,60])follow(seed,delay,lang)
},15000)

it('keeps waiting after looking away and renews stale observations before opening',()=>{
  let s=step(startPractice('exit'),{parkingBrake:true,cabin:'stop-engine'})
  s=step(s,{check:'mirror-left'})
  const wait=guidance(s)
  expect(wait.action).toContain('Wait')
  for(let i=0;i<8*HZ;i++)s=step(s)
  expect(guidance(s)).toEqual(wait)
  s=step(s,{check:'shoulder-left'})
  expect(guidance(s).action).toContain('(mirror-left)')
  s=step(s,{check:'mirror-left'})
  expect(guidance(s).action).toContain('(shoulder-left)')
  s=step(s,{check:'shoulder-left'})
  expect(guidance(s).action).toBe(handlingText.en.open)
  for(let i=0;i<exitConfig.lookSeconds*HZ;i++)s=step(s)
  expect(guidance(s).action).toContain('(mirror-left)')
  s=step(s,{parkingBrake:false})
  expect(guidance(s).action).toContain('(parkingBrake)')
})

it('does not tell the learner a cyclist is beside the door without a shoulder check',()=>{
  let s=step(startPractice('exit'),{parkingBrake:true,cabin:'stop-engine'})
  const unseen=guidance(s)
  while(exitCyclistZ(s.exit!,s.tick)>1)s=step(s)
  expect(guidance(s)).toEqual(unseen)
  s=step(s,{check:'mirror-left'})
  expect(guidance(s).action).toContain('(shoulder-left)')
  s=step(s,{check:'shoulder-left'})
  const wait=guidance(s)
  expect(wait.action).toContain('Wait')
  for(let i=0;i<2*HZ;i++)s=step(s)
  expect(guidance(s)).toEqual(wait)
  s=step(s,{check:'shoulder-left'})
  expect(guidance(s).action).toContain('(mirror-left)')
})
