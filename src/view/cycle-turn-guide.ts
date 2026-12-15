import {cockpitGaze} from '../content/cockpit-language'
import {cycleTurnReplayText} from '../content/cycle-turn-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {residentialReview} from '../content/residential-feedback'
import {turnRoads} from '../content/road-scenarios'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {eventsFor} from '../learning/assessment'
import {riderFootprints} from '../sim/collisions'
import type {CycleTurnState} from '../sim/cycle-turn'
import type {Session} from '../sim/replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {nearbyGap} from './nearby-gap'
import {replayUnits} from './replay-units'

const road=turnRoads['cycle-turn']

function onCrossing(z:number,length:number) {
  return z-length<=road.southEdge && z+length>=road.northEdge
}

export function riderGap(frame:CycleTurnState) {
  return nearbyGap(frame,{x:road.trackX,z:frame.cyclistZ,heading:0},frame.riderKind,frame.outcome==='collision')
}

export function cycleTurnGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='cycle-turn') return
  const scooter=end.riderKind==='scooter', length=riderFootprints[end.riderKind].y
  const copy=cycleTurnReplayText[language],review=residentialReview[language]
  const rider=copy.rider(scooter), gaze=cockpitGaze[language]
  const labels={...copy.labels,mirrorCheck:gaze['mirror-right'],shoulderCheck:gaze['shoulder-right'],
    crossing:rider+' · '+copy.labels.crossing,across:rider+' · '+copy.labels.across}
  const timeline:{tick:number,key:string,label:string}[]=[]
  const own:Position[]=[],traffic:Position[]=[]
  let previous:CycleTurnState|undefined
  let braked=false,mirror=false,shoulder=false
  function mark(key:keyof typeof labels,tick:number) {
    timeline.push({tick,key,label:labels[key]})
  }
  for(const frame of frames) {
    if(frame.world!=='cycle-turn' || previous?.tick===frame.tick) continue
    const {tick,x,z,cyclistZ}=frame
    own[tick]={x,z}
    traffic[tick]={x:road.trackX,z:cyclistZ}
    if(previous) {
      // A glance on the first steering tick may already be too late. Keep the
      // simulator's decision and still let the learner jump to that glance.
      if(!mirror && frame.gaze==='mirror-right') {
        mark(frame.mirrorChecked ? 'mirrorCheck' : 'lateMirror',tick)
        mirror=true
      }
      if(!shoulder && frame.gaze==='shoulder-right') {
        mark(frame.shoulderChecked ? 'shoulderCheck' : 'lateShoulder',tick)
        shoulder=true
      }
      if(!braked && frame.brake>0) {
        mark('brake',tick)
        braked=true
      }
      if(frame.signal==='right' && previous.signal!=='right') mark('indicate',tick)
      if(frame.turning && !previous.turning) mark('turn',tick)
      if(previous.cyclistZ-length>road.southEdge && cyclistZ-length<=road.southEdge) mark('crossing',tick)
      if(previous.cyclistZ+length>=road.northEdge && cyclistZ+length<road.northEdge) mark('across',tick)
    }
    previous=frame
  }
  // Closest passes may be reported several frames after their recorded tick.
  const tips=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule,label:title})
    const advice=tips.get(tick) ?? []
    advice.push(tip)
    tips.set(tick,advice)
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  const observations=timeline.filter(m=>m.key==='turn' || m.key==='crossing' || m.key==='across')

  const {distance,speed}=replayUnits(language)
  const text=sharedStreetReplayText[language]
  function describe(frame:CycleTurnState) {
    const gap=riderGap(frame)
    const own=[text.own,speed(Math.abs(frame.speed))]
    if(gap) own.push(text.gap+' '+distance(gap.distance))
    const other=[rider,speed(frame.cyclistSpeed)]
    if(frame.yielding) other.push(frame.cyclistSpeed>0 ? copy.braking : copy.waiting)
    // Use the same leading and trailing edges as the two timeline markers.
    const remaining=frame.cyclistZ-length-road.southEdge
    other.push(remaining>0 ? copy.toCrossing+' '+distance(remaining) :
      onCrossing(frame.cyclistZ,length) ? copy.onCrossing : copy.clear)
    return {...adviceAt(frame),reading:own.join(' · ')+'\n'+other.join(' · ')}
  }

  function adviceAt(frame:CycleTurnState) {
    const {tick,outcome}=frame
    const label=frame.gaze==='mirror-right' || frame.gaze==='shoulder-right' ? gaze[frame.gaze] : rider
    if(tips.has(tick)) return {label,message:tips.get(tick)!.join(' ')}
    if(outcome==='timeout') return {label,message:review.turnTimeout}
    if(outcome==='finished' && !frame.events.length) return {label,message:review.turnClear(scooter)}
    if(frame.gaze==='mirror-right') return {label,message:frame.mirrorChecked ? copy.mirror : copy.late}
    if(frame.gaze==='shoulder-right') return {label,message:frame.shoulderChecked ? copy.shoulder : copy.late}
    const issue=frame.events.at(-1)
    if(issue) return {label,message:tips.get(issue.tick)!.join(' ')}
    return {label,message:frame.turning ? copy.turn : copy.approach}
  }

  function project(frame:CycleTurnState) {
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    drawTrace('trace-traffic',recordedTrace(traffic,frame.tick,1.4))
    document.getElementById('rider-gap')!.setAttribute('d',riderGap(frame)?.path ?? '')
    const crossing=document.getElementById('rider-crossing')!
    crossing.setAttribute('display',onCrossing(frame.cyclistZ,length) ? 'inline' : 'none')
    crossing.setAttribute('x',String(road.trackX-road.trackWidth/2))
    crossing.setAttribute('y',String(road.northEdge))
    crossing.setAttribute('width',String(road.trackWidth))
    crossing.setAttribute('height',String(road.southEdge-road.northEdge))
    const marker=document.getElementById('rider-position')!
    marker.setAttribute('cx',String(road.trackX))
    marker.setAttribute('cy',String(frame.cyclistZ))
  }
  return {world:'cycle-turn' as const,title:copy.title(scooter),timeline,observations,describe,project}
}
