import {cockpitGaze} from '../content/cockpit-language'
import {cycleTurnReplayText} from '../content/cycle-turn-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {residentialReview} from '../content/residential-feedback'
import {turnRoads} from '../content/road-scenarios'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {turnStreet} from '../sim/turn-route'
import {carHalfSize,riderFootprints} from '../sim/collisions'
import {eventsFor} from '../learning/assessment'
import {riderCrossing,riderCrossingDistance,type CycleTurnState} from '../sim/cycle-turn'
import type {Session} from '../sim/replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {nearbyGap} from './nearby-gap'
import {replayUnits} from './replay-units'
import {turnLooks} from './turn-looks'
import {turnIndicators} from './turn-indicators'

const road=turnRoads['cycle-turn']

function riderConflict(rule:CycleTurnState['events'][number]['rule']) {
  return rule==='yield' || rule==='contact' || rule==='nearMiss' ||
    rule==='scooterYield' || rule==='scooterContact' || rule==='scooterNearMiss'
}

export function cycleTurnConflictTick(end:CycleTurnState,after=0) {
  return end.events.find(event=>event.tick>after && riderConflict(event.rule))?.tick
}

export function riderGap(frame:CycleTurnState) {
  return nearbyGap(frame,{x:road.trackX,z:frame.cyclistZ,heading:0},frame.riderKind,frame.outcome==='collision')
}

// Compare the two footprints along the approach, independently of which
// camera is selected. Their relative position does not identify a sighting.
export function riderPosition(frame:CycleTurnState) {
  const car=Math.abs(Math.cos(frame.heading))*carHalfSize.y+Math.abs(Math.sin(frame.heading))*carHalfSize.x
  const limit=car+riderFootprints[frame.riderKind].y
  const behind=frame.cyclistZ-frame.z
  return behind>limit ? 'behind' : behind < -limit ? 'ahead' : 'alongside'
}

export function cycleTurnGuide(frames:readonly Session[],language:LessonLanguage,exampleCar?:string) {
  const end=frames.at(-1)
  if(end?.world!=='cycle-turn') return
  const scooter=end.riderKind==='scooter'
  const copy=cycleTurnReplayText[language],review=residentialReview[language]
  const rider=copy.rider(scooter), gaze=cockpitGaze[language]
  const labels={...copy.labels,
    crossing:rider+' · '+copy.labels.crossing,across:rider+' · '+copy.labels.across}
  const {markers:timeline,checksAt}=turnLooks(frames,language,copy.labels)
  const indicators=turnIndicators(end,language)
  const own:Position[]=[],traffic:Position[]=[]
  let previous:CycleTurnState|undefined
  let braked=false
  let stopped:number|undefined,resumed:number|undefined
  function mark(key:keyof typeof labels,tick:number) {
    timeline.push({tick,key,label:labels[key]})
  }
  for(const frame of frames) {
    if(frame.world!=='cycle-turn' || previous?.tick===frame.tick) continue
    const {tick,x,z,cyclistZ}=frame
    own[tick]={x,z}
    traffic[tick]={x:road.trackX,z:cyclistZ}
    if(previous) {
      if(!braked && frame.brake>0) {
        mark('brake',tick)
        braked=true
      }
      indicators.observe(previous,frame)
      if(!frame.turning && frame.outcome==='driving') {
        if(stopped===undefined && previous.speed>0 && frame.speed===0) {
          stopped=tick
          mark('stopped',tick)
        }
        if(stopped!==undefined && resumed===undefined && frame.speed>0) {
          resumed=tick
          mark('resumed',tick)
        }
      }
      if(frame.turning && !previous.turning) mark('turn',tick)
      const position=riderCrossing(frame)
      if(position!=='approaching' && position!==riderCrossing(previous)) mark(position,tick)
    }
    previous=frame
  }
  timeline.push(...indicators.markers())
  // Closest passes may be reported several frames after their recorded tick.
  const tips=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    const key=end.events[index].rule
    timeline.push({tick,key,label:title})
    const advice=tips.get(tick) ?? []
    if(riderConflict(key)) advice.unshift(title+'. '+tip)
    else advice.push(key==='signal' ? indicators.tip(tip) : tip)
    tips.set(tick,advice)
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  const observations=timeline.filter(m=>m.key==='turn' || m.key==='crossing' || m.key==='across')

  const {distance,speed}=replayUnits(language)
  const text=sharedStreetReplayText[language]
  function describe(frame:CycleTurnState) {
    const gap=riderGap(frame)
    const {name,limit}=turnStreet(frame.world,frame)
    const own=[exampleCar ?? text.own,speed(Math.abs(frame.speed),limit),indicators.reading(frame.signal),name+' '+limit+' km/h']
    if(gap) own.push(text.gap+' '+distance(gap.distance))
    const other=[rider,speed(frame.cyclistSpeed)]
    if(!frame.turning) other.push(copy[riderPosition(frame)])
    if(frame.yielding) other.push(frame.cyclistSpeed>0 ? copy.braking : copy.waiting)
    // Use the same leading and trailing edges as the two timeline markers.
    const remaining=riderCrossingDistance(frame)
    other.push(remaining>0 ? copy.toCrossing+' '+distance(remaining) :
      riderCrossing(frame)==='crossing' ? copy.onCrossing : copy.clear)
    const reading=[own.join(' · '),other.join(' · '),...checksAt(frame.tick)]
    return {...adviceAt(frame),reading:reading.join('\n')}
  }

  function adviceAt(frame:CycleTurnState) {
    const {tick,outcome}=frame
    const label=frame.gaze==='mirror-right' || frame.gaze==='shoulder-right' ? gaze[frame.gaze] : rider
    if(tips.has(tick)) return {label,message:tips.get(tick)!.join(' ')}
    if(outcome==='timeout') return {label,message:review.turnTimeout}
    if(outcome==='finished' && !frame.events.length) return {label,message:exampleCar ? copy.finished : review.turnClear(scooter)}
    if(tick===stopped) return {label,message:copy.stopped}
    if(tick===resumed) return {label,message:copy.resumed}
    if(frame.gaze==='mirror-right') return {label,message:frame.mirrorChecked ? copy.mirror : copy.late}
    if(frame.gaze==='shoulder-right') return {label,message:frame.shoulderChecked ? copy.shoulder : copy.late}
    const issue=frame.events.filter(e=>e.rule!=='speed').at(-1) ?? frame.events.at(-1)
    if(issue) return {label,message:tips.get(issue.tick)!.join(' ')}
    return {label,message:frame.turning ? copy.turn : copy.approach}
  }

  function project(frame:CycleTurnState) {
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    drawTrace('trace-traffic',recordedTrace(traffic,frame.tick,1.4))
    document.getElementById('rider-gap')!.setAttribute('d',riderGap(frame)?.path ?? '')
    const crossing=document.getElementById('rider-crossing')!
    crossing.setAttribute('display',riderCrossing(frame)==='crossing' ? 'inline' : 'none')
    crossing.setAttribute('x',String(road.trackX-road.trackWidth/2))
    crossing.setAttribute('y',String(road.northEdge))
    crossing.setAttribute('width',String(road.trackWidth))
    crossing.setAttribute('height',String(road.southEdge-road.northEdge))
    const marker=document.getElementById('rider-position')!
    marker.setAttribute('cx',String(road.trackX))
    marker.setAttribute('cy',String(frame.cyclistZ))
  }
  return {world:'cycle-turn' as const,title:copy.title(scooter),timeline,observations,describe,project}
}
