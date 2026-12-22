import {cockpitGaze,speedLimitLabel} from '../content/cockpit-language'
import {speedReading} from '../content/speed-feedback'
import {junctionFeedback} from '../content/junction-feedback'
import {junctionReplayText,winterScanSummary} from '../content/junction-replay-text'
import {junctionNetwork} from '../content/road-scenarios'
import {priorityRoad} from '../content/priority-road'
import {signUrl} from '../content/traffic-signs'
import {junctionWinter, leftSightLine} from '../content/winter-junction'
import {fenceSightLine} from '../content/junction-sight'
import type {LessonLanguage} from '../content/lesson-translations'
import {junctions,lineZ,priorityApproach,type State} from '../sim/intersection'
import type {Session} from '../sim/replay'
import {HZ,type Input} from '../sim/vehicle'
import {junctionScanGuide} from './junction-scan-guide'
import {junctionMeasurements,rightCarNumber} from './junction-measurements'
import {junctionPhase, junctionReplay, latestAt, type JunctionReplay} from './junction-replay'
import {signalReplay} from './signal-replay'
import {priorityReplay} from './priority-replay'
import {turningReplay} from './turning-replay'
import {priorityVehicleReplay} from './priority-vehicle-replay'

const el=(id:string)=>document.getElementById(id)!

function showSightLine(state:State,scan:boolean) {
  const {x,z,gaze}=state
  const winter=junctionWinter(state.junction)
  const path=el('junction-gaze')
  if((winter || state.fenceScan) && gaze==='left') {
    const ray=winter ? leftSightLine(x,z,winter) : fenceSightLine(x,z)
    const tip=ray.blocked ? 'm-.65 -.65 l1.3 1.3 m0 -1.3 l-1.3 1.3' : 'm1.7 -.6 l-1.7 .6 1.2 1.4'
    path.setAttribute('stroke',ray.blocked ? '#e75939' : !state.sawLeft && scan ? '#ff755a' : '#fff')
    path.setAttribute('d',`M${ray.eyeX} ${ray.eyeZ} L${ray.x} ${ray.z} ${tip}`)
    return
  }
  const side=gaze==='left' ? -1 : gaze==='right' ? 1 : 0
  const checked=gaze==='left' ? state.sawLeft : state.sawRight
  path.setAttribute('stroke',scan && side ? (checked ? '#65f4b1' : '#ff755a') : '#fff')
  path.setAttribute('d',side ?
    `M${x+side*1.6} ${z-0.8} l${side*7} -1.8 m${-side*1.6} -0.75 l${side*1.6} 0.75 ${-side*1.1} 1.5` : '')
}

function projectJunction(state:State, metresPerPixel:number, guide?:JunctionReplay) {
  const stop=el('stop-line')
  if (state.junction==='stop' || junctions[state.junction].control==='signals') {
    const missedStop=guide?.moments.missedStop
    const missed=missedStop!==undefined && state.tick>=missedStop ||
      state.events.some(event=>event.rule==='redLight' || event.rule==='amberLight')
    stop.setAttribute('stroke',missed ? '#ff755a' : state.stoppedAtLine ? '#65f4b1' : '#fff')
    stop.setAttribute('d',`M0 ${lineZ-.8} v.8 h${junctionNetwork.player.street.width/2} v-.8`)
  } else stop.setAttribute('d','')
  const edge=el('junction-entry-edge')
  const approach=state.junction==='priority' ? priorityApproach(state.z) : undefined
  const marker=el('junction-priority-sign')
  marker.setAttribute('display',approach ? 'inline' : 'none')
  if(approach) {
    const sign=priorityRoad.signs.find(s=>s.code===approach.crossing.code)!
    marker.setAttribute('transform',`translate(${sign.x} ${sign.z}) scale(${metresPerPixel})`)
    const image=marker.querySelector('image')!,url=signUrl(sign.code)
    if(image.getAttribute('href')!==url) image.setAttribute('href',url)
  }
  if(guide || state.junction==='priority') {
    const entry=guide?.moments.entry
    const {entryZ,player}=approach?.crossing ?? junctionNetwork
    const crossed=approach ? state.priorityScan && !approach.beforeEntry : entry!==undefined && state.tick>=entry
    edge.setAttribute('stroke',!crossed ? '#fff' : state.sawLeft && state.sawRight ? '#65f4b1' : '#ff755a')
    edge.setAttribute('d',`M${player.to.x} ${entryZ} h${player.street.width/2}`)
  } else edge.setAttribute('d','')
  showSightLine(state,!!guide || !!state.priorityScan)
}

