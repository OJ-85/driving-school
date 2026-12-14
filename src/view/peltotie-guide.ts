import {cockpitGaze} from '../content/cockpit-language'
import type {LessonLanguage} from '../content/lesson-translations'
import {peltotieGuideText} from '../content/peltotie-guide-text'
import {ruralCueText} from '../content/rural-cue-text'
import {eventsFor} from '../learning/assessment'
import {overtaking,passBody,passDistances,passWindow,recentPassCheck,type OvertakingState} from '../sim/overtaking'
import type {Session} from '../sim/replay'
import {bodyPoint,driverEye,type Input} from '../sim/vehicle'
import {attentionGuide} from './attention-guide'
import {peltotieMoments} from './peltotie-review'
import {brakeLine} from './replay-brake'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const {triggers,spawn}=overtaking
const el=(id:string)=>document.getElementById(id)!
type Check={key:string,label:string,status:'valid'|'expired'|'late'|'missing',tick?:number,missing?:string}

export function peltotieGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='overtaking') return
  const text=peltotieGuideText[language],gazes=cockpitGaze[language]
  const observations=peltotieMoments(end,frames,language,inputs)
  const attention=attentionGuide(end,frames,language,inputs)
  if(attention) observations.push(...attention.moments)
  const own:Position[]=[],lead:Position[]=[],traffic:Position[][]=[]
  const checks:Check[]=[]
  const decisions=new Map<number,ReturnType<typeof passWindow>>()
  const returnPositions=new Map<number,number>()
  let previous:OvertakingState|undefined

  function check(frame:OvertakingState,key:string,at:number|null,kind:'mirror-left'|'shoulder-left'|'return') {
    const back=kind==='return'
    const name=back ? text.mirror : gazes[kind]
    let tick=at
    if(tick===null) {
      // Only a glance during this manoeuvre can be a late attempt.
      for(let i=frame.tick;i<frames.length;i++) {
        const f=frames[i]
        if(f.world!=='overtaking' || f.phase!==frame.phase) break
        if(back ? f.gaze==='mirror-right' || f.gaze==='mirror-center' : f.gaze===kind) {
          tick=f.tick
          break
        }
      }
    }
    if(tick===null) {
      checks.push({key,status:'missing',label:name,missing:text.missing})
      return
    }
    const status=at===null ? 'late' : recentPassCheck(frame.tick,at) ? 'valid' : 'expired'
    const label=back ? gazes[frames[tick].gaze] : name
    checks.push({key,tick,status,label:label+' · '+text[status]})
  }

  for(const frame of frames) {
    if(frame.world!=='overtaking' || previous?.tick===frame.tick) continue
    const {tick,x,z,phase}=frame
    own[tick]={x,z}
    lead[tick]={x:spawn.x,z:frame.lead.z}
    // The nearest car leaves the array first. Index from the far end so
    // the two oncoming routes never join when that happens.
    frame.oncoming.forEach((car,i)=>{
      const index=frame.oncoming.length-1-i
      const path=traffic[index] ??= []
      path[tick]={x:-spawn.x,z:car.z}
    })
    if(previous) {
      if(phase==='outbound' && previous.phase==='home') {
        check(frame,'mirror-'+tick,previous.leftMirror,'mirror-left')
        check(frame,'shoulder-'+tick,previous.leftShoulder,'shoulder-left')
      }
      if(phase==='returning' && previous.phase!=='returning' && frame.reachedLeft)
        check(frame,'back-'+tick,previous.backMirror,'return')
      if(frame.reachedLeft && !previous.reachedLeft) {
        decisions.set(tick,passWindow(z,passBody(frame.heading).halfZ,previous))
        observations.push({tick,key:'entry-'+tick,label:text.entry})
      }
      if(phase==='returning') returnPositions.set(tick,previous.lead.z)
    }
    previous=frame
  }

  observations.sort((a,b)=>a.tick-b.tick)
  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  const metres=(m:number)=>number.format(m)+'\u00a0m'
  const seconds=(s:number)=>number.format(Math.max(0,s))+'\u00a0s'

  function describe(frame:OvertakingState) {
    const {tick,z,phase,lead,oncoming}=frame
    const {halfZ,cos}=passBody(frame.heading)
    const {front,rear}=passDistances(z,halfZ,returnPositions.get(tick) ?? lead.z)
    const next=oncoming.find(car=>car.z<z)
    const gap=front>=0 ? text.ahead+' · '+metres(front) : rear>=0 ? text.behind+' · '+metres(rear) : text.beside
    const lines=[gap]
    const target=front>=0 ? triggers.followingSeconds : triggers.returnSeconds
    const speed=front>=0 ? frame.speed*cos : lead.speed
    if((front>=0 || rear>=0) && speed>0)
      lines.push(text.target+' · '+seconds(target)+' / '+metres(target*speed))
    const tips=advice.get(tick)
    const label=Math.round(frame.speed*3.6)+'\u00a0km/h · '+gazes[frame.gaze]
    if(attention) {
      if(frame.distraction?.kind==='fatigue') lines.length=0
      const message=attention.describe(frame,lines,seconds,metres)
      return {message:tips?.join(' ') ?? message,label,reading:lines.join('\n')}
    }
    lines.push(next ? text.oncoming+' · '+metres(Math.max(0,z-next.z-halfZ-2.2)) : text.clear)
    const decision=decisions.get(tick)
    if(decision && Number.isFinite(decision.available)) {
      lines.push(text.estimate,text.available+' · '+seconds(decision.available),text.needed+' · '+seconds(decision.needed))
    }

    const glance=checks.find(c=>c.tick===tick)
    let message=text.check
    if(tips) message=tips.join(' ')
    else if(glance) message=glance.key.startsWith('back-') ? text.back(triggers.checkSeconds) : text.timing(triggers.checkSeconds)
    else if(frame.solid) message=ruralCueText[language].meet
    else if(decision && Number.isFinite(decision.available)) message=text.compare
    else if(frame.passed) message=text.returned
    else if(phase==='passing' || phase==='returning') message=rear>=0 ? text.pass : text.besidePass
    else if(frame.outcome==='finished') message=text.follow
    return {message,label,reading:lines.join('\n')}
  }

  function project(frame:OvertakingState) {
    const {tick,z,gaze}=frame
    drawTrace('trace-player',recordedTrace(own,tick))
    drawTrace('trace-traffic',recordedTrace(lead,tick))
    for(const [index,id] of ['pass-far','pass-near'].entries()) {
      const points=traffic[index]
      drawTrace(id,points?.[tick] ? recordedTrace(points,tick) : {past:[],future:[]})
    }
    const half=passBody(frame.heading).halfZ
    const leadZ=returnPositions.get(tick) ?? frame.lead.z
    const sign=Math.sign(leadZ-z)
    const start=z+sign*half,finish=leadZ-sign*2.2
    const length=finish-start
    el('pass-gap').setAttribute('d',frame.distraction?.kind!=='fatigue' && length*sign>0 ?
      `M4.2 ${start} h1.6 m-.8 0 V${finish} m-.8 0 h1.6` : '')
    const eye=driverEye(frame)
    const side=gaze==='mirror-left' || gaze==='shoulder-left' ? -1 : gaze==='mirror-right' ? 1 : 0
    const target=bodyPoint(frame,side*(gaze==='shoulder-left' ? 8 : 3.8),gaze==='shoulder-left' ? 3 : 14)
    el('pass-look').setAttribute('d',side || gaze==='mirror-center' ? `M${eye.x} ${eye.z} L${target.x} ${target.z}` : '')
    el('pass-rest').setAttribute('d',attention?.restPath ?? '')
    el('pass-away').setAttribute('d',attention?.awayPath(frame) ?? '')
    el('pass-pedal').setAttribute('d',brakeLine(frame,inputs))
    el('pass-lead-brake').setAttribute('d',frame.lead.braking ? `M${spawn.x-1.1} ${frame.lead.z+2.3} h2.2` : '')
    const brake=frame.oncoming.find(car=>car.braking)
    el('pass-brake').setAttribute('d',brake ? `M${-spawn.x-1.1} ${brake.z-2.3} h2.2` : '')
  }
  return {world:'overtaking' as const,title:attention?.title ?? (end.solid ? text.meet : text.title),timeline,observations,checks,describe,project}
}
