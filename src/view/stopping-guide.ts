import {assessmentText,reverseFinding} from '../content/assessment-translations'
import {cockpitGaze} from '../content/cockpit-language'
import {handlingText} from '../content/handling-text'
import {stoppingContact} from '../content/stopping-feedback'
import type {LessonLanguage} from '../content/lesson-translations'
import {reverseChecksExpired,type PracticeState} from '../sim/practice'
import type {Session} from '../sim/replay'
import {parkingClearance,stopMargins,stopTargets} from '../sim/stop-bay'
import type {Input} from '../sim/vehicle'
import {startedBraking} from './replay-brake'

const captions={
  fi:{
    gap:'Väli lähimpään viivaan',parked:'Keltainen viiva näyttää lyhimmän etäisyyden auton korista ruudun reunaan.',
    yellow:'Keltainen ruutu',blue:'Sininen ruutu',back:'Vertaa peruutuksen jarrutuskohtaa siihen, milloin koko auto mahtui siniseen ruutuun.',
    title:'Jarrutus ja pysähtyminen',paths:'Näytä tavoiteruutu ja ajolinja jarrutuksen alusta',
    inside:'Koko auto ruudussa',short:'Ruudusta puuttuu',past:'Päätyrajan yli',side:'Sivurajan yli',
    travelled:'Jarrutuksen alusta',message:'Valkoinen rengas näyttää, missä painoit jarrua. Sininen viiva seuraa auton keskikohtaa siitä eteenpäin.',
    approach:'Vertaa jarrutuksen aloituskohtaa siihen, milloin koko auto mahtui keltaiseen ruutuun.',
  },
  sv:{
    gap:'Avstånd till närmaste linje',parked:'Det gula strecket visar det kortaste avståndet från karossen till rutans kant.',
    yellow:'Gul ruta',blue:'Blå ruta',back:'Jämför var du började bromsa under backningen med när hela bilen var i den blå rutan.',
    title:'Inbromsning och stopp',paths:'Visa målrutan och körlinjen från inbromsningen',
    inside:'Hela bilen i rutan',short:'Kvar tills hela bilen är inne',past:'Över bortre kantlinjen',side:'Över sidolinjen',
    travelled:'Sedan inbromsningen började',message:'Den vita ringen visar var du tryckte på bromsen. Den blå linjen följer bilens mittpunkt därifrån.',
    approach:'Jämför var du började bromsa med när hela bilen var i den gula rutan.',
  },
  en:{
    gap:'Nearest line',parked:'The yellow line shows the shortest distance from the car body to the edge of the bay.',
    yellow:'Yellow bay',blue:'Blue bay',back:'Compare where you started braking in reverse with when the whole car entered the blue bay.',
    title:'Braking and stopping',paths:'Show the target bay and path from the start of braking',
    inside:'Whole car inside the bay',short:'Until the whole car fits',past:'Beyond the far edge',side:'Beyond the side line',
    travelled:'Since braking began',message:'The white ring marks where you pressed the brake. The blue line tracks the centre of the car from there.',
    approach:'Compare where you started braking with when the whole car entered the yellow bay.',
  },
}
const el=(id:string)=>document.getElementById(id)!

