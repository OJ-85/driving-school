import {cityCueText} from '../content/city-cue-text'
import {cityReview} from '../content/city-feedback'
import {cockpitGaze} from '../content/cockpit-language'
import {leftTurnReplayText} from '../content/left-turn-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {junctionNetwork,turnRoads} from '../content/road-scenarios'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {turnStreet} from '../sim/turn-route'
import {eventsFor} from '../learning/assessment'
import {behindOncomingLine,leftTurnLineDistance,oncomingClearedZ as clearedZ,oncomingDistance as toJunction,type LeftTurnState} from '../sim/left-turn'
import type {Session} from '../sim/replay'
import {protectedTurnLights,type Light} from '../sim/traffic-lights'
import {HZ} from '../sim/vehicle'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {nearbyGap} from './nearby-gap'
import {oncomingBadges} from './oncoming-badges'
import {replayUnits} from './replay-units'
import {turnLooks} from './turn-looks'
import {turnIndicators} from './turn-indicators'

const road=turnRoads['left-turn']
const el=(id:string)=>document.getElementById(id)!
const colors:Record<Light,string>={green:'#65f4b1',amber:'#ffcb61',red:'#ff755a','red-amber':'#ff755a'}

function arrow(frame:LeftTurnState) {
  return frame.signalOffsetSeconds===undefined ? undefined :
    protectedTurnLights(frame.tick,frame.signalOffsetSeconds).player
}

// A signal or observation mistake can precede the conflict. Keep an earlier
// stop-line violation first on turns controlled by an arrow.
export function leftTurnIncidentTick(end:LeftTurnState,after=0) {
  return end.events.find(event=>event.tick>after &&
    (event.actor!==undefined || event.rule==='redLight' || event.rule==='amberLight'))?.tick
}

export function oncomingGap(frame:LeftTurnState,index:number) {
  const other={x:road.laneX,z:frame.traffic[index].z,heading:Math.PI}
  const contact=frame.outcome==='collision' && frame.events.some(e=>
    e.tick===frame.tick && e.rule==='contact' && e.actor===index)
  return nearbyGap(frame,other,'car',contact)
}

