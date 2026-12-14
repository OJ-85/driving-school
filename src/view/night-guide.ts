import type {LessonLanguage} from '../content/lesson-translations'
import {nightDrivingText} from '../content/night-driving-text'
import {nightGuideText} from '../content/night-guide-text'
import {riskCueText} from '../content/risk-cue-text'
import {riskReview} from '../content/risk-feedback'
import {schoolZoneText} from '../content/school-zone-text'
import {eventsFor} from '../learning/assessment'
import {inGlareZone,nightNear,nightRange,nightRoad,nightSight,nightSlope,type NightState} from '../sim/night-road'
import type {Session} from '../sim/replay'
import {HZ,type Input} from '../sim/vehicle'
import {brakeLine,startedBraking} from './replay-brake'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const path=(id:string,d:string)=>document.getElementById(id)!.setAttribute('d',d)
const sight=(s:NightState)=>nightSight(s,s.animal?.z ?? s.walkerZ,s.animal?.x)
const gap=(s:NightState)=>s.z-s.oncomingZ

// Highlight the reporting range along the road and verges. Clip the sides
// to the animal's viewing angle where it is narrower than the roadside.
function beam(s:NightState) {
  const {x,z}=s,far=z-nightRange(s.highBeam),near=z-nightNear
  const side=nightRoad.map.halfWidth+2.5
  const left=-side,right=side
  const base=s.animal ? `L${x+nightNear*nightSlope} ${near} H${x-nightNear*nightSlope}` : `V${near} H${left}`
  const edge=s.animal ? `V${z-(right-x)/nightSlope} ${base} L${left} ${z-(x-left)/nightSlope}` : base
  return `M${left} ${far} H${right} ${edge} Z`
}

export function nightGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='night-road') return
  const text=nightGuideText[language],wild=nightDrivingText[language],lights=riskCueText[language]
  const pedals=schoolZoneText[language]
  const target=end.animal ? wild.names[end.animal.species] : text.walker
  const spotted=end.animal ? wild.spotted(target) : riskReview[language].sightingMarker
  const traffic=end.meetingTraffic ?? nightRoad.traffic
  const own:Position[]=[],other:Position[]=[]
  const observations:{tick:number,key:string,label:string}[]=[]
  let previous:NightState|undefined,braked=false
  for(const frame of frames) {
    if(frame.world!=='night-road' || previous?.tick===frame.tick) continue
    const {tick,animal,x,z}=frame
    own[tick]={x,z}
    other[tick]=animal ? {x:animal.x,z:animal.z} : {x:traffic.walker.x,z:frame.walkerZ}
    const add=(key:string,label:string)=>observations.push({key,tick,label})
    if(previous && previous.highBeam!==frame.highBeam) add('beam-'+tick,frame.highBeam ? lights.high : lights.low)
    if(!animal) {
      if(inGlareZone(gap(frame)) && (!previous || !inGlareZone(gap(previous)))) add('glare-zone',text.glareZone)
      if(previous && gap(previous)>0 && gap(frame)<=0) add('met',text.met)
    }
    const status=sight(frame),wasVisible=previous && sight(previous)==='visible'
    if(status==='visible' && !wasVisible) add('visible-'+tick,text.open)
    if(status!=='visible' && wasVisible) add('hidden-'+tick,text.close+' · '+text.status[status])
    if(tick===frame.spottedTick) add('spotted',spotted)
    else if(frame.spottedTick===null && inputs[tick-1]?.spotHazard && !inputs[tick-2]?.spotHazard)
      add('rejected-'+tick,text.rejected+' · '+text.status[status])
    if(startedBraking(inputs,tick)) {
      add('brake-'+tick,braked ? pedals.brake : wild.brake)
      braked=true
    }
    if(tick===animal?.startedAt) add('moved',wild.moved(target))
    if(tick===animal?.clearedAt) add('cleared',wild.cleared(target))
    previous=frame
  }
  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)

  const number=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  const time=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  const distance=(metres:number)=>metres<=0 ? text.status.passed : number.format(metres)+' m'
  function describe(frame:NightState) {
    const {tick,animal,highBeam,spottedTick}=frame
    const status=sight(frame),ahead=frame.z-other[tick].z,range=nightRange(highBeam)
    // Keep a rejected report just outside the range distinct from an accepted
    // one at the boundary, even when both would round to the same tenth.
    const metres=status==='far' && ahead<range+.05 ? '> '+range+' m' :
      status==='near' && ahead>=nightNear-.05 ? '< '+nightNear+' m' : distance(ahead)
    const lines=[
      highBeam ? lights.high : lights.low,
      text.range+' '+nightNear+'–'+range+'\u00a0m',
      target+' · '+metres,
    ]
    if(status!=='passed' && (status!=='visible' || spottedTick===null)) lines.push(text.status[status])
    if(spottedTick!==null) lines.push(text.recorded+' · '+time.format(spottedTick/HZ)+' s')
    else if(inputs[tick-1]?.spotHazard) lines.push(text.rejected)
    if(!animal) lines.push(wild.other+' · '+distance(gap(frame)))
    const message=animal ? text.watch : inGlareZone(gap(frame)) ? text.dip : text.look
    return {message:advice.get(tick)?.join(' ') ?? message,reading:lines.join('\n'),
      label:pedals.speed+' '+number.format(frame.speed*3.6)+' km/h'}
  }

  function project(frame:NightState) {
    const {tick,animal}=frame
    drawTrace('trace-player',recordedTrace(own,tick))
    drawTrace('trace-traffic',recordedTrace(other,tick,animal ? 1.6 : 1))
    path('night-beam',beam(frame))
    path('night-car',`M${frame.x-1.1} ${frame.z+2.3} v-4 l.6 -.6 h1 l.6 .6 v4 Z`)
    path('night-brake',brakeLine(frame,inputs))
    const marker=document.getElementById('night-target')!
    marker.setAttribute('cx',String(other[tick].x))
    marker.setAttribute('cy',String(other[tick].z))
    marker.setAttribute('r',animal ? '1.8' : '1')
    marker.setAttribute('stroke',sight(frame)==='visible' ? '#8ee8ff' : '#fff')
    const car=animal ? '' : `M${traffic.oncoming.x-1.3} ${frame.oncomingZ-2.6} h2.6 v5.2 h-2.6 Z`
    path('night-oncoming',car)
    document.getElementById('night-oncoming')!.setAttribute('stroke',
      frame.highBeam && inGlareZone(gap(frame)) ? '#ff694b' : '#fff')
  }
  return {world:'night-road' as const,title:text.title,timeline,observations,describe,project}
}
