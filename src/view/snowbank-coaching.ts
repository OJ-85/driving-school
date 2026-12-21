import {brakingSurfaces} from '../content/braking-surfaces'
import {cityCueText} from '../content/city-cue-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {peltotieText} from '../content/peltotie-text'
import {residentialCueText} from '../content/residential-cue-text'
import {riskCueText} from '../content/risk-cue-text'
import {ruralCueText} from '../content/rural-cue-text'
import {junctionWinter,leftViewBlocked} from '../content/winter-junction'
import type {KeyLabel} from '../controls/bindings'
import {beforeJunction,junctionStreet,passedPlayerLane,type State} from '../sim/intersection'

const choose={
  fi:'Lähde liikkeelle vasta, kun väli riittää',
  sv:'Kör först när luckan är tillräckligt stor',
  en:'Move off only when the gap is long enough',
}
const creep={
  fi:'Napauta kaasua kerran ja vapauta se',
  sv:'Tryck lätt på gasen en gång och släpp den',
  en:'Tap the accelerator once and release it',
}

export function snowbankGuidance(s:State,language:LessonLanguage,key:KeyLabel) {
  const winter=junctionWinter(s.junction)
  if(!winter || s.outcome!=='driving')return
  const city=cityCueText[language],snow=riskCueText[language],side=residentialCueText[language]
  const gas=key('gas',language),brake=key('brake',language)
  const stop=s.speed>0 ? city.brake(brake) : peltotieText[language].hold(brake)
  const limit=junctionStreet(s.junction,s.z).limit/3.6
  const release=city.releaseHandbrake(key('parkingBrake',language))
  function through(){
    if(s.speed>limit)return ruralCueText[language].slow(brake)
    if(s.parkingBrake)return release
    // Leave room for a delayed key release and the pedal easing back.
    return s.speed<limit-3.75+Math.min(.6,s.pedal) ? city.gas(gas) : snow.coast
  }
  if(!beforeJunction(s.z))return {action:through()}

  // The driver can only see the bank here. Leave time to react, then
  // account for snow grip and the front bumper at the junction boundary.
  if(leftViewBlocked(s.x,s.z,winter)){
    const braking=s.speed**2/(2*brakingSurfaces.snow.deceleration)
    const near=!beforeJunction(s.z-braking-s.speed*1.1-.2)
    if(near || (s.brake>.03 && s.speed>1))return {action:ruralCueText[language].slow(brake)}
    if(s.parkingBrake)return {action:release}
    // Let a short press build enough throttle to overcome rolling resistance
    // before showing the release cue, including at a high refresh rate.
    return {action:s.brake<.03 && s.pedal<.3 && s.speed<.55 ? creep[language]+' ('+gas+').' : snow.coast}
  }

  // Show one key at a time and use only checks accepted by the simulation.
  if(!s.sawLeft || !s.sawRight){
    const scan=!s.sawRight ? side.scanRight(key('lookRight',language)) : side.scanLeft(key('lookLeft',language))
    return {action:stop+' '+scan,hint:snow.viewOpens}
  }
  // With continuous traffic the learner chooses the gap. A temporary
  // absence of vehicles is not evidence that the stream has ended.
  if(s.gaze!=='forward')return {action:stop}
  if(s.flow)return {action:s.parkingBrake ? release : choose[language]+' ('+gas+').'}
  if(s.traffic.some(car=>!passedPlayerLane(car,s.x)))return {action:stop}
  return {action:through()}
}
