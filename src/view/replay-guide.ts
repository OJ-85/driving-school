import type {PerspectiveCamera} from 'three'
import {bendGuide} from './bend-guide'
import {avoidanceGuide} from './avoidance-guide'
import {cycleTurnGuide} from './cycle-turn-guide'
import {cycleCrossingGuide} from './cycle-crossing-guide'
import {freeDriveGuide} from './free-drive-guide'
import {junctionReplayText} from '../content/junction-replay-text'
import {signUrl} from '../content/traffic-signs'
import type {LessonLanguage} from '../content/lesson-translations'
import type {Session} from '../sim/replay'
import {ruralPracticeGuide} from './rural-practice-guide'
import {ruralExamGuide} from './rural-exam-guide'
import {residentialExamGuide} from './residential-exam-guide'
import {exitGuide} from './exit-guide'
import {inspectionGuide} from './inspection-guide'
import {manoeuvreGuide} from './manoeuvre-guide'
import {stoppingGuide} from './stopping-guide'
import {drawInspection} from './inspection-closeup'
import type {TechnicalCheck} from '../sim/technical-inspection'
import {nightGuide} from './night-guide'
import {signpostedGuide} from './signposted-guide'
import {schoolGuide} from './school-guide'
import {motorwayGuide} from './motorway-guide'
import {peltotieGuide} from './peltotie-guide'
import {ruralEntryGuide} from './rural-entry-guide'
import {roadworksGuide} from './roadworks-guide'
import {railwayGuide} from './railway-guide'
import {sharedStreetGuide} from './shared-street-guide'
import {narrowStreetGuide} from './narrow-street-guide'
import {departureGuide} from './departure-guide'
import {laneChangeGuide} from './lane-change-guide'
import {busStopGuide} from './bus-stop-guide'
import {parkingGuide} from './parking-guide'
import {kamppiGuide} from './kamppi-guide'
import {cityDriveGuide} from './city-drive-guide'
import {kallioGuide} from './kallio-guide'
import {HZ,type Input} from '../sim/vehicle'
import {minuteTicks,replayTime} from './replay-time'
import {crossingGuide} from './crossing-guide'
import {junctionGuide} from './junction-guide'
import {leftTurnGuide} from './left-turn-guide'
import {roundaboutGuide} from './roundabout-guide'

const el=(id:string)=>document.getElementById(id)!

// The overhead camera points straight down with north up. Map SVG units to road metres
// using the actual camera, so resizing the view does not move the paths off their lanes.
function projectPaths(camera:PerspectiveCamera,state:Session) {
  const height=2*camera.position.y*Math.tan(camera.fov*Math.PI/360)
  const width=height*camera.aspect
  const left=camera.position.x-width/2,top=camera.position.z-height/2
  el('junction-paths').querySelector('svg')!.setAttribute('viewBox',[left,top,width,height].join(' '))
  if(state.world!=='crossing') {
    el('own-path').setAttribute('d','')
    el('own-arrow').setAttribute('d','')
  }
  return {left,top,width,height}
}

type Marker={key:string,label:string,tick?:number,missing?:string,view?:'driver'|'above'}

function guideFor(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[],exampleCar?:string) {
  return junctionGuide(frames,language,inputs,exampleCar) ?? crossingGuide(frames,language,inputs,exampleCar) ??
    roundaboutGuide(frames,language,exampleCar) ?? cycleTurnGuide(frames,language,exampleCar) ?? leftTurnGuide(frames,language,exampleCar) ??
    departureGuide(frames,language,exampleCar) ?? laneChangeGuide(frames,language,exampleCar) ?? narrowStreetGuide(frames,language) ??
    busStopGuide(frames,language,inputs) ?? parkingGuide(frames,language) ?? kamppiGuide(frames,language,inputs) ??
    cityDriveGuide(frames,language,inputs) ?? kallioGuide(frames,language,inputs) ?? sharedStreetGuide(frames,language) ?? railwayGuide(frames,language) ??
    roadworksGuide(frames,language) ?? ruralEntryGuide(frames,language) ?? peltotieGuide(frames,language,inputs) ?? motorwayGuide(frames,language,inputs) ??
    schoolGuide(frames,language,inputs) ?? signpostedGuide(frames,language,inputs) ?? nightGuide(frames,language,inputs) ??
    ruralPracticeGuide(frames,language,inputs) ?? ruralExamGuide(frames,language,inputs) ?? residentialExamGuide(frames,language,inputs) ??
    cycleCrossingGuide(frames,language,inputs) ?? freeDriveGuide(frames,language,inputs) ?? exitGuide(frames,language) ??
    inspectionGuide(frames,language) ?? manoeuvreGuide(frames,language) ?? stoppingGuide(frames,language,inputs) ??
    bendGuide(frames,language,inputs) ?? avoidanceGuide(frames,language,inputs)
}

