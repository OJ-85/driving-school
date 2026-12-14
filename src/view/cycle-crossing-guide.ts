import {cyclePractice,unsignedCycleText} from '../content/cycle-crossing-practice'
import {cycleCrossingGuideText} from '../content/cycle-crossing-guide-text'
import {freeCycleCrossing as path} from '../content/free-driving'
import type {LessonLanguage} from '../content/lesson-translations'
import {schoolZoneText} from '../content/school-zone-text'
import {eventsFor} from '../learning/assessment'
import {riderFootprints} from '../sim/collisions'
import {crossingExtents,stationaryForCyclist} from '../sim/free-cyclist'
import type {FreeDriveState} from '../sim/free-driving'
import type {Session} from '../sim/replay'
import {bodyPoint,HZ,type Input} from '../sim/vehicle'
import {brakeLine,startedBraking} from './replay-brake'
import {drawTrace,positionTrace,recordedTrace,type Position} from './recorded-trace'

const bike=riderFootprints.bicycle
const draw=(id:string,d:string)=>document.getElementById(id)!.setAttribute('d',d)
const point=(p:Position)=>p.x+' '+p.z
const cleared=(f:FreeDriveState)=>f.cyclist!.x-bike.y>f.x+crossingExtents(f.heading).halfX
const passed=(f:FreeDriveState)=>f.z+crossingExtents(f.heading).halfZ<path.z-path.halfPath
type Moment={key:string,tick:number,label:string}

export function cycleCrossingGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='free-drive' || !end.cyclist) return
  const practice=cyclePractice(end.scenarioId)
  if(!practice) return
  const goal=practice.text[language].goal
  const stopped=end.cyclist.entry ? stationaryForCyclist : (speed:number)=>speed===0
  const text=cycleCrossingGuideText[language],unsigned=unsignedCycleText[language],school=schoolZoneText[language]
  const own=positionTrace(frames),traffic:Position[]=[]
  const observations:Moment[]=[],timeline:Moment[]=[]
  let previous:FreeDriveState|undefined,look:Moment|undefined
  for(const frame of frames) {
    if(frame.world!=='free-drive' || !frame.cyclist || previous?.tick===frame.tick) continue
    const {tick,cyclist:rider}=frame
    traffic[tick]={x:rider.x,z:path.z}
    if(previous) {
      const prior=previous.cyclist!
      const mark=(key:string,label:string)=>{
        const moment={tick,key,label}
        timeline.push(moment)
        observations.push(moment)
      }
      // A late glance still belongs on the replay. Only the simulator can
      // credit it, and only the unsigned exercise grades this observation.
      if(frame.gaze==='left' && previous.gaze!=='left' && !look) {
        const late=rider.entry && !rider.entry.observed
        look={key:late ? 'late' : 'look',tick,label:late ? text.late : text.look}
      }
      if(startedBraking(inputs,tick)) mark('brake-'+tick,school.brake)
      if(stopped(frame.speed)!==stopped(previous.speed)) {
        if(stopped(frame.speed)) mark('stopped-'+tick,text.stopped)
        else mark('restart-'+tick,text.restart)
      }
      if(rider.entry && !rider.entry.committed && !rider.speed && prior.speed) mark('wait',text.wait)
      if(rider.entry?.committed && !prior.entry?.committed) mark('commit',text.commit)
      if(prior.x+bike.y< -path.halfRoad && rider.x+bike.y>= -path.halfRoad) mark('entry',text.entry)
      if(!cleared(previous) && cleared(frame)) mark('clear',text.clear)
      if(!passed(previous) && passed(frame)) mark('pass',text.pass)
    }
    previous=frame
  }
  const checks=look ? [look] : [{key:'look',label:text.check,missing:text.missing}]
  const advice=new Map<number,string[]>()
  // A near miss is only confirmed after separation. Seek the minimum
  // clearance recorded by the simulator, even when the pass was not yet known.
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule+'-'+tick,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  const speed=(v:number)=>(Math.abs(v)*3.6).toLocaleString(language,{minimumFractionDigits:1,maximumFractionDigits:1})+' km/h'
  function describe(frame:FreeDriveState) {
    const rider=frame.cyclist!,entry=rider.entry
    const lines=[text.rider+' · '+speed(rider.speed)]
    let message=goal
    if(entry) {
      message=entry.committed ? unsigned.tip : unsigned.priority
      if(entry.stationaryTicks) lines.push(text.still+' · '+(entry.stationaryTicks/HZ).toLocaleString(language,{maximumFractionDigits:2})+' s')
      if(entry.committed) lines.push(text.commit)
      else if(!rider.speed) lines.push(text.wait)
    }
    if(rider.braking && rider.speed) lines.push(text.riderBrake)
    if(cleared(frame)) lines.push(text.clear)
    if(passed(frame)) message=text.done
    if(frame.tick===look?.tick) message=look.key==='late' ? text.check : text.compare
    return {reading:lines.join('\n'),label:school.speed+' '+speed(frame.speed),
      message:advice.get(frame.tick)?.join(' ') ?? message}
  }
  function project(frame:FreeDriveState) {
    const {tick,cyclist}=frame
    drawTrace('trace-player',own(tick))
    drawTrace('trace-traffic',recordedTrace(traffic,tick,1.1))
    draw('cycle-path-brake',brakeLine(frame,inputs))
    draw('cycle-path-car','M'+[[-.9,-2.2],[.9,-2.2],[.9,2.2],[-.9,2.2]].map(([x,z])=>point(bodyPoint(frame,x,z))).join(' L')+' Z')
    draw('cycle-path-rider','M'+(cyclist!.x-bike.y)+' '+(path.z-bike.x)+' h'+2*bike.y+' v'+2*bike.x+' h-'+2*bike.y+' Z')
    draw('cycle-path-look',frame.gaze==='left' ? 'M'+point(bodyPoint(frame,-1.2,-.5))+' L'+point(bodyPoint(frame,-7,-.5)) : '')
  }
  return {world:'free-drive' as const,title:end.cyclist.entry ? text.unsigned : text.signed,checks,timeline,observations,describe,project}
}
