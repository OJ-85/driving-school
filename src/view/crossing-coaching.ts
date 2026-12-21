import {brakingSurfaces} from '../content/braking-surfaces'
import {cityCueText} from '../content/city-cue-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {riskCueText} from '../content/risk-cue-text'
import {crossingRoad} from '../content/road-scenarios'
import {ruralCueText} from '../content/rural-cue-text'
import {seasonalPatches} from '../content/seasonal-crossing'
import type {KeyLabel} from '../controls/bindings'
import {approachRange,crossingDistance,crossings,vanFront,vanStopStart,walkerOnFarPavement,type CrossingState} from '../sim/crossing'
import {viewObscured} from '../sim/condensation'

const text={
  fi:{
    hold:'Pidä jarru painettuna',
    check:'Tarkista suojatien molemmat päät. Jatka vasta, kun suojatie on vapaa',
  },
  sv:{
    hold:'Håll bromsen nere',
    check:'Kontrollera båda ändarna av övergångsstället. Kör vidare först när det är fritt',
  },
  en:{
    hold:'Hold the brake',
    check:'Check both ends of the crossing. Continue only when it is clear',
  },
}

function stoppingPrompt(s:CrossingState,distance:number,range:number) {
  // Leave room for the learner and the simulated pedal to respond. On the
  // seasonal routes allow for the lower grip ahead, before reaching the patch.
  const grip=s.season ? seasonalPatches[s.season].deceleration :
    s.surface ? brakingSurfaces[s.surface].deceleration : 7.65
  const stop=1.5+1.1*s.speed+s.speed**2/(2*grip)
  return distance<=stop || (s.brake>.01 && distance<=range)
}

export function crossingAction(s:CrossingState,language:LessonLanguage,key:KeyLabel) {
  if(s.outcome!=='driving' || s.authored || s.runStartedAt!==undefined || (s.glass && viewObscured(s.glass)))return
  const city=cityCueText[language],copy=text[language]
  const gas=key('gas',language),brake=key('brake',language)
  const stop=()=>s.speed>0 ? city.brake(brake) : copy.hold+' ('+brake+').'
  const roll=(pace:number)=>s.parkingBrake ? city.releaseHandbrake(key('parkingBrake',language)) :
    s.speed<pace+Math.min(.8,s.pedal*2) ? city.gas(gas) : riskCueText[language].coast
  const van=crossings.scenarios[s.crossing].stoppedVan
  const distance=crossingDistance(s)
  const range=van ? vanStopStart-vanFront : approachRange
  // In the visibility exercises the learner judges when to move on. Neither
  // arrival at the kerb nor reaching the far pavement changes the prompt.
  const visibility=!van && s.crossing!=='walking'
  const check=visibility && (s.approachStop!==undefined || distance<=0)
  // After a rolling pass a stop beside the van is no longer possible.
  // Keep the recorded error and let the driver finish once the path is clear.
  const clear=!visibility && (!van || s.stoppedBeside || distance<0) && walkerOnFarPavement(s)
  if(!clear && !check){
    if(s.stoppedBeside || stoppingPrompt(s,distance,range))return stop()
    return roll(2)
  }
  if(s.speed>crossingRoad.lane.street.limit/3.6)return ruralCueText[language].slow(brake)
  if(check && distance>=-crossings.map.depth && !s.parkingBrake)
    return s.speed<3 ? copy.check+' ('+gas+').' : riskCueText[language].coast
  return roll(4)
}
