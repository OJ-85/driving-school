import {examRoadText} from '../content/exam-road-text'
import {cockpitGaze} from '../content/cockpit-language'
import {junctionReplayText} from '../content/junction-replay-text'
import {examFile,examVariants} from '../content/exam-scenarios'
import type {LessonLanguage} from '../content/lesson-translations'
import {residentialExamText} from '../content/residential-exam-text'
import {ruralReview} from '../content/rural-feedback'
import {schoolZoneText} from '../content/school-zone-text'
import {eventsFor} from '../learning/assessment'
import {pedestrianRadius} from '../sim/collisions'
import {roadPose,route,streetIndex} from '../sim/exam-road'
import type {RouteState} from '../sim/exam-route'
import type {Session} from '../sim/replay'
import {childrenAt,nearChildren} from '../sim/school-zone'
import {bodyPoint,type Input} from '../sim/vehicle'
import {exitConfig,exitFrame} from '../sim/vehicle-exit'
import {brakeLine,startedBraking} from './replay-brake'
import {cyclistStatus,doorChecks,projectExit} from './exit-guide'
import {drawTrace,positionTrace,sampleTrace,type Position} from './recorded-trace'
import {ruralSpeed} from './rural-tour-review'

const {triggers,spawn}=examFile
const path=(id:string,d:string)=>document.getElementById(id)!.setAttribute('d',d)
const point=(p:Position)=>p.x+' '+p.z
const line=(at:number)=>'M'+point(roadPose(at))+' L'+point(roadPose(at,4.1))
const ring=(p:Position)=>'M'+point(p)+' m-.65 0 a.65 .65 0 1 0 1.3 0 a.65 .65 0 1 0 -1.3 0'
const clearX=spawn.x-.9-pedestrianRadius
const school=(s:RouteState)=>nearChildren(route.schoolGate-s.distance,examVariants[s.variant].traffic.children,triggers)
type Marker={key:string,tick:number,label:string,view?:'driver'|'above'}
type TimelineEntry=Marker|{key:string,label:string,missing:string,tick?:undefined}

export function examSpeed(frame:RouteState,language:LessonLanguage) {
  const threshold=frame.parking ? undefined : school(frame) ? triggers.cautionSpeed :
    route.streets[streetIndex(frame.distance+2.2)].limit
  return ruralSpeed(frame.speed,language,threshold)+' km/h'
}

