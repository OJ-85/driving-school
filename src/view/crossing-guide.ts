import {crossingReplayText} from '../content/crossing-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {residentialReview,residentialRule} from '../content/residential-feedback'
import {crossingRoad} from '../content/road-scenarios'
import {screenedCrossingText} from '../content/screened-crossing-text'
import {crossingPracticeText,demisterText} from '../content/urban-practice-text'
import {crossings,vanFront,vanSightObstruction,vanScreensWalker,type CrossingState} from '../sim/crossing'
import type {Session} from '../sim/replay'
import {driverEye} from '../sim/vehicle'
import {crossingPhase,crossingReplay} from './crossing-replay'

const el=(id:string)=>document.getElementById(id)!

export function projectCrossing(state:CrossingState) {
  const {centerZ:z,endX,screened}=crossingRoad
  const x=state.walkerX
  const ring=el('pedestrian-position')
  ring.setAttribute('cx',String(x))
  ring.setAttribute('cy',String(z))
  el('pedestrian-path').setAttribute('d',x-endX>1.8 && state.runStartedAt!==null ?
    `M${x-1.25} ${z} H${endX} m1 -.7 l-1 .7 1 .7` : '')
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

export function crossingGuide(frames:readonly Session[],language:LessonLanguage) {
  const guide=crossingReplay(frames)
  if(!guide) return
  const copy=crossingReplayText[language], practice=crossingPracticeText[language]
  const screened=screenedCrossingText[language], review=residentialReview[language]
  const labels={...copy.labels,brake:practice.brake,run:practice.run,demisted:demisterText[language].visible}
  const title=guide.van ? copy.vanTitle : copy.title
  const timeline=guide.timeline.map(({key,tick})=>({key,tick,label:labels[key]}))
  const observations=guide.observations.map(({key,tick})=>({tick,
    label:key==='brake'|| key==='run' ? practice[key] : screened[key]}))
  const phases={...copy.phase,child:practice.ready,run:practice.running,
    pavement:guide.child ? practice.clear : screened.clear,
    clear:guide.van ? review.stopped : review.clear,timeout:review.crossingTimeout}
  return {world:'crossing' as const,title,timeline,observations,
    describe(frame:CrossingState) {
      const phase=crossingPhase(guide,frame)
      const message=phase==='contact'||phase==='nearMiss'||phase==='pass'||phase==='yield'||phase==='mist'
        ? residentialRule('crossing',phase,crossings.rules[phase],language).tip : phases[phase]
      const label=vanScreensWalker(frame) ? screened.blocked :
        frame.waitingForCar ? labels.yield : phase==='mist' ? demisterText[language].misted : title
      return {message,label}
    },
  }
}
