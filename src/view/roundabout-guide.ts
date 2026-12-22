import {cockpitGaze,speedLimitLabel} from '../content/cockpit-language'
import type {LessonLanguage} from '../content/lesson-translations'
import {residentialReview} from '../content/residential-feedback'
import {residentialCueText} from '../content/residential-cue-text'
import {roundaboutReplayText} from '../content/roundabout-replay-text'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {twoLaneRoundabout} from '../content/road-scenarios'
import {eventsFor} from '../learning/assessment'
import type {Session} from '../sim/replay'
import {roundaboutStreet,type RoundaboutState} from '../sim/roundabout'
import {roundaboutNavigation} from '../sim/roundabout-navigation'
import {outerCarPosition} from '../sim/two-lane-roundabout'
import {circulatingAtEntry,circulatingPose,roundabout,roundaboutRoute} from '../sim/roundabout-road'
import {HZ} from '../sim/vehicle'
import {drawTrace,recordedTrace} from './recorded-trace'
import {roundaboutReplay} from './roundabout-replay'
import {roundaboutGap,toYieldMarkings} from './roundabout-measurements'
import {replayUnits} from './replay-units'

const el=(id:string)=>document.getElementById(id)!

export function roundaboutGuide(frames:readonly Session[],language:LessonLanguage,exampleCar?:string) {
  const end=frames.at(-1)
  if(end?.world!=='roundabout') return
  const replay=roundaboutReplay(frames)!
  const {exitNumber,target}=roundaboutRoute(end.scenarioId)
  const street=target.outgoing.street.name
  const copy=roundaboutReplayText[language],review=residentialReview[language]
  const violation=end.events.find(event=>event.rule==='speed')
  const labels={...copy.labels,speed:speedLimitLabel[language]+(violation ? ' · '+violation.limit+' km/h' : ''),change:review.changeStarted,outer:review.inOuterLane,
    mirror:cockpitGaze[language]['mirror-right'],shoulder:cockpitGaze[language]['shoulder-right']}
  const title=end.dual ? copy.dualTitle : copy.title
  const destination=end.dual ? copy.outerTarget : copy.target(exitNumber,street)
  const leave=end.dual ? undefined : replay.timeline.find(m=>m.key==='leave')?.tick
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  function timing(tick:number) {
    if(leave===undefined) return ''
    if(tick===leave) return ' · '+copy.timing.at
    const seconds=number.format(Math.abs(leave-tick)/HZ)
    return ' · '+seconds+' '+(tick<leave ? copy.timing.before : copy.timing.after)
  }
  const isChange=(key:string)=>key==='indicate'||key==='indicatorOff'||key==='oppositeIndicator'
  const timeline=replay.timeline.map(({key,tick})=>({key,tick,label:labels[key]+(isChange(key) ? timing(tick) : '')}))
  const changes=timeline.filter(m=>isChange(m.key)).reverse()
  const observations=timeline.filter(m=>m.key==='change' || m.key==='outer')
  const tips=new Map<number,string>()
  // A single lane boundary can trigger several findings. Keep their advice together.
  for(const [index,event] of eventsFor(end,language).entries()) {
    const prior=tips.get(event.tick)
    const {rule}=end.events[index]
    let detail=''
    if(rule==='signal' && replay.exitSignal) detail=copy.signalFault[replay.exitSignal]
    if(rule==='early') {
      const arm=timeline.find(m=>m.tick===event.tick && (m.key==='first'||m.key==='second'))
      if(arm) detail=arm.key==='first' ? copy.earlyFirst : copy.earlySecond
    }
    if(rule==='contact' || rule==='nearMiss') detail=event.title+'.'
    tips.set(event.tick,[prior,detail,event.tip].filter(Boolean).join(' '))
  }
  // Keep the cause with the recorded finding until the next replay marker.
  // Before the markings the car cannot yet occupy the circulating lane, so
  // braking here means the simulation predicted a merge conflict.
  for(const {rule,tick} of end.events) {
    if(rule!=='yield' && rule!=='outerGap') continue
    const frame=frames.find(f=>f.tick===tick)
    if(frame?.world!=='roundabout' || !frame.braking || !tips.has(tick)) continue
    if(rule==='outerGap') tips.set(tick,copy.closing+' '+tips.get(tick))
    else if(toYieldMarkings(frame)!==undefined) tips.set(tick,copy.conflict+' '+tips.get(tick))
  }

  const {distance,speed}=replayUnits(language)
  const text=sharedStreetReplayText[language]
  function describe(frame:RoundaboutState) {
    const {name,limit}=roundaboutStreet(frame)
    const own=[exampleCar ?? text.own,speed(Math.abs(frame.speed),limit),name+' '+limit+' km/h']
    const last=frame.dual ? undefined : changes.find(m=>m.tick<=frame.tick)
    const showChange=last && (frame.phase==='exit' || frame.tick===last.tick)
    if(!showChange) own.push(copy.state[frame.signal])
    const remaining=toYieldMarkings(frame)
    if(remaining!==undefined) own.push(copy.markings+' '+distance(remaining))
    const other=[frame.dual ? copy.outerCar : copy.traffic,speed(frame.trafficSpeed)]
    if(frame.braking) other.push(copy.braking)
    const gap=roundaboutGap(frame)
    if(gap) other.push(text.gap+' '+distance(gap.distance))
    if(frame.dual && frame.dual.outerAt===null && !frame.dual.exiting) other.push(copy.position[outerCarPosition(frame)])
    const rows=[own.join(' · '),other.join(' · ')]
    if(showChange) rows.push(copy.lastChange+' · '+last.label)
    if(!frame.dual && tips.has(frame.tick)) rows.push(destination)
    return {...adviceAt(frame),reading:rows.join('\n')}
  }

  function adviceAt(frame:RoundaboutState) {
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
      const lastIssue=frame.events.filter(e=>e.rule!=='speed').at(-1) ?? frame.events.at(-1)
      const message=lastIssue ? tips.get(lastIssue.tick)! : exampleCar ? copy.finished : dual ? review.dualClear : review.ringClear(exitNumber,street)
      return {label,message}
    }
    const advice=tips.get(current?.tick ?? -1)
    if(advice) return {label,message:advice}
    const navigation=roundaboutNavigation(frame,undefined,language)
    let message=navigation.instruction
    if(!dual && frame.phase==='approach') {
      const car=circulatingAtEntry(circulatingPose(frame.trafficDistance))
      const cue=residentialCueText[language]
      message=car==='approaching' ? copy.approach : car==='passing' ? cue.ringPassing : cue.ringPassed
    }
    if(current) {
      switch(current.key) {
        case 'firstMirror':
          message=copy.mirror
          break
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
    drawTrace('trace-player',recordedTrace(replay.own,frame.tick))
    drawTrace('trace-traffic',recordedTrace(replay.traffic,frame.tick))
    el('ring-gap').setAttribute('d',roundaboutGap(frame)?.path ?? '')
    el('ring-target').setAttribute('transform',`translate(${goal.x} ${goal.z}) rotate(${bearing})`)
  }
  return {world:'roundabout' as const,title,timeline,observations,describe,project}
}