export function residentialExamGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='exam-road') return
  const text=residentialExamText[language],copy=examRoadText[language],signs=schoolZoneText[language]
  const observations:Marker[]=[],timeline:TimelineEntry[]=[]
  const reverseChecks=new Map<string,{tick:number,label:string}>()
  let doorTick=0,reverseTick=0
  const own=positionTrace(frames),last=end.tick
  // Store lateral coordinates only during the encounter. Include stationary
  // ticks when the pedestrian had to wait for the car.
  const walks=end.walkers.map(w=>({startX:w.startX,first:-1,x:[] as number[]}))
  let previous:RouteState|undefined
  for(const frame of frames) {
    if(frame.world!=='exam-road' || frame.tick===previous?.tick) continue
    const {tick,distance,parking}=frame
    const mark=(key:string,label:string,show=true,view?:Marker['view'])=>{
      const marker={key,label,tick,view}
      observations.push(marker)
      if(show) timeline.push(marker)
    }
    if(previous) {
      if(startedBraking(inputs,tick)) mark('brake-'+tick,signs.brake,false)
      const before=previous.distance+2.2,front=distance+2.2
      const section=streetIndex(front)
      if(section!==streetIndex(before)) {
        const {name,limit}=route.streets[section]
        mark('sign-'+section,name+' · '+limit+' km/h',limit<route.streets[section-1].limit)
      }
      for(const [i,w] of frame.walkers.entries()) {
        const prior=previous.walkers[i],walk=walks[i]
        if(walk.first<0 && w.x!==prior.x) {
          walk.first=tick
          mark('walker-'+i,text.walker+' · '+route.streets[streetIndex(w.at)].name)
        }
        if(walk.first>=0 && prior.x> -5.4) walk.x.push(w.x)
        if(prior.x>=clearX && w.x<clearX) mark('clear-'+i,text.free,false)
      }
      for(const [i,at] of route.stopLines.entries()) {
        const street=route.streets[streetIndex(at)].name
        if(frame.stopsMade.includes(at) && !previous.stopsMade.includes(at))
          mark('stop-'+i,text.stopped+' · '+street)
        if(before<=at && front>at) mark('passed-'+i,text.passed+' · '+street,false)
      }
      if(school(frame)!==school(previous)) {
        if(school(frame)) mark('children',signs.approachingChildren)
        else mark('school-clear',signs.clear,false)
      }
      if(parking) {
        if(!previous.parking) mark('arrival',copy.arrived)
        // Use the two observations accepted by the parking task. A look on
        // the approach or while leaving the car cannot repair a missed check.
        if(!reverseTick && previous.parking) {
          if(parking.sawMirror && !previous.parking.sawMirror)
            reverseChecks.set('mirror',{tick,label:cockpitGaze[language][parking.gaze]})
          if(parking.sawShoulder && !previous.parking.sawShoulder)
            reverseChecks.set('shoulder',{tick,label:cockpitGaze[language][parking.gaze]})
        }
        if(!reverseTick && parking.speed<0) {
          reverseTick=tick
          for(const [kind,seen] of [['mirror','sawMirror'],['shoulder','sawShoulder']] as const) {
            const key='before-reverse-'+kind
            const checked=reverseChecks.get(kind)
            const label=text.beforeReverse+' · '+(checked?.label ?? text[kind])
            if(checked && parking[seen]) timeline.push({key,label,tick:checked.tick,view:'driver'})
            else if(!parking[seen]) timeline.push({key,label,missing:junctionReplayText[language].missing})
          }
        }
        if(parking.speed<0 && previous.speed>=0) mark('reverse-'+tick,text.reverse,false)
        if(parking.exit && !previous.parking?.exit) mark('parked',text.parked,true,'above')
        const bike=exitFrame(frame),prior=exitFrame(previous)
        if(bike && prior && prior.z>=exitConfig.cyclist.clearAt && bike.z<exitConfig.cyclist.clearAt)
          mark('bike',text.bike)
        if(parking.exit?.openedAt===parking.tick) {
          doorTick=tick
          timeline.push(...doorChecks(parking.exit,language,tick-parking.tick))
          mark('door',copy.openedDoor)
        }
        if(parking.exit?.leftAt===parking.tick) mark('left',copy.exitMarker,false)
      }
    }
    previous=frame
  }
  const advice=new Map<number,string[]>()
  const reversing=[text.reverse]
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    if(reverseTick && tick===reverseTick) reversing.push(title)
    else timeline.push({tick,key:(end.events[index]?.rule ?? 'depot')+'-'+tick,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  if(reverseTick) timeline.push({key:'reverse-'+reverseTick,tick:reverseTick,view:'above',label:reversing.join(' · ')})
  // Keep each missing check beside its own decision without inventing a time.
  const order=(m:TimelineEntry)=>m.tick ?? (m.key.startsWith('before-reverse-') ? reverseTick : doorTick)
  timeline.sort((a,b)=>order(a)-order(b))

  const metres=(n:number)=>Math.max(0,n).toLocaleString(language,{maximumFractionDigits:2})+' m'
  function describe(frame:RouteState) {
    const {distance,parking,tick}=frame,front=distance+2.2
    const section=streetIndex(front),{name,limit}=route.streets[section],next=route.streets[section+1]
    const lines=[parking ? name+' · '+parking.gear : name+' · '+ruralReview[language].currentLimit(limit)]
    const walker=frame.walkers.find(w=>w.at>=distance-4 && w.at<=distance+triggers.walkStartDistance)
    const stop=route.stopLines.find(at=>at>=front-3 && at<=front+60)
    let message=copy.proceed
    if(parking) {
      message=parking.exit ? copy.exit : copy.voice.parking
      const bike=exitFrame(frame)
      if(bike) lines.push(cyclistStatus(bike.z,language))
      if(parking.exit?.leftAt!=null) message=copy.leftCar
    } else if(walker) {
      message=text.watch
      if(front<=walker.at) lines.push(text.crossing+' · '+metres(walker.at-front))
      if(walker.waitingForCar) lines.push(text.waiting)
      else if(walker.x<clearX) lines.push(text.free)
    } else if(stop!==undefined) {
      const stopped=frame.stopsMade.includes(stop)
      if(front<=stop) lines.push(text.line+' · '+metres(stop-front))
      else lines.push(text.passed)
      if(stopped) lines.push(text.stopped)
      message=text.stop
    } else if(Math.abs(route.schoolGate-distance)<60) {
      lines.push(signs.target+' '+triggers.cautionSpeed+' km/h')
      message=school(frame) ? signs.children(triggers.cautionSpeed) : distance<route.schoolGate ? signs.observe : signs.clear
    } else if(next && next.at-front<150) {
      lines.push(next.name+' · '+next.limit+' km/h · '+metres(next.at-front))
      message=next.limit<limit ? signs.approach(next.limit) : signs.compare
    } else if(route.finish-distance<100) {
      lines.push(copy.bay+' · '+metres(route.finish-distance))
      message=copy.stopInBay
    }
    return {reading:lines.join('\n'),label:signs.speed+' '+examSpeed(frame,language),message:advice.get(tick)?.join(' ') ?? message}
  }
  function project(frame:RouteState) {
    const {distance,tick}=frame
    drawTrace('trace-player',own(tick))
    path('exam-brake',brakeLine(frame,inputs))
    path('exam-stop',route.stopLines.filter(at=>Math.abs(at-distance)<100).map(line).join(' '))
    path('exam-sign',route.streets.slice(1).filter(s=>Math.abs(s.at-distance)<100).map(s=>line(s.at)).join(' '))
    const i=frame.walkers.findIndex(w=>Math.abs(w.at-distance)<60)
    const walker=frame.walkers[i],walk=walks[i]
    path('exam-person',walker ? ring(roadPose(walker.at,walker.x)) : '')
    if(frame.parking?.exit) {
      projectExit(frame,frame.parking,frame.parking.tick+last-tick)
    } else {
      document.getElementById('course-routes')!.setAttribute('display','none')
      drawTrace('trace-traffic',walker && walk.first>=0 ? sampleTrace(t=>{
        const x=t<walk.first ? walk.startX : walk.x[Math.min(t-walk.first,walk.x.length-1)]
        return roadPose(walker.at,x)
      },tick,last,.8) : {past:[],future:[]})
    }
    const gate=roadPose(route.schoolGate)
    path('exam-children',Math.abs(route.schoolGate-distance)<100 ?
      childrenAt(frame.schoolTicks,examVariants[frame.variant].traffic.children).map(c=>ring(bodyPoint(gate,c.x,c.z))).join(' ') : '')
  }
  return {world:'exam-road' as const,title:text.title,timeline,observations,describe,project}
}
