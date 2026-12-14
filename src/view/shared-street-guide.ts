import type {LessonLanguage} from '../content/lesson-translations'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {sharedStreetText} from '../content/urban-practice-text'
import {eventsFor} from '../learning/assessment'
import {collisionEngine} from '../sim/collisions'
import type {Session} from '../sim/replay'
import {endSign,sharedStreet,sharedStreetCue,sharedStreetZone,type SharedStreetState} from '../sim/shared-street'
import {bodyPoint} from '../sim/vehicle'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const {map}=sharedStreet
function insideGate(s:SharedStreetState) {
  return [-.9,.9].every(x=>[-2.2,2.2].every(z=>{
    const point=bodyPoint(s,x,z)
    return point.z<map.exitZ && Math.abs(point.x)<=map.gateHalfWidth
  }))
}

// Use the collision outlines at each tick. Centre distances overstate clearance,
// especially when a pedestrian crosses diagonally in front of the car.
function separation(s:SharedStreetState) {
  const {car,bicycle,pedestrian}=collisionEngine()
  return car.contactShape({x:s.x,y:s.z},s.heading,s.sign==='E28' ? bicycle : pedestrian,
    {x:s.actorX,y:s.actorZ},0,Math.hypot(s.x-s.actorX,s.z-s.actorZ)+1)
}

export function sharedStreetGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='shared-street') return
  const copy=sharedStreetText[language],text=sharedStreetReplayText[language]
  const bike=end.sign==='E28',yard=end.sign==='E26'
  const actor=bike ? text.rider : text.walker
  const own:Position[]=[],traffic:Position[]=[]
  const observations:{tick:number,key:string,label:string}[]=[]
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  const speed=(v:number)=>number.format(Math.abs(v)*3.6)+' km/h'
  const distance=(m:number)=>m>0 && m<.01 ? '<1 cm' : m<1 ? Math.round(m*100)+' cm' : number.format(m)+' m'
  let previous:SharedStreetState|undefined
  let closest:{tick:number,gap:number}|undefined
  let braked=false,slowed=false,resumed=false
  for(const frame of frames) {
    if(frame.world!=='shared-street' || previous?.tick===frame.tick) continue
    const {tick,x,z,actorX,actorZ}=frame
    own[tick]={x,z}
    traffic[tick]={x:actorX,z:actorZ}
    const mark=(key:string,label:string)=>observations.push({tick,key,label})
    if(tick===frame.enteredAt) mark('entry',copy.entry+' · '+frame.sign)
    if(tick===frame.startedAt) mark('start',bike ? copy.rider : copy.walker)
    if(!braked && frame.brake>0) {
      braked=true
      mark('brake',text.brake)
    }
    if(previous) {
      if(bike) {
        if(!slowed && frame.actorSpeed<previous.actorSpeed) {
          slowed=true
          mark('slow',text.slow)
        } else if(slowed && !resumed && frame.actorSpeed>previous.actorSpeed) {
          resumed=true
          mark('resume',text.resume)
        }
      } else {
        if(previous.waiting && !frame.waiting && frame.actorSpeed>0) mark('walking',text.walking)
        if(previous.actorX> -map.halfWidth && actorX<= -map.halfWidth) mark('clear',text.clear)
      }
      if(yard) {
        if(insideGate(frame) && !insideGate(previous)) mark('gate',text.gate)
        if(frame.outcome==='finished') mark('parked',text.parked)
      } else if(sharedStreetZone(previous)==='inside' && sharedStreetZone(frame)==='beyond') {
        mark('exit',text.exit+' · '+endSign[end.sign])
      }
    }
    const contact=separation(frame)
    if(contact && (!closest || contact.distance<closest.gap)) closest={tick,gap:contact.distance}
    previous=frame
  }
  if(closest && closest.gap>0 && end.startedAt!==null) {
    observations.push({tick:closest.tick,key:'closest',label:text.closest+' · '+distance(closest.gap)})
  }
  observations.sort((a,b)=>a.tick-b.tick)
  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)

  function describe(frame:SharedStreetState) {
    const gap=separation(frame)
    const label=actor+' '+speed(frame.actorSpeed)+(gap ? ' · '+text.gap+' '+distance(Math.max(0,gap.distance)) : '')
    const tips=advice.get(frame.tick)
    let message=sharedStreetCue(frame,language)
    if(tips) message=tips.join(' ')
    else if(frame.outcome==='timeout') message=copy.review
    else if(yard && frame.outcome==='finished') message=text.stop
    else if(bike && sharedStreetZone(frame)==='approach') message=text.approach
    else if(bike && sharedStreetZone(frame)==='inside') message=text.follow
    else if(!bike && frame.actorX> -1 && (frame.startedAt!==null || sharedStreetZone(frame)==='inside')) message=text.look
    return {label,message,reading:text.own+' '+speed(frame.speed)+' · '+label}
  }

  function project(frame:SharedStreetState) {
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    drawTrace('trace-traffic',recordedTrace(traffic,frame.tick,bike ? 1.4 : .9))
    const marker=document.getElementById('shared-user')!
    marker.setAttribute('cx',String(frame.actorX))
    marker.setAttribute('cy',String(frame.actorZ))
    marker.setAttribute('r',bike ? '1.2' : '.8')
    const gap=separation(frame)
    const line=gap && gap.distance>0 && gap.distance<=20 ?
      'M'+gap.point1.x+' '+gap.point1.y+' L'+gap.point2.x+' '+gap.point2.y : ''
    document.getElementById('shared-gap')!.setAttribute('d',line)
  }
  return {world:'shared-street' as const,title:end.sign+' · '+end.name,timeline,observations,describe,project}
}
