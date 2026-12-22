import {crossingReplayText} from '../content/crossing-replay-text'
import {speedLimitLabel} from '../content/cockpit-language'
import {speedReading} from '../content/speed-feedback'
import type {LessonLanguage} from '../content/lesson-translations'
import {residentialReview,residentialRule} from '../content/residential-feedback'
import {crossingRoad} from '../content/road-scenarios'
import {screenedCrossingText} from '../content/screened-crossing-text'
import {crossingPracticeText,demisterText} from '../content/urban-practice-text'
import {crossings,vanFront,vanSightObstruction,vanScreensWalker,type CrossingState} from '../sim/crossing'
import type {Session} from '../sim/replay'
import {driverEye,type Input} from '../sim/vehicle'
import {crossingPhase,crossingReplay} from './crossing-replay'
import {crossingMeasurements} from './crossing-measurements'

const el=(id:string)=>document.getElementById(id)!

export function crossingSpeed(speed:number,language:LessonLanguage) {
  return (speed*3.6).toLocaleString(language,{minimumFractionDigits:1,maximumFractionDigits:1})+' km/h'
}

function projectCrossing(state:CrossingState) {
  const {centerZ:z,screened}=crossingRoad
  const x=state.walkerX
  const ring=el('pedestrian-position')
  ring.setAttribute('cx',String(x))
  ring.setAttribute('cy',String(z))
  const van=crossings.scenarios[state.crossing].stoppedVan ? screened.van : undefined
  el('van-front').setAttribute('d',van ? `M${van.x-van.width/2} ${vanFront+.6} v-.6 h${van.width} v.6` : '')
  const eye=driverEye(state)
  const obstruction=vanSightObstruction(state)
  const target=obstruction ?? {x,z}
  const sight=el('pedestrian-sight')
  sight.setAttribute('stroke',obstruction ? '#ff694b' : '#fff')
  sight.setAttribute('d',van && eye.z>z ? `M${eye.x} ${eye.z} L${target.x} ${target.z}` : '')
  el('sight-end').setAttribute('d',obstruction ?
    `M${target.x} ${target.z} m-.65 -.65 l1.3 1.3 m0 -1.3 l-1.3 1.3` : '')
}

export function crossingGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]=[],exampleCar?:string) {
  const guide=crossingReplay(frames)
  if(!guide) return
  const data=crossingMeasurements(frames,inputs,guide,language,exampleCar)
  const copy=crossingReplayText[language], practice=crossingPracticeText[language]
  const screened=screenedCrossingText[language], review=residentialReview[language]
  const frontOn=guide.season && guide.patchSpeed!==undefined ?
    practice[guide.season]+' · '+practice.first+' · '+crossingSpeed(guide.patchSpeed,language) : practice.first
  const {excess}=guide
  const labels={...copy.labels,brake:practice.brake,run:practice.run,demisted:demisterText[language].visible,
    speed:speedLimitLabel[language]+' · '+crossingRoad.lane.street.limit+' km/h',
    frontOn,allOn:practice.allOn,rearOn:practice.rearOn,allOff:practice.exit}
  const title=guide.van ? copy.vanTitle : copy.title
  const overhead=(key:string)=>!!guide.season && ['brake','frontOn','allOn','rearOn','allOff'].includes(key)
  const timeline=guide.timeline.map<{key:string,tick:number,label:string,view?:'above'}>(({key,tick})=>({
    key,tick,label:labels[key],view:overhead(key)?'above':undefined,
  }))
  if(data.closest) {
    timeline.push(data.closest)
    timeline.sort((a,b)=>a.tick-b.tick)
  }
  const observationLabels={...labels,...screened}
  const observations=guide.observations.map(({key,tick})=>({tick,label:observationLabels[key],above:overhead(key)}))
  const phases={...copy.phase,child:practice.ready,run:practice.running,
    speed:excess ? speedReading(excess.speedKmh,excess.limit,language) : labels.speed,
    frontOn:practice.frontAdvice,allOn:practice.allAdvice,rearOn:practice.rearAdvice,allOff:practice.exit,
    pavement:guide.child ? practice.clear : screened.clear,
    clear:exampleCar ? copy.comparison.finished : guide.van ? review.stopped : review.clear,timeout:review.crossingTimeout}
  return {world:'crossing' as const,title,timeline,observations,
    project(frame:CrossingState) {
      projectCrossing(frame)
      data.project(frame)
    },
    describe(frame:CrossingState) {
      const phase=crossingPhase(guide,frame)
      if(phase==='mist' && frame.glass && frame.speed===0) {
        const glass=demisterText[language]
        return {label:glass.misted,reading:data.reading(frame),message:frame.glass.blower ? glass.wait : glass.start}
      }
      if(phase==='speed') return {label:labels.speed,reading:data.reading(frame),message:phases.speed}
      const incident=phase==='contact'||phase==='nearMiss'||phase==='pass'||phase==='yield'||phase==='mist'
      let message=incident
        ? labels[phase]+'. '+residentialRule('crossing',phase,crossings.rules[phase],language).tip : phases[phase]
      if(frame.tick===guide.clearLook && (phase==='visible'||phase==='lookRight')) message=phases.lookClear
      if((incident || phase==='stopped') && guide.blockedLook!==undefined && frame.tick>=guide.blockedLook) {
        message+=' '+(guide.clearLook!==undefined && frame.tick>=guide.clearLook ? copy.clearLook : copy.blockedLook)
      }
      const label=incident && phase!=='mist' ? labels[phase] : vanScreensWalker(frame) ? screened.blocked :
        frame.waitingForCar ? labels.yield : phase==='mist' ? demisterText[language].misted : title
      if(excess && frame.tick===excess.tick) message+=' '+phases.speed
      return {message,label,reading:data.reading(frame)}
    },
  }
}
