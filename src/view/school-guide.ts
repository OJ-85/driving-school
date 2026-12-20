import type {LessonLanguage} from '../content/lesson-translations'
import {schoolSpeedLabel,schoolZoneText} from '../content/school-zone-text'
import {eventsFor} from '../learning/assessment'
import type {Session} from '../sim/replay'
import type {Input} from '../sim/vehicle'
import {brakeLine,startedBraking} from './replay-brake'
import {childrenAt,exceedsSchoolSpeed,nearChildren,postedLimit,schoolChildRanges,schoolZone,type SchoolState} from '../sim/school-zone'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const {map,triggers}=schoolZone
const el=(id:string)=>document.getElementById(id)!
const path=(id:string,d:string)=>el(id).setAttribute('d',d)

export function schoolSpeed(metresPerSecond:number,language:LessonLanguage) {
  return schoolSpeedLabel(metresPerSecond,language,[map.outerLimit,map.schoolLimit,triggers.cautionSpeed])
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
  const brakeFront:(number|undefined)[]=[]
  const ranges=schoolChildRanges(end.children)
  const rangeAt=(z:number)=>ranges.find(range=>z+2.2>=range.finish)
  let group=0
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
      if(near!==nearChildren(before.z,before.children)) {
        add((near ? 'gate' : 'clear')+(group ? '-'+group : ''),near ? text.approachingChildren+' · '+target : text.clear)
        if(!near) group++
      }
      if(startedBraking(inputs,tick)) {
        add('brake-'+tick,text.brake)
        // The pedal went down before this tick's motion, even when the
        // front bumper crosses the sign within the same simulation step.
        brakeFront[tick]=before.z-2.2
      } else brakeFront[tick]=brakeFront[before.tick]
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

  const number=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  const distance=(label:string,m:number)=>label+' · '+number.format(m)+'\u00a0m'
  function excess(speed:number,limit:number) {
    if(!exceedsSchoolSpeed(speed,limit)) return ''
    const delta=speed*3.6-limit
    return ' ('+(delta<.05 ? '< +'+number.format(.1) : '+'+number.format(delta))+' km/h)'
  }
  function lastPress(frame:SchoolState) {
    if(!rangeAt(frame.z)) return
    return brakeFront[frame.tick]
  }
  function braking(frame:SchoolState,atSign:boolean) {
    const press=lastPress(frame)
    if(press===undefined) return text.noBrake
    const offset=press-(atSign ? map.entryZ : rangeAt(frame.z)!.start)
    const where=atSign ? text.beforeSign : offset>=0 ? text.beforeZone : text.afterZone
    return distance(text.lastPress,Math.abs(offset))+' '+where
  }
  function describe(frame:SchoolState) {
    const {tick,z,speed}=frame
    const front=z-2.2,rear=z+2.2
    const range=rangeAt(z)
    const limit=postedLimit(z)
    const lines=[sign(limit)+excess(speed,limit)]
    let message=text.continueRoad
    const approachingSign=front>map.entryZ && (!range || range.start<map.entryZ)
    if(approachingSign) {
      lines.push(distance(text.toSign,front-map.entryZ))
      message=text.approach(map.schoolLimit)
    } else if(range && nearChildren(z,frame.children)) {
      lines.push(target+excess(speed,triggers.cautionSpeed),distance(text.untilClear,rear-range.finish))
      message=text.children(triggers.cautionSpeed)
    } else if(range) {
      lines.push(distance(text.toGate,front-range.start),target)
      message=text.observe
    } else if(front>map.exitZ) lines.push(text.clear,distance(text.toSign,front-map.exitZ))
    if(range) lines.push(braking(frame,approachingSign || signs.has(tick)))
    if(signs.has(tick)) message=text.compare
    return {message:advice.get(tick)?.join(' ') ?? message,label:schoolSpeed(speed,language),reading:lines.join('\n')}
  }

  function project(frame:SchoolState,metresPerPixel:number) {
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    const {roadHalfWidth:w}=map
    path('school-signs',[map.entryZ,map.exitZ].map(z=>`M0 ${z} H${w+.6}`).join(' '))
    path('school-range',ranges.map(({start,finish})=>`M${w} ${start} h.9 m-.45 0 V${finish} m-.45 0 h.9`).join(' '))
    const children=childrenAt(frame.walkingTicks,frame.children)
    path('school-children',children.map(({x,z})=>`M${x-.55} ${z} a.55 .55 0 1 0 1.1 0 a.55 .55 0 1 0 -1.1 0`).join(' '))
    path('school-brake',brakeLine(frame,inputs))
    function place(id:string,x:number,z:number,...labels:string[]) {
      const marker=el(id)
      marker.setAttribute('transform',`translate(${x} ${z}) scale(${metresPerPixel})`)
      marker.querySelectorAll('text').forEach((node,i)=>{
        if(node.textContent!==labels[i]) node.textContent=labels[i]
      })
    }
    place('school-entry',w+.6,map.entryZ,String(map.schoolLimit))
    place('school-exit',w+.6,map.exitZ,String(map.outerLimit))
    place('school-target',w+.9,(rangeAt(frame.z) ?? ranges.at(-1)!).start,text.goal,triggers.cautionSpeed+' km/h')
    const press=lastPress(frame)
    el('school-press').setAttribute('display',press!==undefined ? 'inline' : 'none')
    path('school-press-line',press!==undefined ? `M${-w} ${press} H${frame.x}` : '')
    if(press!==undefined) place('school-press',-w,press,text.pedal)
  }
  return {world:'school' as const,title:text.scene,timeline,observations,describe,project}
}
