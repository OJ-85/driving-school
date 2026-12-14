import type {LessonLanguage} from '../content/lesson-translations'
import {schoolZoneText} from '../content/school-zone-text'
import {eventsFor} from '../learning/assessment'
import type {Session} from '../sim/replay'
import type {Input} from '../sim/vehicle'
import {brakePressed,startedBraking} from './replay-brake'
import {childrenAt,exceedsSchoolSpeed,nearChildren,postedLimit,schoolZone,type SchoolState} from '../sim/school-zone'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const {map,triggers}=schoolZone
const path=(id:string,d:string)=>document.getElementById(id)!.setAttribute('d',d)

export function schoolSpeed(metresPerSecond:number,language:LessonLanguage) {
  const kmh=metresPerSecond*3.6
  // A tiny overshoot can otherwise round back to the exact target in the
  // caption, making a genuine speeding event look like a scoring error.
  const above=[map.outerLimit,map.schoolLimit,triggers.cautionSpeed].some(n=>exceedsSchoolSpeed(metresPerSecond,n) && kmh<n+.05)
  return schoolZoneText[language].speed+(above ? ' > ' : ' ')+kmh.toLocaleString(language,{maximumFractionDigits:1})+' km/h'
}

export function schoolGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='school') return
  const text=schoolZoneText[language]
  const target=text.target+' '+triggers.cautionSpeed+' km/h'
  const sign=(limit:number)=>text.sign+' '+limit+' km/h'
  const own:Position[]=[]
  const observations:{tick:number,key:string,label:string}[]=[]
  const signs=new Set<number>()
  let before:SchoolState|undefined
  for(const frame of frames) {
    if(frame.world!=='school' || frame.tick===before?.tick) continue
    const {tick,z,x}=frame
    own[tick]={x,z}
    if(before) {
      const add=(key:string,label:string)=>observations.push({key,tick,label:label+' · '+schoolSpeed(frame.speed,language)})
      const limit=postedLimit(z),near=nearChildren(z,frame.children)
      if(limit!==postedLimit(before.z)) {
        signs.add(tick)
        add('sign-'+limit,sign(limit))
      }
      if(near!==nearChildren(before.z,before.children)) add(near ? 'gate' : 'clear',near ? text.approachingChildren+' · '+target : text.clear)
      if(startedBraking(inputs,tick)) add('brake-'+tick,text.brake)
    }
    before=frame
  }
  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    const event=end.events[index]
    timeline.push({tick,key:event.rule+'-'+event.segment,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)

  // Each child's range starts at the front bumper and ends when the rear
  // clears the child. These two ranges overlap at the school gate.
  const start=Math.max(...end.children.map(c=>c.z))+triggers.approachDistance
  const finish=Math.min(...end.children.map(c=>c.z))-triggers.clearanceDistance
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  const distance=(label:string,m:number)=>label+' · '+number.format(m)+'\u00a0m'
  function describe(frame:SchoolState) {
    const {tick,z,speed}=frame
    const front=z-2.2,rear=z+2.2
    const lines=[sign(postedLimit(z))]
    let message=text.continueRoad
    if(front>map.entryZ) {
      lines.push(distance(text.toSign,front-map.entryZ))
      message=text.approach(map.schoolLimit)
    } else if(nearChildren(z,frame.children)) {
      lines.push(target,distance(text.untilClear,rear-finish))
      message=text.children(triggers.cautionSpeed)
    } else if(front>start) {
      lines.push(distance(text.toGate,front-start),target)
      message=text.observe
    } else if(front>map.exitZ) lines.push(text.clear,distance(text.toSign,front-map.exitZ))
    if(signs.has(tick)) message=text.compare
    return {message:advice.get(tick)?.join(' ') ?? message,label:schoolSpeed(speed,language),reading:lines.join('\n')}
  }

  function project(frame:SchoolState) {
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    const {roadHalfWidth:w}=map
    path('school-signs',[map.entryZ,map.exitZ].map(z=>`M0 ${z} H${w+.6}`).join(' '))
    path('school-range',`M${w} ${start} h.9 m-.45 0 V${finish} m-.45 0 h.9`)
    const children=childrenAt(frame.walkingTicks,frame.children)
    path('school-children',children.map(({x,z})=>`M${x-.55} ${z} a.55 .55 0 1 0 1.1 0 a.55 .55 0 1 0 -1.1 0`).join(' '))
    path('school-brake',brakePressed(inputs,frame.tick) ? `M${frame.x-1.1} ${frame.z+2.3} h2.2` : '')
  }
  return {world:'school' as const,title:text.scene,timeline,observations,describe,project}
}
