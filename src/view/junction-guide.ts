import type {PerspectiveCamera} from 'three'
import {cockpitGaze} from '../content/cockpit-language'
import {junctionFeedback} from '../content/junction-feedback'
import {junctionReplayText} from '../content/junction-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {HZ, type State} from '../sim/intersection'
import type {Session} from '../sim/replay'
import {approachingCar, junctionPhase, junctionReplay, type JunctionMoment, type JunctionReplay} from './junction-replay'

const el=(id:string)=>document.getElementById(id)!

// The overhead camera points straight down with north up. Map SVG units to road metres
// using the actual camera, so resizing the view does not move the paths off their lanes.
function projectPaths(camera:PerspectiveCamera, state:State) {
  const height=2*camera.position.y*Math.tan(camera.fov*Math.PI/360)
  const width=height*camera.aspect
  el('junction-paths').querySelector('svg')!.setAttribute('viewBox',
    [camera.position.x-width/2,camera.position.z-height/2,width,height].join(' '))
  const {x,z,gaze}=state
  const to=Math.min(z-8,-10)
  el('own-path').setAttribute('d',`M${x} ${z-2.8} V${to}`)
  el('own-arrow').setAttribute('d',`M${x-1.1} ${to+1.4} l1.1 -1.4 1.1 1.4`)
  const car=approachingCar(state)
  // End the line short of the car so its movement and brake lights remain visible.
  el('other-path').setAttribute('d',car ?
    `M${car.x-2.8} ${car.z} H${x-10} m1.4 -1.1 l-1.4 1.1 1.4 1.1` : '')
  const side=gaze==='left' ? -1 : gaze==='right' ? 1 : 0
  el('junction-gaze').setAttribute('d',side ?
    `M${x+side*1.6} ${z-0.8} l${side*7} -1.8 m${-side*1.6} -0.75 l${side*1.6} 0.75 ${-side*1.1} 1.5` : '')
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
    el('junction-guide-title').textContent=guide.withTraffic ? junctionFeedback[language].rightTitle : copy.emptyTitle
    el('paths-label').textContent=copy.paths
    checks.setAttribute('aria-label',copy.checks)

    function mark(parent:HTMLElement,key:JunctionMoment,label:string,tick?:number) {
      const row=document.createElement(tick===undefined ? 'span' : 'button')
      row.dataset.moment=key
      const time=document.createElement('strong')
      time.textContent=tick===undefined ? copy.missing : (tick/HZ).toLocaleString(language,{maximumFractionDigits:2})+' s'
      row.append(label+' ',time)
      if (row instanceof HTMLButtonElement && tick!==undefined) {
        row.type='button'
        row.addEventListener('click',()=>seek(tick))
        controls.set(row,tick)
      }
      parent.append(row)
    }
    for (const side of ['left','right'] as const) mark(checks,side,copy[side],guide.moments[side])
    const events=Object.keys(copy.moments) as (keyof typeof copy.moments)[]
    const recorded=guide.moments
    for (const key of events.filter(k=>recorded[k]!==undefined).sort((a,b)=>recorded[a]!-recorded[b]!)) {
      mark(moments,key,copy.moments[key],recorded[key])
    }
  }

  function update(frame:Session) {
    if(!guide || frame.world!=='street') return
    const phase=junctionPhase(guide,frame.tick)
    const copy=junctionReplayText[language]
    const message=copy.phase[phase==='approach' && !guide.withTraffic ? 'emptyApproach' : phase]
    if (el('junction-phase').textContent!==message) el('junction-phase').textContent=message
    const label=frame.gaze==='left' || frame.gaze==='right' ? cockpitGaze[language][frame.gaze] :
      guide.withTraffic ? junctionFeedback[language].rightTitle : copy.emptyTitle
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
      if(visible && frame.world==='street') projectPaths(camera,frame)
    },
    hide() { overlay.hidden=true },
  }
}
