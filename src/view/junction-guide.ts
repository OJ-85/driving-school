import {cockpitGaze} from '../content/cockpit-language'
import {junctionFeedback} from '../content/junction-feedback'
import {junctionReplayText} from '../content/junction-replay-text'
import {junctionNetwork} from '../content/road-scenarios'
import {junctionWinter, leftSightLine} from '../content/winter-junction'
import {fenceSightLine} from '../content/junction-sight'
import type {LessonLanguage} from '../content/lesson-translations'
import {junctions,lineZ, type State} from '../sim/intersection'
import type {Session} from '../sim/replay'
import type {Input} from '../sim/vehicle'
import {junctionMeasurements} from './junction-measurements'
import {junctionPhase, junctionReplay, type JunctionReplay} from './junction-replay'
import {signalReplay} from './signal-replay'

const el=(id:string)=>document.getElementById(id)!

function showSightLine(state:State) {
  const {x,z,gaze}=state
  const winter=junctionWinter(state.junction)
  const path=el('junction-gaze')
  if((winter || state.fenceScan) && gaze==='left') {
    const ray=winter ? leftSightLine(x,z,winter) : fenceSightLine(x,z)
    const tip=ray.blocked ? 'm-.65 -.65 l1.3 1.3 m0 -1.3 l-1.3 1.3' : 'm1.7 -.6 l-1.7 .6 1.2 1.4'
    path.setAttribute('stroke',ray.blocked ? '#e75939' : '#fff')
    path.setAttribute('d',`M${ray.eyeX} ${ray.eyeZ} L${ray.x} ${ray.z} ${tip}`)
    return
  }
  const side=gaze==='left' ? -1 : gaze==='right' ? 1 : 0
  path.setAttribute('stroke','#fff')
  path.setAttribute('d',side ?
    `M${x+side*1.6} ${z-0.8} l${side*7} -1.8 m${-side*1.6} -0.75 l${side*1.6} 0.75 ${-side*1.1} 1.5` : '')
}

function projectJunction(state:State, guide?:JunctionReplay) {
  const stop=el('stop-line')
  if (state.junction==='stop' || junctions[state.junction].control==='signals') {
    const missedStop=guide?.moments.missedStop
    const missed=missedStop!==undefined && state.tick>=missedStop ||
      state.events.some(event=>event.rule==='redLight' || event.rule==='amberLight')
    stop.setAttribute('stroke',missed ? '#ff755a' : state.stoppedAtLine ? '#65f4b1' : '#fff')
    stop.setAttribute('d',`M0 ${lineZ-.8} v.8 h${junctionNetwork.player.street.width/2} v-.8`)
  } else stop.setAttribute('d','')
  showSightLine(state)
}

function crossingDetails(guide:JunctionReplay,language:LessonLanguage) {
  const copy=junctionReplayText[language]
  const title=guide.junction==='stop' ? copy.stopTitle : guide.signed ? copy.yieldTitle :
    guide.junction==='right' ? junctionFeedback[language].rightTitle : copy.emptyTitle
  const checks=[
    {key:'left',label:copy.left,tick:guide.moments.left,missing:guide.moments.blocked!==undefined ? copy.obscured : copy.missing},
    {key:'right',label:copy.right,tick:guide.moments.right,missing:copy.missing},
  ]
  const findings=new Map<number,string[]>()
  for(const event of guide.incidents) {
    if(!guide.signed || !event.number || !event.side) continue
    const sentence=copy.traffic[event.key](event.number,junctionFeedback[language][event.side])
    const note=sentence[0].toUpperCase()+sentence.slice(1)
    findings.set(event.tick,[...(findings.get(event.tick) ?? []),note])
  }
  const timeline=guide.timeline.map<{key:string,tick:number,label:string}>(event=>{
    const direction=guide.signed && 'side' in event && event.side ? ' · '+junctionFeedback[language][event.side] : ''
    const name=guide.fence && event.key==='blocked' ? copy.fence.look : copy.moments[event.key]
    const vehicle='number' in event && event.number ? ' · '+junctionFeedback[language].vehicle+' '+event.number : ''
    return {key:event.key,label:name+direction+vehicle,tick:event.tick}
  })
  return {title,timeline,checks,
    describe(frame:State) {
      const phase=junctionPhase(guide,frame.tick)
      const label=frame.gaze==='left' && phase==='blocked' ? (guide.fence ? copy.fence.caption : copy.blockedCaption) :
        frame.gaze==='left' || frame.gaze==='right' ? cockpitGaze[language][frame.gaze] : title
      const missedCheck=phase==='entry' && frame.events.some(event=>event.rule==='scan')
      if(phase==='entry' && frame.events.some(event=>event.rule==='snowbank')) return {label,message:copy.phase.missedView}
      if(guide.fence) {
        const fence=copy.fence
        if(phase==='blocked') return {label,message:fence.blocked}
        if(phase==='missedView' || (missedCheck && !frame.sawLeft)) return {label,message:fence.missed}
        if(guide.moments.left===frame.tick && guide.moments.stopped!==frame.tick) return {label,message:fence.checked}
        if(phase==='visible') return {label,message:frame.sawLeft ? fence.checked : fence.visible}
      }
      const message=(guide.junction==='right' || guide.signed) && missedCheck ? copy.missedCheck :
        guide.junction==='right' && phase==='braking' ? copy.forcedBrake : copy.phase[phase]
      const at=findings.get(frame.tick)
      return {message:at ? [...at,copy.traffic.compare].join(' ') : message,label}
    },
  }
}

export function junctionGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[],exampleCar?:string) {
  const guide=junctionReplay(frames)
  const details=guide ? crossingDetails(guide,language) : signalReplay(frames,language)
  if(!details) return
  const measurements=junctionMeasurements(frames,inputs,language,exampleCar)!
  const timeline=[...details.timeline,...measurements.moments].sort((a,b)=>a.tick-b.tick)
  return {world:'street' as const,title:details.title,timeline,checks:details.checks,
    project(frame:State,bounds:{left:number,width:number},metresPerPixel:number) {
      projectJunction(frame,guide)
      measurements.project(frame,bounds,metresPerPixel)
    },
    describe(frame:State) {
      return {...details.describe(frame),reading:measurements.reading(frame)}
    },
  }
}
