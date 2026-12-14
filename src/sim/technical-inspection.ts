import {technicalChecks} from '../content/technical-checks'
import { inspectionPart } from '../content/inspection-language'
import type { LessonLanguage } from '../content/lesson-translations'
import type {CabinAction} from './vehicle'

export interface TechnicalCheck {
  topic:number
  fault:boolean
  observed:boolean
  answer?:{hold:boolean,tick:number}
}
export function assignedChecks(seed:number,all:boolean):TechnicalCheck[] {
  const bits=seed>>>0
  return Array.from({length:all?technicalChecks.length:1},(_,i)=>{
    const topic=(bits+i)%technicalChecks.length
    return {topic,fault:!!((bits>>>2)&(1<<topic)),observed:false}
  })
}
export function inspectComponent(checks:TechnicalCheck[],action:CabinAction|undefined,tick:number) {
  const index=checks.findIndex(c=>!c.answer)
  const check=checks[index]
  if(!check) return checks
  let next:TechnicalCheck
  if(action==='inspect-component' && !check.observed) next={...check,observed:true}
  else if(check.observed && (action==='approve-component' || action==='hold-component')){
    next={...check,answer:{hold:action==='hold-component',tick}}
  }else return checks
  return checks.map((c,i)=>i===index?next:c)
}
export function inspectionReading(check:TechnicalCheck, language:LessonLanguage = 'fi') {
  return inspectionPart(check.topic,language).readings[check.fault ? 1 : 0]
}

/** A decision advances the live task. In replay its picture and heading
 * stay together until the next component has actually been inspected. */
export function lastInspected(checks:readonly TechnicalCheck[]) {
  for(let i=checks.length-1;i>=0;i--) if(checks[i].observed) return checks[i]
}
