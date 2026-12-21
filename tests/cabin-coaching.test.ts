import {expect,it} from 'vitest'
import {cabinLabels,cockpitGaze} from '../src/content/cockpit-language'
import type {LessonLanguage} from '../src/content/lesson-translations'
import {inspectionMirrors,startPractice,stepPractice,type PracticeState} from '../src/sim/practice'
import {neutral,type Input} from '../src/sim/vehicle'
import {handlingGuidance} from '../src/view/handling-cues'

const step=(s:PracticeState,input:Partial<Input>)=>stepPractice(s,{...neutral,...input})
const guidance=(s:PracticeState,lang:LessonLanguage='en')=>handlingGuidance(s,lang,(name,language)=>language+'-'+name)!

it.each(['fi','sv','en'] as const)('guides the remaining cabin checks in any order in %s',lang=>{
  const copy=cabinLabels[lang]
  let drives=0
  function visit(s:PracticeState,remaining:Partial<Input>[]) {
    const {action,hint}=guidance(s,lang)
    const mirror=inspectionMirrors.find(id=>!s.cabin.mirrors.includes(id))
    if(!s.cabin.seat) expect(action).toContain(copy.seat)
    else if(!s.cabin.door) expect(action).toBe(copy.door)
    else if(!s.cabin.belt) expect(action).toBe(copy.belt)
    else if(mirror) {
      expect(action).toBe(cockpitGaze[lang][mirror]+' ('+lang+'-'+mirror+')')
      expect(hint).toContain(s.cabin.mirrors.length+'/3')
    } else expect(action).toBe(copy.finish)
    if(remaining.length) {
      remaining.forEach((input,i)=>visit(step(s,input),remaining.filter((_,j)=>i!==j)))
    } else if(mirror) {
      // A glance before a seat height is chosen must be repeated.
      visit(step(s,{check:mirror}),[])
    } else {
      expect(step(s,{cabin:'finish'})).toMatchObject({outcome:'finished',eventTick:null})
      drives++
    }
  }
  visit(startPractice('inspection'),[{cabin:'door'},{cabin:'seat-middle'},{cabin:'belt'},
    ...inspectionMirrors.map(check=>({check}))])
  expect(drives).toBe(720)
})

it('counts a held mirror at the new height and only prompts for the other two again',()=>{
  let s=startPractice('inspection')
  for(const cabin of ['door','belt','seat-low'] as const)s=step(s,{cabin})
  for(const check of inspectionMirrors)s=step(s,{check})
  expect(guidance(s).action).toBe('Finish inspection')
  s=step(s,{cabin:'seat-low'})
  expect(s.cabin.mirrorResetTick).toBeUndefined()
  s=step(s,{cabin:'seat-high',check:'mirror-left'})
  expect(s.cabin.mirrorResetTick).toBe(s.tick)
  expect(guidance(s).action).toContain('Interior mirror')
  expect(guidance(s).hint).toContain('1/3')
  s=step(s,{check:'mirror-right'})
  expect(guidance(s).hint).toContain('The seat height changed')
  s=step(s,{check:'mirror-center'})
  expect(guidance(s)).toEqual({action:'Finish inspection',hint:'Cabin checks complete.'})
})

it('keeps the cabin coach out of technical checks and exams',()=>{
  for(const task of ['technical','examInspection'] as const)
    expect(guidance(startPractice(task))).toBeUndefined()
})