export function leftTurnGuide(frames:readonly Session[],language:LessonLanguage,exampleCar?:string) {
  const end=frames.at(-1)
  if(end?.world!=='left-turn') return
  const copy=leftTurnReplayText[language],review=cityReview[language]
  const cues=cityCueText[language],gaze=cockpitGaze[language]
  const units=replayUnits(language),text=sharedStreetReplayText[language]
  const title=end.signalOffsetSeconds===undefined ? copy.title : copy.protectedTitle
  const own:Position[]=[],traffic=end.traffic.map(():Position[]=>[])
  const reasons=end.traffic.map(()=>new Map<number,string>())
  const {markers,checksAt}=turnLooks(frames,language,copy.labels)
  const timeline:{tick:number,key:string,label:string,actor?:number}[]=markers
  const indicators=turnIndicators(end,language)
  let previous:LeftTurnState|undefined,turnStart:LeftTurnState|undefined
  let braked=false,lineTick=Infinity
  let stopped:number|undefined,resumed:number|undefined

  for(const frame of frames) {
    if(frame.world!=='left-turn' || previous?.tick===frame.tick) continue
    const {tick,x,z}=frame
    const signal=frame.signalOffsetSeconds===undefined ? undefined :
      protectedTurnLights(tick,frame.signalOffsetSeconds).oncoming
    own[tick]={x,z}
    for(const [actor,car] of frame.traffic.entries()) {
      traffic[actor][tick]={x:road.laneX,z:car.z}
      // A red signal alone does not mean that a distant driver is braking.
      // Use the recorded change in speed and distinguish a queue from the light.
      const atLight=signal && signal!=='green' && behindOncomingLine(car)
      const slowing=previous && car.speed<previous.traffic[actor].speed
      const reason=car.speed===0 ? (atLight && !car.brakingForLead ? copy.atLight : copy.stopped) :
        car.brakingForPlayer ? copy.forYou : car.brakingForLead ? copy.forLead :
        atLight && slowing ? copy.forLight : undefined
      if(reason) reasons[actor].set(tick,reason)
      if(previous && previous.traffic[actor].z<=clearedZ && car.z>clearedZ) {
        timeline.push({tick,key:'cleared'+actor,actor,label:copy.car(actor+1)+' · '+copy.labels.cleared})
      }
    }
    const light=arrow(frame)
    if(light && tick<lineTick && (!previous || light!==arrow(previous))) {
      timeline.push({tick,key:'arrow-'+light,label:cues.arrow+' · '+cues.lights[light]})
    }
    if(previous) {
      const mark=(key:keyof typeof copy.labels)=>timeline.push({tick,key,label:copy.labels[key]})
      if(!braked && frame.brake>0) {
        mark('brake')
        braked=true
      }
      if(!frame.turning) {
        if(stopped===undefined && previous.speed>0 && frame.speed===0) {
          stopped=tick
          mark('stopped')
        }
        if(stopped!==undefined && resumed===undefined && frame.speed>0) {
          resumed=tick
          mark('resumed')
        }
      }
      indicators.observe(previous,frame)
      if(light && lineTick===Infinity && leftTurnLineDistance(previous)>=0 && leftTurnLineDistance(frame)<0) {
        lineTick=tick
        timeline.push({tick,key:'line',label:copy.labels.line+' · '+cues.lights[light]})
      }
      if(frame.turning && !previous.turning) {
        turnStart=frame
        mark('turn')
      }
      if(frame.turnComplete && !previous.turnComplete) mark('complete')
    }
    previous=frame
  }

  timeline.push(...indicators.markers())
  // Near misses are confirmed later. Only the recorded yield events indicate
  // braking for the learner, as opposed to a light or the lead vehicle.
  const tips=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    const {actor,rule}=end.events[index]
    timeline.push({tick,key:rule,label:title,actor})
    const advice=tips.get(tick) ?? []
    if(actor!==undefined && (rule==='yield' || rule==='contact' || rule==='nearMiss')) {
      const car=turnStart && turnStart.tick<=tick ? turnStart.traffic[actor] : undefined
      const details=[copy.incident[rule](actor+1)]
      if(car && car.z<=clearedZ) {
        const remaining=toJunction(car.z)
        details.push(copy.atTurn(remaining>0 ? units.distance(remaining) : undefined,units.speed(car.speed)))
      }
      advice.unshift(...details,tip)
    } else if(rule==='redLight' || rule==='amberLight') advice.unshift(title+'. '+tip)
    else advice.push(rule==='signal' ? indicators.tip(tip) : tip)
    tips.set(tick,advice)
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  const observations=timeline.filter(m=>['line','turn','complete','cleared0','cleared1'].includes(m.key))
  const actorsAt=(tick:number)=>{
    const involved=end.events.filter(e=>e.tick===tick && e.actor!==undefined)
    if(involved.length) return involved.map(e=>e.actor!)
    return observations.filter(m=>m.tick===tick && m.actor!==undefined).map(m=>m.actor!)
  }

  function describe(frame:LeftTurnState) {
    const {name,limit}=turnStreet(frame.world,frame)
    const own=[exampleCar ?? text.own,units.speed(Math.abs(frame.speed),limit),indicators.reading(frame.signal),name+' '+limit+' km/h']
    if(stopped!==undefined && frame.tick===resumed) {
      own.push(copy.waitTime+' '+((resumed-stopped)/HZ).toLocaleString(language,{maximumFractionDigits:2})+' s')
    }
    const light=arrow(frame)
    if(light) {
      own.push(cues.arrow+' · '+cues.lights[light])
      const remaining=leftTurnLineDistance(frame)
      if(frame.tick<lineTick && remaining>=0) own.push(copy.toLine+' '+units.distance(remaining))
    }
    const cars=frame.traffic.map((car,index)=>{
      const row=[copy.car(index+1),units.speed(car.speed)]
      const remaining=toJunction(car.z)
      row.push(remaining>0 ? copy.toJunction+' '+units.distance(remaining) :
        car.z>clearedZ ? copy.labels.cleared : copy.inJunction)
      const reason=reasons[index].get(frame.tick)
      if(reason) row.push(reason)
      const gap=oncomingGap(frame,index)
      if(gap) row.push(text.gap+' '+units.distance(gap.distance))
      return row.join(' · ')
    })
    return {...adviceAt(frame),reading:[own.join(' · '),...cars,...checksAt(frame.tick)].join('\n')}
  }

  function adviceAt(frame:LeftTurnState) {
    const {tick,outcome,traffic,gaze:look}=frame
    const light=arrow(frame)
    const actors=actorsAt(tick)
    const mirror=look==='mirror-left' || look==='mirror-center'
    const label=actors.length ? [...new Set(actors)].map(n=>copy.car(n+1)).join(' · ') :
      mirror || look==='shoulder-left' ? gaze[look] :
      light ? cues.arrow+' · '+cues.lights[light] : copy.car(1)+' · '+copy.car(2)
    const advice=tips.get(tick)
    if(advice) return {label,message:advice.join(' ')}
    if(outcome==='timeout') return {label,message:review.turnTimeout}
    if(outcome==='finished' && !frame.events.length) return {label,message:exampleCar ? copy.finished : light ? review.turnClear : review.turnGap}
    // At the clearance marker explain the remaining traffic even when an
    // earlier fault would otherwise keep its advice on screen.
    if(!light && actors.length) return {label,message:nextCar(traffic[1])}
    if(mirror) return {label,message:frame.mirrorChecked ? copy.mirror : copy.late}
    if(look==='shoulder-left') return {label,message:frame.shoulderChecked ? copy.shoulder : copy.late}
    const issue=frame.events.filter(e=>e.rule!=='speed').at(-1) ?? frame.events.at(-1)
    if(issue) return {label,message:tips.get(issue.tick)!.join(' ')}
    if(light && tick<=lineTick) {
      return {label,message:light==='green' ? copy.green : light==='amber' ? copy.amber : copy.waiting}
    }
    if(frame.turnComplete) return {label,message:copy.exit}
    if(!light && traffic[0].z>clearedZ && (!frame.turning || traffic[1].z<=clearedZ)) return {label,message:nextCar(traffic[1])}
    return {label,message:frame.turning || light ? copy.turn : copy.approach}
  }

  function nextCar(car:LeftTurnState['traffic'][number]) {
    if(car.z>clearedZ) return copy.bothClear
    const distance=toJunction(car.z)
    return distance>0 ? copy.gap(units.distance(distance),units.speed(car.speed)) : copy.inside
  }

  function project(frame:LeftTurnState,metresPerPixel:number) {
    const {tick}=frame
    drawTrace('trace-player',recordedTrace(own,tick))
    const actors=actorsAt(tick)
    const badges=oncomingBadges(frame,metresPerPixel)
    for(const [index,car] of frame.traffic.entries()) {
      el('oncoming-gap-'+index).setAttribute('d',oncomingGap(frame,index)?.path ?? '')
      const trace=recordedTrace(traffic[index],tick)
      // Split the shared lane between the cars so traces never cover the other car.
      const middle=(car.z+frame.traffic[1-index].z)/2
      if(index===0) trace.past=trace.past.filter(p=>p.z>=middle)
      else trace.future=trace.future.filter(p=>p.z<=middle)
      drawTrace(index===0 ? 'trace-traffic' : 'trace-following',trace)
      const badge=el('oncoming-'+index)
      const {x,z,radius}=badges[index]
      badge.setAttribute('transform','translate('+x+' '+z+') scale('+radius/1.55+')')
      badge.setAttribute('stroke',actors.includes(index) ? '#ffcb61' : '#8ee8ff')
    }
    const light=arrow(frame)
    const line=el('turn-stop-line')
    line.setAttribute('d',light ? 'M'+road.center.x+' '+junctionNetwork.lineZ+' h'+road.entrySide : '')
    if(light) line.setAttribute('stroke',colors[light])
  }
  return {world:'left-turn' as const,title,timeline,observations,describe,project}
}