export function stoppingGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='course' || (end.drill!=='stop' && end.drill!=='combined' && end.variant!=='reverse')) return
  const parking=end.drill!=='stop'
  const impact=stoppingContact(end,language)
  const reverseOnly=end.variant==='reverse'
  // Keep the yellow stop visible during checks. Once R is selected the blue
  // bay remains the target even if the driver pulls forward to try again.
  const shift=parking ? frames.find(f=>f.world==='course' && f.phase==='reverse' && f.gear==='R')?.tick : undefined
  const targetAt=(tick:number)=>reverseOnly || (shift!==undefined && tick>=shift) ? 'blue' : 'yellow'
  const copy=captions[language],handling=handlingText[language],feedback=assessmentText[language]
  const format=new Intl.NumberFormat(language,{minimumFractionDigits:2,maximumFractionDigits:2})
  const metres=(n:number)=>(n>0 && n<.005 ? '< '+format.format(.01) : format.format(n))+' m'
  const timeline:{tick:number,key:string,label:string,view:'above'}[]=[]
  const checks:{tick:number,key:string,label:string,view:'driver'}[]=[]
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
      const target=targetAt(tick)
      if(parking && ((!prior.sawMirror && frame.sawMirror) || (!prior.sawShoulder && frame.sawShoulder))) {
        checks.push({tick,key:frame.gaze+'-'+tick,label:cockpitGaze[language][frame.gaze],view:'driver'})
      }
      if(tick===shift) add(tick,'gear',handling.gear('R'))
      if(prior.speed===0 && speed!==0) {
        add(tick,'move',speed>0?handling.forward:handling.reverse)
        if(reverseChecksExpired(prior,frame)) {
          checks.length=0
          add(tick,'reset',handling.repeatChecks)
        }
        if(tick===frame.uncheckedReverseTick) add(tick,'fault',reverseFinding(frame,language))
      } else if(tick!==shift) origin[tick]=origin[tick-1]
      if(prior.speed!==0 && !origin[tick] && startedBraking(inputs,tick)) {
        origin[tick]=tick
        add(tick,'brake',parking?copy[target]+' · '+handling.braking:handling.braking)
      }
      if(origin[tick]) travel[tick]=travel[tick-1]+Math.hypot(x-prior.x,z-prior.z)
      const current=stopMargins(frame,target),before=stopMargins(prior,target)
      if(current.inside && !before.inside) add(tick,'inside',target==='blue'?handling.blue:copy.inside)
      if(current.far<0 && before.far>=0) add(tick,'past',copy.past)
      if(prior.phase==='forward' && frame.phase==='reverse') add(tick,'stop',handling.yellow)
      else if(prior.speed!==0 && speed===0) add(tick,'stop',frame.outcome==='finished'?handling.target:handling.stop)
      if(prior.speed===0 && frame.outcome==='finished') add(tick,'target',handling.gear(frame.gear)+(parking?'':' · '+handling.target))
      if(frame.contact) add(tick,'contact',frame.contact==='edge'?feedback.edgeRule:feedback.coneRule)
    }
    prior=frame
  }

  function describe(frame:PracticeState) {
    if(impact && frame.contact) return {reading:impact.reading,label:frame.contact==='edge'?feedback.edgeRule:feedback.coneRule,message:impact.advice}
    const target=targetAt(frame.tick)
    const {near,far,side}=stopMargins(frame,target)
    const label=far<0 ? copy.past+' · '+metres(-far) : side<0 ? copy.side+' · '+metres(-side) :
      near<0 ? copy.short+' · '+metres(-near) : copy.inside
    const position=parking ? copy[target]+' · '+label : label
    const reading=origin[frame.tick] ? position+'\n'+copy.travelled+' · '+metres(travel[frame.tick]) : position
    const clearance=target==='blue' && !frame.speed ? parkingClearance(frame) : undefined
    if(clearance) return {reading:reading+'\n'+copy.gap+' · '+metres(clearance.gap),label:position,message:copy.parked}
    const message=frame.tick===frame.uncheckedReverseTick ? feedback.reverseTip :
      origin[frame.tick]?copy.message:target==='blue'?copy.back:copy.approach
    return {reading,label:position,message}
  }
  function project(frame:PracticeState) {
    const rect=el('stop-bay'),ring=el('stop-origin')
    const marker=el('stop-contact')
    marker.setAttribute('display',impact && frame.contact?'inline':'none')
    if(impact && frame.contact) marker.setAttribute('transform','translate('+impact.point.x+' '+impact.point.z+')')
    const target=targetAt(frame.tick),bay=stopTargets[target]
    const colour=target==='blue'?'#65caff':'#ffcb61'
    rect.setAttribute('x',String(bay.x-bay.width/2))
    rect.setAttribute('y',String(bay.z-bay.length/2))
    rect.setAttribute('width',String(bay.width))
    rect.setAttribute('height',String(bay.length))
    rect.setAttribute('fill',colour)
    rect.setAttribute('stroke',stopMargins(frame,target).inside?'#fff':colour)
    const gap=target==='blue' && !frame.speed ? parkingClearance(frame) : undefined
    el('parking-clearance').setAttribute('d',gap?'M'+gap.from.x+' '+gap.from.z+' L'+gap.to.x+' '+gap.to.z:'')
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
    timeline,checks,observations:[],describe,project}
}
