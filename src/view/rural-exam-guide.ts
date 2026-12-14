import type { LessonLanguage } from '../content/lesson-translations'
import { ruralReview } from '../content/rural-feedback'
import { ruralGuideText } from '../content/rural-guide-text'
import { ruralTourText } from '../content/rural-tour-text'
import { schoolZoneText } from '../content/school-zone-text'
import { eventsFor } from '../learning/assessment'
import type { Session } from '../sim/replay'
import { ruralMeeting, ruralPosition, ruralRoad, ruralTour, ruralTraffic, type RuralTourState } from '../sim/rural-tour'
import { bodyPoint, HZ, type Input, type Pose } from '../sim/vehicle'
import { drawTrace, sampleTrace, type Position } from './recorded-trace'
import { brakeLine, startedBraking } from './replay-brake'
import { ruralSignMoments, ruralSpeed } from './rural-tour-review'

const path=(id:string,d:string)=>document.getElementById(id)!.setAttribute('d',d)
const point=(p:Position)=>p.x.toFixed(3)+' '+p.z.toFixed(3)
const outline=(p:Pose)=>'M'+[[-.9,-2.2],[.9,-2.2],[.9,2.2],[-.9,2.2]]
  .map(([x,z])=>point(bodyPoint(p,x,z))).join(' L')+' Z'
const spacing=ruralTour.scenarios.standard.traffic[0].spacingSeconds

export function ruralExamGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='rural-tour' || end.economy || end.thaw) return
  const road=ruralRoad(end), text=ruralGuideText[language], pedals=schoolZoneText[language]
  const observations=ruralSignMoments(end,frames), timeline=[...observations]
  const last=end.tick
  // Keep only coordinates for the learner. Derive traffic on demand from
  // the same travel clock as the simulation, including across speed changes.
  const positions=new Float64Array(2*(last+1))
  const position=(tick:number)=>({x:positions[2*tick],z:positions[2*tick+1]})
  let previous=-1,meeting=0,braked=false,shownSection=-1,previousTick=-1
  for(const frame of frames) {
    if(frame.world!=='rural-tour' || frame.tick===previousTick) continue
    const {tick,distance}=frame
    previousTick=tick
    positions[2*tick]=frame.x
    positions[2*tick+1]=frame.z
    // Each multiple of the traffic interval is one passing car. Mark the
    // first tick its centre is level with or behind the learner's centre.
    const index=Math.floor((road.travelTime(distance)-(frame.trafficPhase-tick/HZ))/spacing)
    if(tick && index>previous) {
      const section=road.sectionAt(ruralPosition(frame,distance,road.pose(distance)).front)
      const marker={tick,key:'meeting-'+(++meeting),label:text.meeting+' '+meeting+' · '+road.sections[section].name}
      observations.push(marker)
      // Offer every encounter in the selector and one per section on the panel.
      if(section!==shownSection) timeline.push(marker)
      shownSection=section
    }
    previous=index
    if(tick && startedBraking(inputs,tick)) {
      const marker={tick,key:'brake-'+tick,label:braked ? pedals.brake : ruralTourText[language].brake}
      observations.push(marker)
      if(!braked) timeline.push(marker)
      braked=true
    }
  }
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule+'-'+tick,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  observations.sort((a,b)=>a.tick-b.tick)
  const number=new Intl.NumberFormat(language,{minimumFractionDigits:2,maximumFractionDigits:2})
  function describe(frame:RuralTourState) {
    const {distance,tick,speed}=frame
    const {angle,front,side,halfWidth}=ruralPosition(frame,distance,road.pose(distance))
    const section=road.sectionAt(front),{name,limit}=road.sections[section],next=road.sections[section+1]
    const margin=side-halfWidth
    const lines=[name+' · '+ruralReview[language].currentLimit(limit),
      (margin<0 ? text.across : text.margin)+' · '+number.format(Math.abs(margin))+' m']
    const [actor]=ruralTraffic(frame,65)
    if(actor) {
      const {clear,closing}=ruralMeeting(distance,speed,angle,actor)
      if(clear>=0) lines.push(text.approaching+' · '+number.format(clear)+' m · '+number.format(clear/closing)+' s')
      else if(actor.at>=distance-4.4) lines.push(text.beside)
    }
    if(next) {
      const gap=next.at-front
      const remaining=gap>=1000 ? number.format(gap/1000)+' km' : Math.ceil(gap)+' m'
      lines.push(text.next+' · '+next.limit+' km/h · '+remaining)
    }
    const slow=next && next.limit<limit && next.at-front<=250
    return {reading:lines.join('\n'),label:pedals.speed+' '+ruralSpeed(speed,language,limit)+' km/h',
      message:advice.get(tick)?.join(' ') ?? (actor && actor.at>=distance-4.4 ? text.pass : slow ? text.slow : text.keep)}
  }

  function project(frame:RuralTourState) {
    const {tick,distance}=frame
    drawTrace('trace-player',sampleTrace(position,tick,last))
    const [actor]=ruralTraffic(frame,65)
    drawTrace('trace-traffic',actor ? sampleTrace(i=>road.trafficAt(actor.time+(tick-i)/HZ),tick,last) : {past:[],future:[]})
    path('rural-brake',brakeLine(frame,inputs))
    path('rural-player',outline(frame))
    path('rural-oncoming',actor ? outline(actor) : '')
    const sign=road.sections.find(s=>s.at>0 && Math.abs(s.at-distance)<100)
    path('rural-sign',sign ? 'M'+point(road.pose(sign.at))+' L'+point(road.pose(sign.at,ruralTour.map.width/2+.6)) : '')
  }
  return {world:'rural-tour' as const,exam:true,title:text.tour,observations,timeline,describe,project}
}
