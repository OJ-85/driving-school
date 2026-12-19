import {junctionReplayText} from '../content/junction-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {railwayReplayText} from '../content/railway-replay-text'
import {railwayText} from '../content/railway-text'
import {cityRule} from '../content/city-feedback'
import {railway,railwayPosition,recentRailwayCheck,trainBody,trainPhase,type RailwayState} from '../sim/railway'
import type {Session} from '../sim/replay'
import {driverEye} from '../sim/vehicle'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const {map,triggers}=railway
const el=(id:string)=>document.getElementById(id)!

export function railwayGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='railway') return
  const copy=railwayText[language],text=railwayReplayText[language],sides=junctionReplayText[language]
  const own:Position[]=[],traffic:Position[]=[]
  const observations:{tick:number,key:string,label:string}[]=[]
  const missed=end.events.find(e=>e.rule==='look')
  let entry:RailwayState|undefined
  let previous:RailwayState|undefined
  const marked=new Set<string>()
  for(const frame of frames) {
    if(frame.world!=='railway' || previous?.tick===frame.tick) continue
    const {tick,x,z,train}=frame
    own[tick]={x,z}
    if(train) traffic[tick]={x:train.x,z:0}
    function mark(key:string,label:string) {
      if(marked.has(key)) return
      marked.add(key)
      observations.push({tick,key,label})
    }
    const position=railwayPosition(frame)
    if(position.canCheck) mark('window',text.window)
    if(frame.brake>0) mark('brake',text.brake)
    if(position.before && frame.speed===0) mark('stop',text.stopped)
    if(train && trainPhase(train)==='on-road') mark('entered',copy.entered)
    if(train && trainPhase(train)==='clear') mark('cleared',copy.cleared)
    // If the driver backs out and enters again, explain the entry that was graded.
    if(position.onDeck && previous && railwayPosition(previous).before && !entry && (!missed || missed.tick===tick)) {
      entry=frame
      mark('entry',text.entry)
    }
    if(entry && position.rearZ< -map.deckHalfWidth) mark('exit',text.exit)
    previous=frame
  }

  const checks=entry ? (['left','right'] as const).map(side=>{
    const key='check-'+side
    const at=entry!
    const tick=side==='left' ? at.leftTick : at.rightTick
    if(tick!==null) {
      const status=recentRailwayCheck(at.tick,tick) ? 'valid' : 'expired'
      return {key,tick,status,label:sides[side]+' · '+text[status]}
    }
    // A real glance outside the scoring window is still worth replaying.
    const late=frames.find(f=>f.tick>=at.tick && f.gaze===side && f.world==='railway' && railwayPosition(f).onDeck)
    if(late) return {key,tick:late.tick,status:'late',label:sides[side]+' · '+text.late}
    const early=frames.slice(0,at.tick).reverse().find(f=>f.gaze===side)
    if(early) return {key,tick:early.tick,status:'early',label:sides[side]+' · '+text.early}
    return {key,status:'missing',label:sides[side],missing:sides.missing}
  }) : []
  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  // The guide shows the observation window separately in the reading at every tick.
  end.events.forEach(({tick,rule})=>{
    const {title,tip}=cityRule('railway',rule,railway.rules[rule],language)
    timeline.push({tick,key:rule,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  const timing=text.timing(triggers.observationDistance,triggers.observationSeconds)

  function describe(frame:RailwayState) {
    const {tick,train}=frame
    const phase=trainPhase(train)
    const label=phase==='clear' ? copy.phase.clear :
      copy.phase[phase]+' · '+(train!.direction>0 ? text.fromLeft : text.fromRight)
    const position=railwayPosition(frame)
    const tips=advice.get(tick)
    const check=checks.find(c=>c.tick===tick)
    let message=copy.approach
    if(tips) message=tips.join(' ')
    else if(frame.outcome==='timeout') message=train ? copy.review : copy.reviewClear
    else if(position.rearZ< -map.deckHalfWidth) message=copy.finish
    else if(phase!=='clear') message=text.wait
    else if(position.onDeck) message=text.crossing
    else if(position.canCheck) message=text.cross
    return {label,message,reading:check ? check.label+' · '+timing : timing}
  }

  function project(frame:RailwayState) {
    const {tick,train,gaze}=frame
    drawTrace('trace-player',recordedTrace(own,tick))
    drawTrace('trace-traffic',train ? recordedTrace(traffic,tick,trainBody.y+.5) : {past:[],future:[]})
    const {halfWidth,deckHalfWidth}=map
    el('railway-deck').setAttribute('d',`M${-halfWidth} ${-deckHalfWidth} h${2*halfWidth} v${2*deckHalfWidth} h${-2*halfWidth} Z`)
    const eye=driverEye(frame)
    const side=gaze==='left' ? -1 : gaze==='right' ? 1 : 0
    el('railway-gaze').setAttribute('d',side ? `M${eye.x} ${eye.z} L${side*20} 0 l${-side*1.6} 0` : '')
    // Mark the leading end and the tail. The body spans most of the viewport.
    const arrow=el('train-direction')
    arrow.setAttribute('d',train ? `M${-trainBody.y} -1.65 v3.3 M${trainBody.y-2} -1.4 l2 1.4 -2 1.4` : '')
    if(train) arrow.setAttribute('transform',`translate(${train.x} 0) scale(${train.direction} 1)`)
  }
  return {world:'railway' as const,title:text.title,timeline,observations,checks,describe,project}
}
