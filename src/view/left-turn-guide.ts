import {cityCueText} from '../content/city-cue-text'
import {cityReview} from '../content/city-feedback'
import {cockpitGaze} from '../content/cockpit-language'
import {leftTurnReplayText} from '../content/left-turn-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {junctionNetwork,turnRoads} from '../content/road-scenarios'
import {eventsFor} from '../learning/assessment'
import {leftTurnLineDistance,type LeftTurnState} from '../sim/left-turn'
import type {Session} from '../sim/replay'
import {protectedTurnLights,type Light} from '../sim/traffic-lights'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const road=turnRoads['left-turn']
const clearedZ=road.center.z+road.exitSide+2.2
const el=(id:string)=>document.getElementById(id)!
const colors:Record<Light,string>={green:'#65f4b1',amber:'#ffcb61',red:'#ff755a','red-amber':'#ff755a'}

function arrow(frame:LeftTurnState) {
  return frame.signalOffsetSeconds===undefined ? undefined :
    protectedTurnLights(frame.tick,frame.signalOffsetSeconds).player
}

export function leftTurnGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='left-turn') return
  const copy=leftTurnReplayText[language],review=cityReview[language]
  const cues=cityCueText[language],gaze=cockpitGaze[language]
  const title=end.signalOffsetSeconds===undefined ? copy.title : copy.protectedTitle
  const own:Position[]=[],traffic=end.traffic.map(():Position[]=>[])
  const timeline:{tick:number,key:string,label:string,actor?:number}[]=[]
  let previous:LeftTurnState|undefined
  let braked=false,mirror=false,shoulder=false,lineTick=Infinity

  for(const frame of frames) {
    if(frame.world!=='left-turn' || previous?.tick===frame.tick) continue
    const {tick,x,z}=frame
    own[tick]={x,z}
    for(const [actor,car] of frame.traffic.entries()) {
      traffic[actor][tick]={x:road.laneX,z:car.z}
      if(previous && previous.traffic[actor].z<=clearedZ && car.z>clearedZ) {
        timeline.push({tick,key:'cleared'+actor,actor,label:copy.car(actor+1)+' · '+copy.labels.cleared})
      }
    }
    const light=arrow(frame)
    if(light && tick<lineTick && (!previous || light!==arrow(previous))) {
      timeline.push({tick,key:'arrow-'+light,label:cues.arrow+' · '+cues.lights[light]})
    }
    if(previous) {
      const mark=(key:keyof typeof copy.labels)=>timeline.push({tick,key,label:copy.labels[key]})
      if(!mirror && (frame.gaze==='mirror-left' || frame.gaze==='mirror-center')) {
        if(frame.mirrorChecked) timeline.push({tick,key:'mirrorCheck',label:gaze[frame.gaze]})
        else mark('lateMirror')
        mirror=true
      }
      if(!shoulder && frame.gaze==='shoulder-left') {
        if(frame.shoulderChecked) timeline.push({tick,key:'shoulderCheck',label:gaze[frame.gaze]})
        else mark('lateShoulder')
        shoulder=true
      }
      if(!braked && frame.brake>0) {
        mark('brake')
        braked=true
      }
      if(frame.signal==='left' && previous.signal!=='left') mark('indicate')
      if(light && lineTick===Infinity && leftTurnLineDistance(previous)>=0 && leftTurnLineDistance(frame)<0) {
        lineTick=tick
        timeline.push({tick,key:'line',label:copy.labels.line+' · '+cues.lights[light]})
      }
      if(frame.turning && !previous.turning) mark('turn')
      if(frame.turnComplete && !previous.turnComplete) mark('complete')
    }
    previous=frame
  }

  // Near misses are confirmed later. Only the recorded yield events indicate
  // braking for the learner, as opposed to a light or the lead vehicle.
  const tips=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    const {actor,rule}=end.events[index]
    timeline.push({tick,key:rule,label:title,actor})
    const advice=tips.get(tick) ?? []
    advice.push(tip)
    tips.set(tick,advice)
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  const observations=timeline.filter(m=>['line','turn','complete','cleared0','cleared1'].includes(m.key))
  const actorsAt=(tick:number)=>timeline.filter(m=>m.tick===tick && m.actor!==undefined).map(m=>m.actor!)

  function describe(frame:LeftTurnState) {
    const {tick,outcome,traffic,gaze:look}=frame
    const light=arrow(frame)
    const actors=actorsAt(tick)
    const mirror=look==='mirror-left' || look==='mirror-center'
    const label=actors.length ? [...new Set(actors)].map(n=>copy.car(n+1)).join(' · ') :
      mirror || look==='shoulder-left' ? gaze[look] :
      light ? cues.arrow+' · '+cues.lights[light] : copy.car(1)+' · '+copy.car(2)
    const advice=tips.get(tick)
    if(advice) return {label,message:advice.join(' ')}
    if(outcome==='timeout') return {label,message:review.turnTimeout}
    if(outcome==='finished' && !frame.events.length) return {label,message:light ? review.turnClear : review.turnGap}
    if(mirror) return {label,message:frame.mirrorChecked ? copy.mirror : copy.late}
    if(look==='shoulder-left') return {label,message:frame.shoulderChecked ? copy.shoulder : copy.late}
    const issue=frame.events.at(-1)
    if(issue) return {label,message:tips.get(issue.tick)!.join(' ')}
    if(light && tick<=lineTick) {
      return {label,message:light==='green' ? copy.green : light==='amber' ? copy.amber : copy.waiting}
    }
    if(frame.turnComplete) return {label,message:copy.exit}
    if(!light && traffic[0].z>clearedZ && traffic[1].z<=clearedZ) {
      // The following car may still be beyond the camera when the gap opens.
      const distance=road.center.z-road.exitSide-(traffic[1].z+2.2)
      const message=distance>0 ? copy.gap(Math.ceil(distance),Math.round(traffic[1].speed*3.6)) : copy.inside
      return {label,message}
    }
    return {label,message:frame.turning || light ? copy.turn : copy.approach}
  }

  function project(frame:LeftTurnState) {
    const {tick}=frame
    drawTrace('trace-player',recordedTrace(own,tick))
    const actors=actorsAt(tick)
    for(const [index,car] of frame.traffic.entries()) {
      const trace=recordedTrace(traffic[index],tick)
      // Split the shared lane between the cars so traces never cover the other car.
      const middle=(car.z+frame.traffic[1-index].z)/2
      if(index===0) trace.past=trace.past.filter(p=>p.z>=middle)
      else trace.future=trace.future.filter(p=>p.z<=middle)
      drawTrace(index===0 ? 'trace-traffic' : 'trace-following',trace)
      const badge=el('oncoming-'+index)
      badge.setAttribute('transform','translate('+(road.laneX-3.1)+' '+car.z+')')
      badge.setAttribute('stroke',actors.includes(index) ? '#ffcb61' : '#8ee8ff')
    }
    const light=arrow(frame)
    const line=el('turn-stop-line')
    line.setAttribute('d',light ? 'M'+road.center.x+' '+junctionNetwork.lineZ+' h'+road.entrySide : '')
    if(light) line.setAttribute('stroke',colors[light])
  }
  return {world:'left-turn' as const,title,timeline,observations,describe,project}
}
