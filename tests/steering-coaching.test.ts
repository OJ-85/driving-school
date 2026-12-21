import {beforeAll,expect,it} from 'vitest'
import type {LessonLanguage} from '../src/content/lesson-translations'
import type {Action} from '../src/controls/bindings'
import {keyboardSteer} from '../src/controls/steering'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {course,startPractice,stepPractice} from '../src/sim/practice'
import {stopMargins} from '../src/sim/stop-bay'
import {neutral} from '../src/sim/vehicle'
import {handlingGuidance} from '../src/view/handling-cues'

beforeAll(prepareCourseCollisions)

function drive(lang:LessonLanguage,interval:number,delay:number,pedal:true|number,pauseAt?:number) {
  let s=startPractice('steering')
  const pending:string[]=[],seen=new Set<number>()
  const analog=typeof pedal==='number'
  let cue='',last='',steer=0,paused=false
  while(s.outcome==='driving' && s.tick<3600) {
    if(s.tick%interval===0) {
      const guide=handlingGuidance(s,lang,(name,language)=>{
        if(language!==lang) throw Error('Wrong binding language')
        return name
      })!
      if(!seen.has(s.gatesPassed)) {
        const words={
          fi:['1. portille','2. portille','keskelle'],
          sv:['till port 1','till port 2','till rutans mitt'],
          en:['to gate 1','to gate 2','to the centre'],
        }
        expect(guide.hint).toContain(words[lang][s.gatesPassed])
        seen.add(s.gatesPassed)
      }
      cue=guide.action
      if(!paused && pauseAt===s.gatesPassed) {
        cue='(brake)'
        paused=s.speed===0
      }
    }
    pending.push(cue)
    const current=pending.length>delay ? pending.shift()! : ''
    const on=(key:Action)=>current.includes('('+key+')')
    const direction=on('steerRight')?1:on('steerLeft')?-1:0
    steer=analog ? direction : keyboardSteer(steer,direction,s.speed)
    s=stepPractice(s,{...neutral,gas:on('gas') && pedal,brake:on('brake'),steer,analog:analog||undefined,
      selectGear:on('drive') && !last.includes('(drive)')?'D':undefined})
    last=current
  }
  expect(s.outcome,JSON.stringify({interval,delay,pedal,last})).toBe('finished')
  expect(s).toMatchObject({gatesPassed:2,gear:'D',speed:0,contact:null,eventTick:null})
  expect(stopMargins(s,'steering').inside).toBe(true)
  expect(paused).toBe(pauseAt!==undefined)
}

it.each(['fi','sv','en'] as const)('guides both gates and the stop with the displayed controls in %s',lang=>{
  for(const pedal of [true,1,.5] as const)for(const interval of [1,6,12])for(const delay of [0,12,24,30])
    drive(lang,interval,delay,pedal)
},15000)

it('resumes after stopping just beyond either gate',()=>{
  for(const gate of [1,2])for(const pedal of [true,1] as const)drive('sv',6,24,pedal,gate)
})

it('asks for a stop before a retry if the car passes the bay or cannot finish straight',()=>{
  const {x,z}=course.steeringBay
  for(const pose of [{x,z:z-3},{x:x+2,z},{x,z,heading:.35}]) {
    const s={...startPractice('steering'),gear:'D' as const,gatesPassed:2,...pose}
    const cue=(speed:number)=>handlingGuidance({...s,speed},'en',key=>key)!.action
    expect(cue(1)).toBe('Brake now (brake).')
    expect(cue(0)).toBe('Try again (retry).')
  }
})
