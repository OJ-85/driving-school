import type {PerspectiveCamera} from 'three'
import {cockpitGaze} from '../content/cockpit-language'
import {junctionFeedback} from '../content/junction-feedback'
import {junctionReplayText} from '../content/junction-replay-text'
import {junctionNetwork} from '../content/road-scenarios'
import {junctionWinter, leftSightLine} from '../content/winter-junction'
import type {LessonLanguage} from '../content/lesson-translations'
import {HZ, lineZ, type State} from '../sim/intersection'
import type {Session} from '../sim/replay'
import {approachingCar, junctionPhase, junctionReplay, type JunctionMoment, type JunctionReplay} from './junction-replay'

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

// The overhead camera points straight down with north up. Map SVG units to road metres
// using the actual camera, so resizing the view does not move the paths off their lanes.
function projectPaths(camera:PerspectiveCamera, state:State, guide:JunctionReplay) {
  const height=2*camera.position.y*Math.tan(camera.fov*Math.PI/360)
  const width=height*camera.aspect
  el('junction-paths').querySelector('svg')!.setAttribute('viewBox',
    [camera.position.x-width/2,camera.position.z-height/2,width,height].join(' '))
  const {x,z}=state
  const to=Math.min(z-8,-10)
  el('own-path').setAttribute('d',`M${x} ${z-2.8} V${to}`)
  el('own-arrow').setAttribute('d',`M${x-1.1} ${to+1.4} l1.1 -1.4 1.1 1.4`)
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

export function createJunctionGuide(seek:(tick:number)=>void, redraw:()=>void) {
  const panel=el('junction-guide'), overlay=el('junction-paths')
  const toggle=el('show-paths') as HTMLInputElement
  const checks=el('junction-checks'), moments=el('junction-moments')
  let guide:JunctionReplay|undefined
  let language:LessonLanguage='fi'
  const controls=new Map<HTMLButtonElement,number>()
  toggle.addEventListener('change',redraw)

  function open(frames:readonly Session[], locale:LessonLanguage) {
    language=locale
    guide=junctionReplay(frames)
    overlay.hidden=true
    panel.hidden=!guide
    checks.replaceChildren()
    moments.replaceChildren()
    controls.clear()
    if(!guide) return
    const copy=junctionReplayText[language]
    panel.lang=overlay.lang=language
    el('junction-guide-title').textContent=guide.junction==='stop' ? copy.stopTitle : guide.signed ? copy.yieldTitle :
      guide.junction==='right' ? junctionFeedback[language].rightTitle : copy.emptyTitle
    el('paths-label').textContent=copy.paths
    checks.setAttribute('aria-label',copy.checks)

    function mark(parent:HTMLElement,key:JunctionMoment,label:string,tick?:number,missing=copy.missing) {
      const row=document.createElement(tick===undefined ? 'span' : 'button')
      row.dataset.moment=key
      const time=document.createElement('strong')
      time.textContent=tick===undefined ? missing : (tick/HZ).toLocaleString(language,{maximumFractionDigits:2})+' s'
      row.append(label+' ',time)
      if (row instanceof HTMLButtonElement && tick!==undefined) {
        row.type='button'
        row.addEventListener('click',()=>seek(tick))
        controls.set(row,tick)
      }
      parent.append(row)
    }
    mark(checks,'left',copy.left,guide.moments.left,guide.moments.blocked!==undefined ? copy.obscured : copy.missing)
    mark(checks,'right',copy.right,guide.moments.right)
    for (const event of guide.timeline) {
      const direction=guide.signed && 'side' in event && event.side ? ' · '+junctionFeedback[language][event.side] : ''
      mark(moments,event.key,copy.moments[event.key]+direction,event.tick)
    }
  }

  function update(frame:Session) {
    if(!guide || frame.world!=='street') return
    const phase=junctionPhase(guide,frame.tick)
    const copy=junctionReplayText[language]
    const message=copy.phase[phase]
    if (el('junction-phase').textContent!==message) el('junction-phase').textContent=message
    const label=frame.gaze==='left' && phase==='blocked' ? copy.blockedCaption :
      frame.gaze==='left' || frame.gaze==='right' ? cockpitGaze[language][frame.gaze] : el('junction-guide-title').textContent
    if (el('junction-caption').textContent!==label) el('junction-caption').textContent=label
    for(const [button,tick] of controls) {
      if(frame.tick===tick) button.setAttribute('aria-current','time')
      else button.removeAttribute('aria-current')
    }
  }

  return {open,update,
    project(frame:Session,camera?:PerspectiveCamera) {
      const visible=!!camera && !!guide && toggle.checked
      if(overlay.hidden===visible) overlay.hidden=!visible
      if(visible && frame.world==='street' && guide) projectPaths(camera,frame,guide)
    },
    hide() { overlay.hidden=true },
  }
}
