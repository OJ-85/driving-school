import { bendFinding, bendText } from '../content/bend-feedback'
import { handlingText } from '../content/handling-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { riskCourseText } from '../content/risk-course-text'
import { riskCueText } from '../content/risk-cue-text'
import { riskReview } from '../content/risk-feedback'
import type { PracticeState } from '../sim/practice'
import type { Session } from '../sim/replay'
import type { Input } from '../sim/vehicle'
import { startedBraking } from './replay-brake'
import { drawTrace, positionTrace } from './recorded-trace'

export function bendMoments(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const timeline:{tick:number,key:string,label:string,view:'above'}[]=[]
  const risk=riskCourseText[language]
  let steering=false, straight=false
  for(let i=1;i<frames.length;i++) {
    const frame=frames[i],previous=frames[i-1]
    if(frame.world!=='course' || !frame.cornerRun || previous.tick===frame.tick) continue
    const {tick,cornerRun:run}=frame
    const add=(key:string,label:string)=>timeline.push({tick,key,label,view:'above'})
    if(previous.speed && startedBraking(inputs,tick)) add('brake-'+tick,handlingText[language].braking)
    if(!steering && inputs[tick-1]?.steer) {
      steering=true
      add('steer',bendText[language].steer)
    }
    if(run.entry?.tick===tick) add('entry',risk.entry)
    if(run.ruts?.firstChange===tick) add('ruts',risk.contact)
    if(!straight && run.entry && previous.x<0 && frame.x>=0) {
      straight=true
      add('straight',risk.straight)
    }
    const contact=bendFinding(run,language)
    if(contact) add('contact',contact.title)
    if(frame.outcome==='finished') add('finish',risk.finish)
  }
  return timeline
}

export function bendGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='course' || !end.cornerRun) return
  const text=bendText[language],risk=riskReview[language]
  const timeline=bendMoments(frames,language,inputs)
  const trace=positionTrace(frames)
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  function describe(frame:PracticeState) {
    const run=frame.cornerRun!
    const contact=bendFinding(run,language)
    const phase=frame.z>=0 ? 'approach' : frame.x>=0 ? 'exit' : 'bend'
    const reading=[frame.gear+' · '+text.speed+' '+number.format(Math.abs(frame.speed)*3.6)+' km/h']
    if(run.entry) reading.push(risk.entrySpeed(number.format(run.entry.speedKmh)))
    if(run.ruts) reading.push(riskCueText[language].ruts(run.ruts.onFloor))
    const label=contact?.title ?? (frame.outcome==='finished' ? riskCourseText[language].finish : text[phase])
    return {label,reading:reading.join('\n'),message:contact?.tip ?? text.line}
  }
  function project(frame:PracticeState) {
    drawTrace('bend-trace',trace(frame.tick))
    const point=frame.cornerRun?.contact?.point
    const marker=document.getElementById('bend-contact')!
    marker.setAttribute('display',point?'inline':'none')
    if(point) marker.setAttribute('transform','translate('+point.x+' '+point.z+')')
  }
  return {world:'course' as const,courseOverlay:'bend' as const,title:text.title,paths:text.paths,
    timeline,observations:[],describe,project}
}
