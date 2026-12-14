import type {LessonLanguage} from '../content/lesson-translations'
import {roadworksReplayText} from '../content/roadworks-replay-text'
import {roadworksText} from '../content/roadworks-text'
import {eventsFor} from '../learning/assessment'
import type {Session} from '../sim/replay'
import {closedLane,controllerX,roadworks,workLimit,workPosition,type RoadworksState} from '../sim/roadworks'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const {map}=roadworks
const el=(id:string)=>document.getElementById(id)!

export function roadworksGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='roadworks') return
  const copy=roadworksText[language],text=roadworksReplayText[language]
  const own:Position[]=[],traffic:Position[]=[]
  const observations:{tick:number,key:string,label:string}[]=[]
  const marked=new Set<string>()
  let previous:RoadworksState|undefined
  for(const frame of frames) {
    if(frame.world!=='roadworks' || frame.tick===previous?.tick) continue
    const {tick,x,z,signal}=frame
    own[tick]={x,z}
    traffic[tick]={x:-map.halfWidth/2,z:frame.oncomingZ}
    function mark(key:string,label:string) {
      if(marked.has(key)) return
      marked.add(key)
      observations.push({tick,key,label})
    }
    const {frontZ,rearZ,halfX}=workPosition(frame)
    if(frame.brake>0) mark('brake',text.brake)
    if(frontZ>map.controllerZ && frame.speed===0) mark('stopped',text.stopped)
    if(frame.clearedTick===tick) mark('passed',copy.passed)
    if(frame.released) mark('released',copy.released)
    if(frontZ<=map.controllerZ) mark('controller',text.controller)
    if(!frame.released && x<halfX) mark('corner',text.corner)
    if(rearZ<map.farZ) mark('clear',text.clear)
    if(previous) {
      const limit=workLimit(frame)
      if(workLimit(previous)!==limit) mark('limit-'+limit,text.limit+' '+limit+' km/h')
      if(signal!=='off' && previous.signal!==signal) mark(signal,text[signal])
      if(previous.x>0 && x<=0) mark('outbound',text.outbound)
      if(previous.x<=0 && x>0) mark('inbound',text.inbound)
    }
    previous=frame
  }

  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  const speed=new Intl.NumberFormat(language,{maximumFractionDigits:2})

  function describe(frame:RoadworksState) {
    const {frontZ,rearZ,halfX}=workPosition(frame)
    const limit=workLimit(frame)
    const label=(frame.released ? copy.permission : copy.stop)+' · '+text[frame.signal]
    const kmh=frame.speed*3.6
    const actual=kmh>limit && kmh<limit+.005 ? '> '+limit : speed.format(kmh)
    const reading=text.speed+' '+actual+'\u00a0km/h · '+text.limit+' '+limit+'\u00a0km/h'
    const tips=advice.get(frame.tick)
    let message=copy.wait
    if(tips) message=tips.join(' ')
    else if(frame.outcome==='timeout') message=copy.review
    else if(!frame.released) {
      if(frame.x<halfX) message=text.space
      else if(frame.clearedTick!==null) message=copy.tip
      else if(frontZ>map.limitZ) message=copy.approach
    } else if(rearZ<map.farZ) message=frame.x<halfX ? copy.back : copy.finish
    else message=frame.x>0 ? copy.proceed : copy.pass
    return {label,reading,message}
  }

  function project(frame:RoadworksState) {
    const {tick,x,z,heading,released,oncomingZ}=frame
    drawTrace('trace-player',recordedTrace(own,tick))
    drawTrace('trace-traffic',recordedTrace(traffic,tick))
    el('works-zone').setAttribute('d',`M0 ${map.farZ} h${closedLane.width} v${closedLane.length} H0 Z`)
    el('works-controller').setAttribute('transform',`translate(${controllerX(released)} ${map.controllerZ})`)
    el('works-stop').setAttribute('display',released ? 'none' : 'inline')
    el('works-proceed').setAttribute('display',released ? 'inline' : 'none')
    el('works-player').setAttribute('transform',`translate(${x} ${z}) rotate(${heading*180/Math.PI})`)
    el('works-traffic').setAttribute('transform',`translate(${-map.halfWidth/2} ${oncomingZ})`)
  }
  return {world:'roadworks' as const,title:text.title,timeline,observations,describe,project}
}
