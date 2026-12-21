import type { LessonLanguage } from '../content/lesson-translations'
import { cityCueText } from '../content/city-cue-text'
import { nightDrivingText } from '../content/night-driving-text'
import { riskCueText } from '../content/risk-cue-text'
import type { KeyLabel } from '../controls/bindings'
import { nightRoad, type NightState } from '../sim/night-road'
import { laneSpeedCap } from '../sim/vehicle'

const text = {
  fi:{
    dip:'Vaihda lähivaloille', keep:'Pidä lähivalot kohtaamisen ajan.', main:'Vaihda kaukovaloille',
    pedestrian:'Ilmoita jalankulkijan havainto', animal:'Ilmoita eläinhavainto',
    watch:'Seuraa tien reunoja.', wait:'Pidä jarru painettuna', clear:'Jatka Metsätietä.',
  },
  sv:{
    dip:'Blända av till halvljus', keep:'Behåll halvljuset under mötet.', main:'Slå på helljuset',
    pedestrian:'Markera när du ser den gående', animal:'Markera när du ser djuret',
    watch:'Håll uppsikt över vägrenarna.', wait:'Håll bromsen nere', clear:'Fortsätt längs Metsätie.',
  },
  en:{
    dip:'Dip your headlights', keep:'Keep dipped headlights on until you pass.', main:'Switch to main beam',
    pedestrian:'Mark the pedestrian when you see them', animal:'Mark the animal when you see it',
    watch:'Watch both verges.', wait:'Hold the brake', clear:'Continue along Metsätie.',
  },
}

function beamCue(s:NightState,language:LessonLanguage,key:KeyLabel) {
  const copy=text[language]
  const gap=s.z-s.oncomingZ
  if (!s.animal && gap>0) {
    if (!s.highBeam) return copy.keep
    // Allow two seconds for the switch even if the learner accelerates.
    // Using the speed cap keeps the prompt stable while they slow down.
    const oncoming=(s.meetingTraffic ?? nightRoad.traffic).oncoming
    const lead=2*(laneSpeedCap+oncoming.speed)
    if (gap>nightRoad.triggers.glareDistance+lead) return
    return copy.dip+' ('+key('headlights',language)+').'
  }
  if (!s.highBeam) return copy.main+' ('+key('headlights',language)+').'
}

export function nightGuidance(s:NightState,language:LessonLanguage,key:KeyLabel) {
  if (s.outcome!=='driving') return
  const copy=text[language],city=cityCueText[language],wild=nightDrivingText[language]
  const coast=riskCueText[language].coast
  const brake=()=>s.speed>0 ? city.brake(key('brake',language)) : copy.wait+' ('+key('brake',language)+').'
  function rolling(pace:number) {
    if (s.parkingBrake) return city.releaseHandbrake(key('parkingBrake',language))
    // Let an existing accelerator press build a little speed before
    // coasting. A single cut-off makes the prompt flicker near the target.
    const release=pace+Math.min(1,2*s.pedal)
    return s.speed<release ? city.gas(key('gas',language)) : coast
  }
  const animal=s.animal
  if (animal && s.spottedTick!==null) {
    const name=wild.names[animal.species]
    if (animal.clearedAt!==null) return {hint:wild.continue(name),action:rolling(10)}
    // Editor animals move only at their authored distance. Built-in animals
    // also cross on a timer, so the learner can stop and wait straight away.
    const approach=animal.authoredMotion && animal.startedAt===null &&
      s.z-animal.z>Math.max(6,animal.authoredMotion.triggerDistance)
    if (approach && s.speed<3) return {hint:wild.spotted(name)+'.',action:rolling(1.5)}
    return {hint:s.speed>0 ? wild.slow(name) : wild.spotted(name)+'.',action:brake()}
  }

  // Never consult sight lines, target positions or animal motion to suggest
  // a sighting. Only a successful report or a recorded miss ends the reminder.
  const missed=s.events.some(e=>e.rule==='missed' || e.rule==='animalMissed')
  const watching=s.spottedTick===null && !missed
  const hint=watching ? copy.watch : missed ? copy.clear : riskCueText[language].spotted
  const lights=beamCue(s,language,key)
  const mark=watching ? (animal ? copy.animal : copy.pedestrian)+' ('+key('spotHazard',language)+').' : ''
  const pedal=animal && watching ? coast : rolling(watching ? 6 : 10)
  const action=[lights,lights && pedal===coast ? '' : pedal,mark].filter(Boolean).join(' ')
  return {hint,action}
}