function crossingDetails(guide:JunctionReplay,language:LessonLanguage,scan:ReturnType<typeof junctionScanGuide>) {
  const copy=junctionReplayText[language]
  const title=guide.junction==='stop' ? copy.stopTitle : guide.signed ? copy.yieldTitle :
    guide.junction==='right' ? junctionFeedback[language].rightTitle : copy.emptyTitle
  const {stream}=guide
  const findings=new Map<number,string[]>()
  for(const event of guide.incidents) {
    if(!event.number || !event.side) continue
    const sentence=copy.traffic[event.key](event.number,junctionFeedback[language][event.side])
    const note=sentence[0].toUpperCase()+sentence.slice(1)
    findings.set(event.tick,[...(findings.get(event.tick) ?? []),note])
  }
  const timeline=guide.timeline.map<{key:string,tick:number,label:string}>(event=>{
    const direction=guide.signed && 'side' in event && event.side ? ' · '+junctionFeedback[language][event.side] : ''
    const name=guide.fence && event.key==='blocked' ? copy.fence.look : copy.moments[event.key]
    const vehicle='number' in event && event.number ? ' · '+junctionFeedback[language].vehicle+' '+event.number : ''
    const key=event.key==='passed' && event.tick!==guide.moments.passed && 'number' in event ? 'passed-'+event.number : event.key
    return {key,label:name+direction+vehicle,tick:event.tick}
  })
  return {title,timeline,checks:scan.buttons,
    describe(frame:State) {
      const phase=junctionPhase(guide,frame.tick)
      const label=frame.gaze==='left' && phase==='blocked' ? (guide.fence ? copy.fence.caption : copy.blockedCaption) :
        frame.gaze==='left' || frame.gaze==='right' ? cockpitGaze[language][frame.gaze] : title
      const missedCheck=phase==='entry' && frame.events.some(event=>event.rule==='scan')
      if(guide.junction==='winterYield' && (phase==='entry' || phase==='missedView' || phase==='signedClear') &&
        frame.events.some(event=>event.rule==='snowbank' || event.rule==='scan')) {
        return {label,message:winterScanSummary(language,frame)}
      }
      if(guide.fence) {
        const fence=copy.fence
        if(phase==='blocked') return {label,message:fence.blocked}
        if(phase==='missedView' || (missedCheck && !frame.sawLeft)) return {label,message:fence.missed}
        if(guide.moments.left===frame.tick && guide.moments.stopped!==frame.tick) return {label,message:fence.checked}
        if(phase==='visible') return {label,message:frame.sawLeft ? fence.checked : fence.visible}
      }
      const message=(guide.junction==='right' || guide.signed) && missedCheck ? copy.missedCheck :
        guide.junction==='right' && phase==='braking' ? copy.forcedBrake : copy.phase[phase]
      const incident=stream ? latestAt(guide.incidents,frame.tick) : undefined
      const at=findings.get(incident?.tick ?? frame.tick)
      if(at) {
        const advice=guide.signed ? copy.traffic.compare : junctionFeedback[language].rightGuidance
        return {message:[...at,advice].join(' '),label}
      }
      if(stream && (phase==='passed' || phase==='approach')) {
        const next=rightCarNumber(frame)
        const last=latestAt(guide.passes,frame.tick)
        const looking=frame.gaze==='right' && next ? copy.traffic.looking(next) : undefined
        if(last && frame.tick-last.tick<HZ) {
          const following=next && !looking ? copy.traffic.following(next) : looking
          return {message:[copy.traffic.cleared(last.number),following].filter(Boolean).join(' '),label}
        }
        if(looking) return {message:looking,label}
      }
      return {message,label}
    },
  }
}

export function junctionGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[],exampleCar?:string) {
  const guide=junctionReplay(frames)
  const end=frames.at(-1)
  const turning=turningReplay(frames,inputs,language)
  const priorityVehicle=priorityVehicleReplay(frames,language)
  const scan=guide && junctionScanGuide(frames,guide,language)
  const single=guide && scan ? crossingDetails(guide,language,scan) : turning ?? priorityVehicle ?? signalReplay(frames,language)
  if(!single && !(end?.world==='street' && end.junction==='priority')) return
  const measurements=junctionMeasurements(frames,inputs,language,exampleCar)!
  const details=single ?? priorityReplay(frames,language,measurements.clearance?.tick)!
  const speed=end?.world==='street' && end.events.find(event=>event.rule==='speed')
  const timeline=[...details.timeline,...measurements.moments,...(scan?.timeline ?? [])]
  if(speed) timeline.push({key:'speed',tick:speed.tick,label:speedLimitLabel[language]+' · '+speed.limit+' km/h'})
  timeline.sort((a,b)=>a.tick-b.tick)
  return {world:'street' as const,title:details.title,timeline,checks:details.checks,
    project(frame:State,bounds:{left:number,width:number},metresPerPixel:number) {
      projectJunction(frame,metresPerPixel,guide)
      measurements.project(frame,bounds,metresPerPixel)
      el('turner-routes').setAttribute('display',turning ? 'inline' : 'none')
      turning?.project(frame)
      el('priority-vehicle').setAttribute('display',priorityVehicle ? 'inline' : 'none')
      priorityVehicle?.project(frame)
    },
    describe(frame:State) {
      const description=details.describe(frame)
      const reading=measurements.reading(frame)+('line' in description ? '\n'+description.line : '')
      const current=scan ? {...description,...scan.describe(frame,reading,description.message)} : {...description,reading}
      const lateStop=measurements.atLateStop(frame.tick)
      if(lateStop) current.message=lateStop
      if(speed && (frame.tick===speed.tick || frame.tick===end.tick && end.events.length===1 && end.outcome==='finished')) {
        const evidence=speedReading(speed.speedKmh,speed.limit,language)
        current.message=frame.events.some(e=>e.tick===speed.tick && e.rule!=='speed') ? current.message+' '+evidence : evidence
      }
      return current
    },
  }
}
