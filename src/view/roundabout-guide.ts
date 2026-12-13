import {cockpitGaze} from '../content/cockpit-language'
import type {LessonLanguage} from '../content/lesson-translations'
import {residentialReview} from '../content/residential-feedback'
import {roundaboutReplayText} from '../content/roundabout-replay-text'
import {twoLaneRoundabout} from '../content/road-scenarios'
import {eventsFor} from '../learning/assessment'
import type {Session} from '../sim/replay'
import type {RoundaboutState} from '../sim/roundabout'
import {roundaboutNavigation} from '../sim/roundabout-navigation'
import {roundabout,roundaboutRoute} from '../sim/roundabout-road'
import {recordedTrace,roundaboutReplay} from './roundabout-replay'

const el=(id:string)=>document.getElementById(id)!

function drawTrace(id:string,{past,future}:ReturnType<typeof recordedTrace>) {
  for(const [part,points] of [['past',past],['future',future]] as const) {
    const line=points.length<2 ? '' : 'M'+points.map(p=>p.x.toFixed(2)+' '+p.z.toFixed(2)).join(' L')
    el(id+'-'+part).setAttribute('d',line)
  }
  const last=future.at(-1), before=future.at(-2)
  const arrow=el(id+'-arrow')
  if(last && before && future.length>=4) {
    const angle=Math.atan2(last.z-before.z,last.x-before.x)*180/Math.PI
    arrow.setAttribute('transform',`translate(${last.x} ${last.z}) rotate(${angle})`)
    arrow.setAttribute('d','M-1.25 -1 L0 0 L-1.25 1')
  } else arrow.setAttribute('d','')
}

export function roundaboutGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='roundabout') return
  const replay=roundaboutReplay(frames)!
  const {exitNumber,target}=roundaboutRoute(end.scenarioId)
  const street=target.outgoing.street.name
  const copy=roundaboutReplayText[language],review=residentialReview[language]
  const labels={...copy.labels,change:review.changeStarted,outer:review.inOuterLane,
    mirror:cockpitGaze[language]['mirror-right'],shoulder:cockpitGaze[language]['shoulder-right']}
  const title=end.dual ? copy.dualTitle : copy.title
  const destination=end.dual ? copy.outerTarget : copy.target(exitNumber,street)
  const timeline=replay.timeline.map(({key,tick})=>({key,tick,label:labels[key]}))
  const observations=timeline.filter(m=>m.key==='change' || m.key==='outer')
  const tips=new Map<number,string>()
  // A single lane boundary can trigger several findings. Keep their advice together.
  for(const event of eventsFor(end,language)) {
    const prior=tips.get(event.tick)
    tips.set(event.tick,prior ? prior+' '+event.tip : event.tip)
  }

  function describe(frame:RoundaboutState) {
    const {tick,dual,outcome}=frame
    let current:typeof timeline[number]|undefined
    for(const item of timeline) {
      if(item.tick>tick) break
      current=item
    }
    const label=current?.tick===tick && tips.has(tick) ? current.label :
      frame.gaze==='left' || frame.gaze==='mirror-right' || frame.gaze==='shoulder-right'
        ? cockpitGaze[language][frame.gaze] : destination
    if(outcome==='timeout') return {label,message:review.ringTimeout}
    if(outcome==='finished') {
      const lastIssue=frame.events.at(-1)
      const message=lastIssue ? tips.get(lastIssue.tick)! : dual ? review.dualClear : review.ringClear(exitNumber,street)
      return {label,message}
    }
    const advice=tips.get(current?.tick ?? -1)
    if(advice) return {label,message:advice}
    const navigation=roundaboutNavigation(frame,undefined,language)
    let message=navigation.instruction
    if(!dual && frame.phase==='approach') message=copy.approach
    if(current) {
      switch(current.key) {
        case 'brake': case 'entry': case 'returned': case 'mirror': case 'shoulder':
        case 'laneSignal': case 'leave':
          message=copy[current.key]
          break
        case 'outer':
          if(current.tick===tick) message=copy.outer
          break
        case 'indicate':
          if(dual || exitNumber!==1) message=copy.signal
          break
      }
    }
    return {label,message}
  }

  // Put the destination chevrons beside the correct outbound lane, off the recorded paths.
  const layout=end.dual ? twoLaneRoundabout.map : roundabout.map
  const goal=target.toWorld(-target.pathX-4.5,layout.flareStart)
  const bearing=Math.atan2(target.outgoing.dz,target.outgoing.dx)*180/Math.PI
  function project(frame:RoundaboutState) {
    drawTrace('ring-player',recordedTrace(replay.own,frame.tick))
    drawTrace('ring-traffic',recordedTrace(replay.traffic,frame.tick))
    el('ring-target').setAttribute('transform',`translate(${goal.x} ${goal.z}) rotate(${bearing})`)
  }
  return {world:'roundabout' as const,title,timeline,observations,describe,project}
}
