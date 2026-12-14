import type {LessonLanguage} from '../content/lesson-translations'
import {ruralGuideText} from '../content/rural-guide-text'
import {ruralTourText} from '../content/rural-tour-text'
import {ruralReview} from '../content/rural-feedback'
import {schoolZoneText} from '../content/school-zone-text'
import {eventsFor} from '../learning/assessment'
import {thawOutline,thawRoad,thawWheels,thawWheelNames} from '../sim/gravel-thaw'
import type {Session} from '../sim/replay'
import {ruralTour,type RuralTourState} from '../sim/rural-tour'
import {bodyPoint,type Input} from '../sim/vehicle'
import {brakeLine,startedBraking} from './replay-brake'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {practiceMoments,ruralSpeed} from './rural-tour-review'

const village=ruralTour.scenarios.economy.economy
const sign=village.sections[1]
const front=(s:RuralTourState)=>s.distance+2.2*Math.cos(s.heading)
const path=(id:string,d:string)=>document.getElementById(id)!.setAttribute('d',d)
const damage=thawRoad.patches.map(p=>'M'+thawOutline(p).map(v=>v.x+' '+v.z).join(' L')+' Z').join(' ')

export function ruralPracticeGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='rural-tour' || !(end.thaw || end.economy)) return
  const text=ruralGuideText[language],copy=ruralTourText[language],pedals=schoolZoneText[language]
  const speed=(v:number,threshold?:number)=>ruralSpeed(v,language,threshold)+' km/h'
  const own:Position[]=[]
  const observations=practiceMoments(end,frames,language)
  const cycles:{start:number,low:number,finish:number,entry:number,minimum:number,exit:number}[]=[]
  // Link each completed cycle to its own braking input. The lowest speed can
  // occur after release while pedal pressure is still decaying.
  for(const event of end.events) {
    if(event.rule!=='speedCycle') continue
    const finish=event.tick,before=frames[finish-1]
    if(before.world!=='rural-tour' || !before.economy?.pending) continue
    const {startTick:start,entrySpeed:entry}=before.economy.pending
    let low=start
    for(let i=start+1;i<finish;i++) if(frames[i].speed<frames[low].speed) low=i
    const minimum=frames[low].speed
    cycles.push({start,low,finish,entry,minimum,exit:frames[finish].speed})
    observations.push({tick:low,key:'low-'+finish,label:text.low+' · '+speed(minimum)})
  }
  let previous:RuralTourState|undefined,braked=false
  for(const frame of frames) {
    if(frame.world!=='rural-tour' || previous?.tick===frame.tick) continue
    const {x,z,tick,thaw}=frame
    own[tick]={x,z}
    if(previous) {
      const add=(key:string,label:string)=>observations.push({key,tick,label})
      if(startedBraking(inputs,tick)) {
        if(!cycles.some(c=>c.start===tick)) add('brake-'+tick,braked ? pedals.brake : copy.brake)
        braked=true
      }
      if(thaw && thaw.wheelMask!==previous.thaw?.wheelMask) {
        if(!thaw.wheelMask) add('clear-'+tick,text.clear)
        else if(!thaw.entries.some(e=>e.tick===tick)) add('tyres-'+tick,thawWheelNames(thaw.wheelMask,language))
      }
      if(frame.economy && front(previous)<=village.steadyEnd && front(frame)>village.steadyEnd)
        add('straight-'+tick,text.end)
    }
    previous=frame
  }
  observations.sort((a,b)=>a.tick-b.tick)
  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule+'-'+tick,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)

  const metres=(n:number)=>Math.max(0,Math.ceil(n))+' m'
  function describe(frame:RuralTourState) {
    const {thaw,tick}=frame,at=front(frame)
    const limit=thaw ? thawRoad.sections[0].limit : at<sign.at ? village.sections[0].limit : sign.limit
    const lines=[ruralReview[language].currentLimit(limit)]
    let threshold=limit,message=copy.straight
    if(thaw) {
      const next=thawRoad.patches.findIndex(p=>frame.distance<=p.at+p.halfLength+2.2)
      if(thaw.patch!==null) {
        threshold=thawRoad.targetKmh
        lines.push(copy.patches[thaw.patch],text.under+' · '+thawWheelNames(thaw.wheelMask,language))
      } else {
        lines.push(copy.firm)
        const patch=thawRoad.patches[next]
        if(patch && patch.at-patch.halfLength>at)
          lines.push(copy.patches[next]+' · '+text.approach+' '+metres(patch.at-patch.halfLength-at))
      }
      if(next>=0) lines.push(pedals.target+' '+thawRoad.targetKmh+' km/h')
      message=thaw.patch!==null ? copy.target(thawRoad.targetKmh) : next<0 ? copy.clear : copy.approach
    } else {
      const cycle=cycles.find(c=>tick>=c.start && tick<=c.finish)
      if(cycle) {
        lines.push(text.before+' · '+speed(cycle.entry))
        if(tick>=cycle.low) lines.push(text.low+' · '+speed(cycle.minimum))
        if(tick===cycle.finish) lines.push(text.again+' · '+speed(cycle.exit))
        message=text.compare
      } else if(at<=village.steadyEnd) lines.push(text.steady+' · '+metres(village.steadyEnd-at))
      else if(at<sign.at) {
        lines.push(text.entry+' · '+metres(sign.at-at))
        message=copy.sign(sign.limit,Math.ceil(sign.at-at))
      } else {
        const entry=frame.economy?.limitEntry
        if(entry) lines.push(copy.signCheck(sign.limit)+' · '+speed(entry.speed,sign.limit))
        message=copy.finish(Math.max(0,Math.ceil(village.finishDistance-frame.distance)))
      }
    }
    return {message:advice.get(tick)?.join(' ') ?? message,reading:lines.join('\n'),label:pedals.speed+' '+speed(frame.speed,threshold)}
  }

  function project(frame:RuralTourState) {
    const {thaw,tick}=frame
    drawTrace('trace-player',recordedTrace(own,tick))
    path('rural-brake',brakeLine(frame,inputs))
    path('rural-damage',thaw ? damage : '')
    let on='',off=''
    if(thaw) for(const {bit,side,axle} of thawWheels) {
      const {x,z}=bodyPoint(frame,side,axle)
      const circle=`M${x-.24} ${z} a.24 .24 0 1 0 .48 0 a.24 .24 0 1 0 -.48 0`
      if(thaw.wheelMask&bit) on+=circle
      else off+=circle
    }
    path('rural-contact',on)
    path('rural-tyres',off)
    path('rural-limit',thaw ? '' : `M0 ${-sign.at} H${ruralTour.map.width/2+.6}`)
    const cycle=cycles.find(c=>tick>=c.start && tick<=c.finish)
    path('rural-cycle',cycle ? `M-.5 ${own[cycle.start].z} h1 V${own[cycle.finish].z} h-1 M-.5 ${own[cycle.low].z} h1` : '')
  }
  return {world:'rural-tour' as const,title:end.thaw ? text.thaw : text.economy,timeline,observations,describe,project}
}