export function createReplayGuide(seek:(tick:number,view?:Marker['view'])=>void,redraw:()=>void) {
  const panel=el('junction-guide'), overlay=el('junction-paths')
  const toggle=el('show-paths') as HTMLInputElement
  const checks=el('junction-checks'), moments=el('junction-moments')
  const preview=el('inspection-preview'),compact=matchMedia('(max-width:760px)')
  let pictured:TechnicalCheck|undefined
  function placePreview(){
    // On small screens the viewport scrolls away from the controls.
    if(compact.matches) el('shared-reading').after(preview)
    else el('viewport').append(preview)
  }
  placePreview()
  compact.addEventListener('change',placePreview)
  let guide:ReturnType<typeof guideFor>
  const controls=new Map<HTMLButtonElement,number>()
  const positions:{tick:number,label:string,view?:Marker['view']}[]=[]
  toggle.addEventListener('change',redraw)

  function open(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[],exampleCar?:string) {
    guide=guideFor(frames,language,inputs,exampleCar)
    overlay.hidden=true
    preview.hidden=true
    pictured=undefined
    panel.hidden=!guide
    checks.replaceChildren()
    moments.replaceChildren()
    controls.clear()
    positions.length=0
    const meeting=guide?.world==='narrow-street' ? guide.meeting : undefined
    el('meeting-signs').hidden=!meeting
    if(meeting) for(const side of ['player','oncoming'] as const) {
      const marker=el('meeting-'+side),{code}=meeting[side]
      marker.querySelector('img')!.src=signUrl(code)
      marker.querySelector('b')!.textContent=code
    }
    if(!guide) return []
    toggle.parentElement!.hidden=guide.world==='course' && !guide.project
    panel.lang=overlay.lang=language
    el('junction-guide-title').textContent=guide.title
    const course='courseOverlay' in guide ? guide : undefined
    el('paths-label').textContent=course?.paths ?? junctionReplayText[language].paths
    for(const overlay of ['manoeuvre','stopping','risk']) {
      el(overlay+'-routes').setAttribute('display',course?.courseOverlay===overlay ? 'inline' : 'none')
    }
    el('recorded-routes').setAttribute('display',!course && guide.world!=='crossing' ? 'inline' : 'none')
    const exam=guide.world==='rural-tour' && 'exam' in guide
    el('rural-exam-routes').setAttribute('display',exam ? 'inline' : 'none')
    el('rural-practice-routes').setAttribute('display',exam ? 'none' : 'inline')
    const free=guide.world==='free-drive' && 'route' in guide
    el('free-route-overlay').setAttribute('display',free ? 'inline' : 'none')
    el('cycle-exercise').setAttribute('display',free ? 'none' : 'inline')
    const hideTraffic=['street','kamppi','city-drive','parking','motorway','school','signposted'].includes(guide.world) || (guide.world==='rural-tour' && !exam)
    el('recorded-traffic').setAttribute('display',hideTraffic ? 'none' : 'inline')
    el('shared-reading').hidden=!['street','crossing','cycle-turn','left-turn','roundabout','departure','lane-change','bus-stop','parking','kamppi','city-drive','kallio','shared-street','narrow-street','railway','roadworks','rural-entry','overtaking','motorway','school','signposted','night-road','rural-tour','exam-road','course','free-drive'].includes(guide.world)
    for(const world of ['street','crossing','roundabout','cycle-turn','left-turn','departure','narrow-street','lane-change','bus-stop','parking','kamppi','city-drive','kallio','shared-street','railway','roadworks','rural-entry','overtaking','motorway','school','signposted','night-road','rural-tour','exam-road','course','free-drive']) {
      el(world+'-routes').setAttribute('display',!course && guide.world===world ? 'inline' : 'none')
    }

    function mark(parent:HTMLElement,{key,label,tick,missing,view}:Marker) {
      const row=document.createElement(tick===undefined ? 'span' : 'button')
      row.dataset.moment=key
      const time=document.createElement('strong')
      time.textContent=tick===undefined ? missing ?? '' : tick>=minuteTicks ? replayTime(tick,language,true,2)
        : (tick/HZ).toLocaleString(language,{maximumFractionDigits:2})+' s'
      row.append(label+' ',time)
      if (row instanceof HTMLButtonElement && tick!==undefined) {
        row.type='button'
        row.addEventListener('click',()=>seek(tick,view))
        controls.set(row,tick)
        positions.push({tick,label,view})
      }
      parent.append(row)
    }
    checks.hidden=!('checks' in guide) || !guide.checks.length
    if('checks' in guide) {
      checks.setAttribute('aria-label',guide.world==='street' ? junctionReplayText[language].checks : guide.title)
      for(const check of guide.checks) mark(checks,check)
    }
    for(const event of guide.timeline) mark(moments,event)
    return guide.world!=='street' ? guide.observations : []
  }

  function update(frame:Session,driver:boolean,language:LessonLanguage) {
    const detail:{message:string,label:string,reading?:string,component?:TechnicalCheck}|undefined=guide?.world==='street' && frame.world==='street' ? guide.describe(frame) :
      guide?.world==='crossing' && frame.world==='crossing' ? guide.describe(frame) :
      guide?.world==='cycle-turn' && frame.world==='cycle-turn' ? guide.describe(frame) :
      guide?.world==='free-drive' && frame.world==='free-drive' ? guide.describe(frame) :
      guide?.world==='left-turn' && frame.world==='left-turn' ? guide.describe(frame) :
      guide?.world==='narrow-street' && frame.world==='narrow-street' ? guide.describe(frame) :
      guide?.world==='departure' && frame.world==='departure' ? guide.describe(frame) :
      guide?.world==='lane-change' && frame.world==='lane-change' ? guide.describe(frame) :
      guide?.world==='bus-stop' && frame.world==='bus-stop' ? guide.describe(frame) :
      guide?.world==='parking' && frame.world==='parking' ? guide.describe(frame) :
      guide?.world==='kamppi' && frame.world==='kamppi' ? guide.describe(frame) :
      guide?.world==='city-drive' && frame.world==='city-drive' ? guide.describe(frame) :
      guide?.world==='kallio' && frame.world==='kallio' ? guide.describe(frame) :
      guide?.world==='shared-street' && frame.world==='shared-street' ? guide.describe(frame) :
      guide?.world==='exam-road' && frame.world==='exam-road' ? guide.describe(frame) :
      guide?.world==='course' && frame.world==='course' ? guide.describe(frame) :
      guide?.world==='rural-tour' && frame.world==='rural-tour' ? guide.describe(frame) :
      guide?.world==='night-road' && frame.world==='night-road' ? guide.describe(frame) :
      guide?.world==='signposted' && frame.world==='signposted' ? guide.describe(frame) :
      guide?.world==='school' && frame.world==='school' ? guide.describe(frame) :
      guide?.world==='motorway' && frame.world==='motorway' ? guide.describe(frame) :
      guide?.world==='overtaking' && frame.world==='overtaking' ? guide.describe(frame) :
      guide?.world==='rural-entry' && frame.world==='rural-entry' ? guide.describe(frame) :
      guide?.world==='roadworks' && frame.world==='roadworks' ? guide.describe(frame) :
      guide?.world==='railway' && frame.world==='railway' ? guide.describe(frame) :
      guide?.world==='roundabout' && frame.world==='roundabout' ? guide.describe(frame) : undefined
    const component=driver ? detail?.component : undefined
    if(component!==pictured){
      pictured=component
      preview.hidden=!component
      if(component && detail){
        preview.lang=language
        preview.querySelector('figcaption')!.textContent=detail.label
        drawInspection(preview.querySelector('canvas')!,component,language)
      }
    }
    if(!detail) return
    const {message,label}=detail
    if(detail.reading && el('shared-reading').textContent!==detail.reading) el('shared-reading').textContent=detail.reading
    if(el('junction-phase').textContent!==message) el('junction-phase').textContent=message
    if (el('junction-caption').textContent!==label) el('junction-caption').textContent=label
    for(const [button,tick] of controls) {
      if(frame.tick===tick) button.setAttribute('aria-current','time')
      else button.removeAttribute('aria-current')
    }
  }

  return {open,update,positions,
    project(frame:Session,camera?:PerspectiveCamera) {
      el('viewport').classList.toggle('side-replay-labels',!!camera && (frame.world==='narrow-street' || frame.world==='cycle-turn' || frame.world==='left-turn' || frame.world==='school'))
      el('viewport').classList.toggle('roundabout-replay',!!camera && frame.world==='roundabout')
      el('viewport').classList.toggle('numbered-junction',!!camera && frame.world==='street' && !!frame.flow)
      const visible=!!camera && !!guide && !toggle.parentElement!.hidden && toggle.checked
      if(overlay.hidden===visible) overlay.hidden=!visible
      if(!visible) return
      if(guide?.world==='street' && frame.world==='street') {
        const bounds=projectPaths(camera,frame)
        guide.project(frame,bounds,bounds.height/Math.max(1,el('viewport').clientHeight))
      } else if(guide?.world==='crossing' && frame.world==='crossing') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='free-drive' && frame.world==='free-drive') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='cycle-turn' && frame.world==='cycle-turn') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='left-turn' && frame.world==='left-turn') {
        const bounds=projectPaths(camera,frame)
        guide.project(frame,bounds.height/Math.max(1,el('viewport').clientHeight))
      } else if(guide?.world==='kallio' && frame.world==='kallio') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='city-drive' && frame.world==='city-drive') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='kamppi' && frame.world==='kamppi') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='parking' && frame.world==='parking') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='bus-stop' && frame.world==='bus-stop') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='lane-change' && frame.world==='lane-change') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='departure' && frame.world==='departure') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='narrow-street' && frame.world==='narrow-street') {
        const bounds=projectPaths(camera,frame)
        if(guide.meeting) for(const side of ['player','oncoming'] as const) {
          const marker=el('meeting-'+side),sign=guide.meeting[side]
          marker.style.left=100*(sign.x-bounds.left)/bounds.width+'%'
          marker.style.top=100*(sign.z-bounds.top)/bounds.height+'%'
        }
        guide.project(frame,bounds.height/Math.max(1,el('viewport').clientHeight))
      } else if(guide?.world==='shared-street' && frame.world==='shared-street') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='course' && frame.world==='course' && guide.project) {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='exam-road' && frame.world==='exam-road') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='rural-tour' && frame.world==='rural-tour') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='night-road' && frame.world==='night-road') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='signposted' && frame.world==='signposted') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='school' && frame.world==='school') {
        const bounds=projectPaths(camera,frame)
        guide.project(frame,bounds.height/Math.max(1,el('viewport').clientHeight))
      } else if(guide?.world==='motorway' && frame.world==='motorway') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='overtaking' && frame.world==='overtaking') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='rural-entry' && frame.world==='rural-entry') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='roadworks' && frame.world==='roadworks') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='railway' && frame.world==='railway') {
        projectPaths(camera,frame)
        guide.project(frame)
      } else if(guide?.world==='roundabout' && frame.world==='roundabout') {
        projectPaths(camera,frame)
        guide.project(frame)
      }
    },
    hide() {
      el('viewport').classList.remove('side-replay-labels','roundabout-replay')
      overlay.hidden=preview.hidden=true
      pictured=undefined
    },
  }
}
