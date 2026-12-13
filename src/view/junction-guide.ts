import {cockpitGaze} from '../content/cockpit-language'
import {junctionFeedback} from '../content/junction-feedback'
import {junctionReplayText} from '../content/junction-replay-text'
import {junctionNetwork} from '../content/road-scenarios'
import {junctionWinter, leftSightLine} from '../content/winter-junction'
import type {LessonLanguage} from '../content/lesson-translations'
import {lineZ, type State} from '../sim/intersection'
import type {Session} from '../sim/replay'
import {approachingCar, junctionPhase, junctionReplay, type JunctionReplay} from './junction-replay'

const el=(id:string)=>document.getElementById(id)!

function trafficPath(state:State,side:'left'|'right') {
  const car=approachingCar(state,side)
  if(!car) return ''
  // Leave the car and its brake lights visible.
  const d=car.direction
  return `M${car.x+d*2.8} ${car.z} H${state.x+d*10} m${-1.4*d} -1.1 l${1.4*d} 1.1 ${-1.4*d} 1.1`
}

function showSightLine(state:State) {
  const {x,z,gaze}=state
  const winter=junctionWinter(state.junction)
  const path=el('junction-gaze')
  if(winter && gaze==='left') {
    const ray=leftSightLine(x,z,winter)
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

export function projectJunction(state:State, guide:JunctionReplay) {
  el('other-path').setAttribute('d',trafficPath(state,'right'))
  el('left-path').setAttribute('d',guide.signed ? trafficPath(state,'left') : '')
  const stop=el('stop-line')
  if (state.junction==='stop') {
    const {missedStop}=guide.moments
    const missed=missedStop!==undefined && state.tick>=missedStop
    stop.setAttribute('stroke',missed ? '#ff755a' : state.stoppedAtLine ? '#65f4b1' : '#fff')
    stop.setAttribute('d',`M0 ${lineZ-.8} v.8 h${junctionNetwork.player.street.width/2} v-.8`)
  } else stop.setAttribute('d','')
  showSightLine(state)
}

export function junctionGuide(frames:readonly Session[],language:LessonLanguage) {
  const guide=junctionReplay(frames)
  if(!guide) return
  const copy=junctionReplayText[language]
  const title=guide.junction==='stop' ? copy.stopTitle : guide.signed ? copy.yieldTitle :
    guide.junction==='right' ? junctionFeedback[language].rightTitle : copy.emptyTitle
  const checks=[
    {key:'left',label:copy.left,tick:guide.moments.left,missing:guide.moments.blocked!==undefined ? copy.obscured : copy.missing},
    {key:'right',label:copy.right,tick:guide.moments.right,missing:copy.missing},
  ]
  const timeline=guide.timeline.map(event=>{
    const direction=guide.signed && 'side' in event && event.side ? ' · '+junctionFeedback[language][event.side] : ''
    return {key:event.key,label:copy.moments[event.key]+direction,tick:event.tick}
  })
  return {world:'street' as const,title,timeline,checks,guide,
    describe(frame:State) {
      const phase=junctionPhase(guide,frame.tick)
      const label=frame.gaze==='left' && phase==='blocked' ? copy.blockedCaption :
        frame.gaze==='left' || frame.gaze==='right' ? cockpitGaze[language][frame.gaze] : title
      return {message:copy.phase[phase],label}
    },
  }
}
