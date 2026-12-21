import {avoidanceText} from '../content/avoidance-feedback'
import {practiceTrack} from '../content/course-scenarios'
import {handlingText} from '../content/handling-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {assistActivity,riskCourseText} from '../content/risk-course-text'
import {steeringFinding} from '../content/steering-feedback'
import type {PracticeState} from '../sim/practice'
import type {Session} from '../sim/replay'
import {clearedBypass} from '../sim/risk-track-guidance'
import type {Input} from '../sim/vehicle'
import {startedBraking} from './replay-brake'
import {riskTrace} from './risk-trace'

export function avoidanceMoments(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const timeline:{tick:number,key:string,label:string,view:'above'}[]=[]
  const risk=riskCourseText[language],copy=handlingText[language],text=avoidanceText[language]
  let clear=false
  for(let i=1;i<frames.length;i++) {
    const frame=frames[i],previous=frames[i-1]
    if(frame.world!=='course' || previous.world!=='course' || previous.tick===frame.tick) continue
    const {tick}=frame
    const add=(key:string,label:string)=>timeline.push({tick,key,label,view:'above'})
    if(previous.speed && startedBraking(inputs,tick)) add('brake-'+tick,copy.braking)
    if(frame.avoidanceStart?.tick===tick) add('steer',risk.steer)
    // The gate counter advances at the centre line. The rear can still clip a cone.
    if(frame.gatesPassed>previous.gatesPassed) add('centre-'+frame.gatesPassed,text.crossing(frame.gatesPassed))
    if(!clear && clearedBypass(frame)) {
      clear=true
      add('clear',copy.gate(1))
    }
    const fault=steeringFinding(frame,language)
    if(fault) add(frame.contact?'contact':'miss',fault.title)
    if(frame.outcome==='finished') add('finish',copy.gate(2)+' · '+risk.finished)
  }
  return timeline
}

export function avoidanceGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='course' || end.drill!=='avoidance') return
  const text=avoidanceText[language],risk=riskCourseText[language]
  const timeline=avoidanceMoments(frames,language,inputs)
  const clear=timeline.find(m=>m.key==='clear')?.tick
  const trace=riskTrace(frames)
  const gates=practiceTrack(undefined,true).marks
  const speed=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  function describe(frame:PracticeState) {
    const fault=steeringFinding(frame,language)
    const returning=clearedBypass(frame)
    const done=frame.outcome==='finished'
    const label=fault?.title ?? (done?risk.finished:frame.tick===clear?text.clear:returning?text.back:text.bypass)
    const tip=frame.gatesPassed===2 ? text.finish : returning ? text.returnLine : frame.gatesPassed ? text.hold : text.approach
    const activity=frame.assists && assistActivity(frame.assists,language)
    const reading=[frame.gear,speed.format(Math.abs(frame.speed)*3.6)+' km/h',activity].filter(Boolean).join(' · ')
    return {label,reading,message:fault?.tip ?? (done?text.line:tip+' '+text.line)}
  }
  function project(frame:PracticeState) {
    const fault=steeringFinding(frame,language)
    trace(frame.tick,fault?.point,gates[fault?.gate ?? (clearedBypass(frame)?1:0)])
  }
  return {world:'course' as const,courseOverlay:'risk' as const,title:text.title,paths:text.paths,
    timeline,observations:[],describe,project}
}
