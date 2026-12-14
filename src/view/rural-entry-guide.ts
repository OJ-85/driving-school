import {entryGuideText} from '../content/entry-guide-text'
import {junctionReplayText} from '../content/junction-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {ruralReview} from '../content/rural-feedback'
import {eventsFor} from '../learning/assessment'
import type {Session} from '../sim/replay'
import {ruralEntry,ruralEntryClearanceX,validEntryLook,type RuralEntryState} from '../sim/rural-entry'
import {driverEye} from '../sim/vehicle'
import {turnLabels} from './kallio-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {ruralEntryMoments} from './rural-entry-replay'

const el=(id:string)=>document.getElementById(id)!
const {map,triggers}=ruralEntry

export function ruralEntryGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='rural-entry') return
  const text=entryGuideText[language],copy=ruralReview[language],sides=junctionReplayText[language]
  const observations=ruralEntryMoments(frames,language)
  const own:Position[]=[],left:Position[]=[],right:Position[]=[]
  for(const frame of frames) {
    if(frame.world!=='rural-entry') continue
    own[frame.tick]={x:frame.x,z:frame.z}
    for(const {direction,x,z} of frame.traffic) {
      const points=direction===1 ? left : right
      points[frame.tick]={x,z}
    }
  }

  // A later look cannot replace the last observation available before entry.
  const entry=end.events.find(e=>e.rule==='look')?.tick ?? observations.find(e=>e.key==='entry')?.tick
  const before=entry===undefined ? undefined : frames[entry-1]
  const checks=entry!==undefined && before?.world==='rural-entry' ? (['left','right'] as const).map(side=>{
    const key='check-'+side
    const tick=side==='left' ? before.leftTick : before.rightTick
    if(tick!==null) {
      const status=validEntryLook(entry,tick) ? 'valid' : 'expired'
      return {key,tick,status,label:sides[side]+' · '+text[status]}
    }
    const late=frames.find(f=>f.tick>=entry && f.gaze===side && f.world==='rural-entry' && f.establishedTick===null)
    if(late) return {key,tick:late.tick,status:'late',label:sides[side]+' · '+text.late}
    return {key,status:'missing',label:sides[side],missing:sides.missing}
  }) : []
  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  const timing=text.timing(triggers.observationSeconds)

  function trafficReading(frame:RuralEntryState,direction:number) {
    const car=frame.traffic.find(actor=>actor.direction===direction)
    const label=direction===1 ? text.left : text.right
    if(!car || car.x*direction>ruralEntryClearanceX) return label+' · '+text.clear
    const metres=-car.x*direction-ruralEntryClearanceX
    return label+' · '+(metres>0 ? Math.ceil(metres)+'\u00a0m' : text.inside)+' · '+Math.round(car.speed*3.6)+'\u00a0km/h'
  }

  function describe(frame:RuralEntryState) {
    const tips=advice.get(frame.tick)
    const braking=frame.traffic.find(car=>car.braking)
    const check=checks.find(c=>c.tick===frame.tick)
    let message=frame.turn==='left' ? text.approachLeft : text.approachRight
    if(tips) message=tips.join(' ')
    else if(frame.outcome==='timeout') message=copy.timeout
    else if(braking) message=braking.direction===1 ? sides.phase.leftBraking : sides.phase.rightBraking
    else if(frame.establishedTick!==null) message=text.after
    else if(frame.tick===entry) message=sides.phase.entry
    const label=turnLabels[language].signal[frame.signal]+' · '+Math.round(frame.speed*3.6)+'\u00a0km/h'
    const reading=frame.establishedTick!==null ? copy.currentLimit(map.mainLimit) :
      [text.distance,trafficReading(frame,1),trafficReading(frame,-1)].join('\n')
    return {label,message,reading:check || frame.tick===entry ? timing+'\n'+reading : reading}
  }

  function project(frame:RuralEntryState) {
    const {tick,gaze}=frame
    drawTrace('trace-player',recordedTrace(own,tick))
    for(const [id,points,direction] of [['trace-traffic',left,1],['entry-right',right,-1]] as const) {
      const car=frame.traffic.find(actor=>actor.direction===direction)
      drawTrace(id,car ? recordedTrace(points,tick) : {past:[],future:[]})
      const brake=el(direction===1 ? 'entry-left-brake' : 'entry-right-brake')
      brake.setAttribute('d',car?.braking ? `M${car.x-direction*2.35} ${car.z-1.15} v2.3` : '')
    }
    const eye=driverEye(frame)
    const side=gaze==='left' ? -1 : gaze==='right' ? 1 : 0
    el('entry-gaze').setAttribute('d',side ? `M${eye.x} ${eye.z} L${eye.x+side*22} ${-side*map.mainHalfWidth/2}` : '')
    el('entry-edge').setAttribute('d',`M${-map.sideHalfWidth} ${map.mainHalfWidth} h${2*map.sideHalfWidth}`)
  }
  return {world:'rural-entry' as const,title:text.title,timeline,observations,checks,describe,project}
}
