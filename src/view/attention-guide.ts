import {attentionGuideText} from '../content/attention-guide-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {peltotieText} from '../content/peltotie-text'
import {attentionPhase} from '../sim/distraction'
import {crossesRestEdge,inRestArea,overlapsLeadLane,overtaking,passBody,passDistances,type OvertakingState} from '../sim/overtaking'
import type {Session} from '../sim/replay'
import {HZ,type Input} from '../sim/vehicle'
import {brakePressed} from './replay-brake'

const {map}=overtaking
const {northZ,southZ,width}=map.restArea
// Offset the amber stroke so the recorded centre trace stays visible.
const point=(x:number,z:number)=>(x+1.35).toFixed(2)+' '+z.toFixed(2)

export function attentionGuide(end:OvertakingState,frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const {hardBrake:stop,distraction}=end
  if(!stop && !distraction) return
  const text=attentionGuideText[language],copy=peltotieText[language]
  const rest=distraction?.kind==='fatigue'
  const moments:{key:string,tick:number,label:string}[]=[]
  let smallest=Infinity,closest=0,response:number|undefined
  const away:string[]=[]
  for(let i=0;i<frames.length;i++) {
    const frame=frames[i]
    if(frame.world!=='overtaking' || frame.tick!==i) continue
    const {tick,lead,distraction:d}=frame
    if(frame.speed===0 && tick>0 && frames[tick-1].speed!==0)
      moments.push({tick,key:'stop-'+tick,label:text.stop})
    if(stop && tick>=stop.startTick && tick<stop.releaseTick) {
      if(response===undefined && brakePressed(inputs,tick)) response=tick
      const {halfX,halfZ}=passBody(frame.heading)
      const gap=passDistances(frame.z,halfZ,lead.z).front
      if(overlapsLeadLane(frame.x,halfX) && frame.z>=lead.z && gap<smallest) {
        smallest=gap
        closest=tick
      }
    }
    if(d && d.engagedAt!==null && d.returnedAt===null) {
      // The first measured distance starts at the preceding position.
      const prev=frames[tick-1]
      if(!away.length) away.push('M'+point(prev.x,prev.z))
      away.push(' L'+point(frame.x,frame.z))
    }
  }
  if(closest) moments.push({tick:closest,key:'closest',label:text.closest})
  const already=stop && response===stop.startTick && brakePressed(inputs,stop.startTick-1)

  function describe(frame:OvertakingState,lines:string[],seconds:(s:number)=>string,metres:(m:number)=>string) {
    const {tick,distraction:d}=frame
    if(d?.kind==='fatigue') {
      const inside=inRestArea(frame)
      lines.push(inside ? text.bay : text.outside,text.gear+' · '+frame.gear)
      const previous=frames[tick-1]
      if(previous?.world==='overtaking' && crossesRestEdge(previous.x,frame))
        lines.push(previous.signal==='right' ? text.signalled : text.unsignalled)
      return frame.outcome==='finished' ? copy.parked : inside ? text.park : text.pullOver
    }
    lines.push(text.lead+' · '+Math.round(frame.lead.speed*3.6)+'\u00a0km/h')
    if(stop && tick>=stop.startTick) {
      if(already) lines.push(text.already)
      else if(response!==undefined && tick>=response) lines.push(text.reaction+' · '+seconds((response-stop.startTick)/HZ))
      else if(tick>=stop.releaseTick || tick===end.tick) lines.push(text.noBrake)
    }
    if(d && tick>=d.cueTick) {
      if(d.engagedAt!==null) {
        lines.push(text.away+' · '+seconds(d.awayTicks/HZ)+' / '+metres(d.awayMetres))
        if(stop && tick>=stop.startTick && d.engagedAt<=stop.startTick && (d.returnedAt===null || d.returnedAt>stop.startTick))
          return text.overlap
      } else if(attentionPhase(d,tick)==='over') lines.push(copy.unread[d.kind])
      else return text.ignore
    }
    return text.compare
  }
  return {title:rest ? text.rest : text.title,moments,describe,
    restPath:rest ? `M${map.roadHalfWidth} ${southZ} h${width} V${northZ} h${-width} Z` : '',
    awayPath:(frame:OvertakingState)=>frame.distraction?.awayTicks ? away.slice(0,frame.distraction.awayTicks+1).join('') : ''}
}
