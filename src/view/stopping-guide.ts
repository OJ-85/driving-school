import {assessmentText} from '../content/assessment-translations'
import {course} from '../content/course-scenarios'
import {handlingText} from '../content/handling-text'
import type {LessonLanguage} from '../content/lesson-translations'
import type {PracticeState} from '../sim/practice'
import type {Session} from '../sim/replay'
import {stopMargins} from '../sim/stop-bay'
import type {Input} from '../sim/vehicle'
import {startedBraking} from './replay-brake'

const captions={
  fi:{
    title:'Jarrutus ja pysähtyminen',paths:'Näytä tavoiteruutu ja ajolinja jarrutuksen alusta',
    inside:'Koko auto ruudussa',short:'Ruudusta puuttuu',past:'Päätyrajan yli',side:'Sivurajan yli',
    travelled:'Jarrutuksen alusta',message:'Valkoinen rengas näyttää, missä painoit jarrua. Sininen viiva seuraa auton keskikohtaa siitä eteenpäin.',
    approach:'Vertaa jarrutuksen aloituskohtaa siihen, milloin koko auto mahtui keltaiseen ruutuun.',
  },
  sv:{
    title:'Inbromsning och stopp',paths:'Visa målrutan och körlinjen från inbromsningen',
    inside:'Hela bilen i rutan',short:'Kvar tills hela bilen är inne',past:'Över bortre kantlinjen',side:'Över sidolinjen',
    travelled:'Sedan inbromsningen började',message:'Den vita ringen visar var du tryckte på bromsen. Den blå linjen följer bilens mittpunkt därifrån.',
    approach:'Jämför var du började bromsa med när hela bilen var i den gula rutan.',
  },
  en:{
    title:'Braking and stopping',paths:'Show the target bay and path from the start of braking',
    inside:'Whole car inside the bay',short:'Until the whole car fits',past:'Beyond the far edge',side:'Beyond the side line',
    travelled:'Since braking began',message:'The white ring marks where you pressed the brake. The blue line tracks the centre of the car from there.',
    approach:'Compare where you started braking with when the whole car entered the yellow bay.',
  },
}
const el=(id:string)=>document.getElementById(id)!
const bay=course.stopBay

export function stoppingGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='course' || end.drill!=='stop') return
  const copy=captions[language],handling=handlingText[language],feedback=assessmentText[language]
  const format=new Intl.NumberFormat(language,{minimumFractionDigits:2,maximumFractionDigits:2})
  const metres=(n:number)=>(n>0 && n<.005 ? '< '+format.format(.01) : format.format(n))+' m'
  const timeline:{tick:number,key:string,label:string,view:'above'}[]=[]
  const add=(tick:number,key:string,label:string)=>{
    const last=timeline.at(-1)
    if(last?.tick===tick) last.label+=' · '+label
    else timeline.push({tick,key:key+'-'+tick,label,view:'above'})
  }
  // Keep the first brake press of each movement. Releasing and reapplying
  // before a full stop does not reset the measured distance.
  const origin=new Int32Array(end.tick+1),travel=new Float64Array(end.tick+1)
  const points:string[]=[]
  let prior:PracticeState|undefined
  for(const frame of frames) {
    if(frame.world!=='course') return
    const {tick,x,z,speed}=frame
    points.push(x.toFixed(3)+' '+z.toFixed(3))
    if(prior) {
      if(prior.speed===0 && speed!==0) add(tick,'move',speed>0?handling.forward:handling.reverse)
      else origin[tick]=origin[tick-1]
      if(prior.speed!==0 && !origin[tick] && startedBraking(inputs,tick)) {
        origin[tick]=tick
        add(tick,'brake',handling.braking)
      }
      if(origin[tick]) travel[tick]=travel[tick-1]+Math.hypot(x-prior.x,z-prior.z)
      const current=stopMargins(frame),before=stopMargins(prior)
      if(current.inside && !before.inside) add(tick,'inside',copy.inside)
      if(current.far<0 && before.far>=0) add(tick,'past',copy.past)
      if(prior.speed!==0 && speed===0) add(tick,'stop',frame.outcome==='finished'?handling.target:handling.stop)
      if(prior.speed===0 && frame.outcome==='finished') add(tick,'target',handling.gear(frame.gear)+' · '+handling.target)
      if(frame.contact) add(tick,'contact',frame.contact==='edge'?feedback.edgeRule:feedback.coneRule)
    }
    prior=frame
  }

  function describe(frame:PracticeState) {
    const {near,far,side}=stopMargins(frame)
    const label=far<0 ? copy.past+' · '+metres(-far) : side<0 ? copy.side+' · '+metres(-side) :
      near<0 ? copy.short+' · '+metres(-near) : copy.inside
    const reading=origin[frame.tick] ? label+'\n'+copy.travelled+' · '+metres(travel[frame.tick]) : label
    return {reading,label,message:origin[frame.tick]?copy.message:copy.approach}
  }
  function project(frame:PracticeState) {
    const rect=el('stop-bay'),ring=el('stop-origin')
    rect.setAttribute('x',String(bay.x-bay.width/2))
    rect.setAttribute('y',String(bay.z-bay.length/2))
    rect.setAttribute('width',String(bay.width))
    rect.setAttribute('height',String(bay.length))
    rect.setAttribute('stroke',stopMargins(frame).inside?'#fff':'#ffcb61')
    const first=origin[frame.tick]
    ring.setAttribute('display',first?'inline':'none')
    let path=''
    if(first) {
      ring.setAttribute('transform','translate('+points[first-1]+')')
      path='M'+points[first-1]
      for(let i=first;i<frame.tick;i+=4) if(points[i]!==points[i-1]) path+=' L'+points[i]
      path+=' L'+points[frame.tick]
    }
    el('stop-trace').setAttribute('d',path)
  }
  return {world:'course' as const,courseOverlay:'stopping' as const,title:copy.title,paths:copy.paths,
    timeline,observations:[],describe,project}
}
