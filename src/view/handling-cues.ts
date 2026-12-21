import type { LessonLanguage } from '../content/lesson-translations'
import { reverseCornerText } from '../content/handling-text'
import { threePointText } from '../content/three-point-text'
import { threePointGuide } from '../sim/three-point'
import { alignedAfterCorner, reverseCornerGuide } from '../sim/reverse-corner'
import type { KeyLabel } from '../controls/bindings'
import { course, steeringGuide, steeringTarget, type PracticeState } from '../sim/practice'
import { stopMargins, stopPrompt } from '../sim/stop-bay'
import { slowManoeuvreGas } from '../sim/vehicle'
import { avoidanceMotion, bendMotion } from '../sim/risk-track-guidance'
import { cityCueText } from '../content/city-cue-text'
import { ruralCueText } from '../content/rural-cue-text'
import { riskCueText } from '../content/risk-cue-text'
import { peltotieText } from '../content/peltotie-text'

const cues = {
  fi: {
    pullForward:'Aja hitaasti eteenpäin, kunnes auton keula ylittää sinisen ruudun reunan. Pysähdy ja peruuta uudelleen.',
    brakeNow:'Jarruta nyt',past:'Ylitit ruudun päätyrajan.',back:'Tarkista peilit ja katveet. Peruuta hitaasti kohti ruudun keskikohtaa.',
    line:'Ohjaa kohti ruudun keskiviivaa.',
    inspection: 'Säädä istuin ensin sopivalle korkeudelle. Tarkista peilit istuimen säädön jälkeen.',
    rejected: 'Pysäytä auto kokonaan ja valitse vaihde uudelleen jarru pohjassa.',
    gear: (brake:string, gear:string, key:string) => `Pidä jarru pohjassa (${brake}) ja valitse ${gear} (${key}).`,
    rear: 'Tarkista tila takana.', left: 'Ohjaa vasemmalle', right: 'Ohjaa oikealle', release: 'Vapauta ohjaus.',
    gate: (n:number, m:number) => `${n}. portille ${m} m.`,
    straighten: 'Pysähdy suorassa keltaiseen ruutuun.', yellow: 'Pysähdy kokonaan keltaiseen ruutuun.', blue: 'Peruuta kokonaan siniseen ruutuun.',
    centre: (m:number) => 'Ruudun keskelle ' + m + ' m.',
    shoulder: (a:string,b:string) => `Tarkista tila olan yli (${a} tai ${b}) ennen peruutusta.`,
    mirrors: (a:string,b:string,c:string) => `Tarkista takana oleva tila peilistä (${a}, ${b} tai ${c}) ennen peruutusta.`,
    park: (p:string) => `Pysähdy siniseen ruutuun ja valitse jarru pohjassa P (${p}).`,
  },
  sv: {
    pullForward:'Kör långsamt framåt tills bilens front passerar den blå rutans kant. Stanna och backa igen.',
    brakeNow:'Bromsa nu',past:'Du passerade rutans bortre kant.',back:'Kontrollera speglarna och de döda vinklarna. Backa långsamt mot rutans mitt.',
    line:'Styr mot rutans mittlinje.',
    inspection: 'Ställ först in sätet på en lämplig höjd. Kontrollera sedan speglarna.',
    rejected: 'Stanna bilen helt och håll bromsen nedtryckt när du väljer växel igen.',
    gear: (brake:string, gear:string, key:string) => `Håll bromsen nedtryckt (${brake}) och välj ${gear} (${key}).`,
    rear: 'Kontrollera utrymmet bakom bilen.', left: 'Styr åt vänster', right: 'Styr åt höger', release: 'Släpp styrningen.',
    gate: (n:number, m:number) => `${m} m till port ${n}.`,
    straighten: 'Stanna med bilen rakt i den gula rutan.', yellow: 'Stanna med hela bilen i den gula rutan.', blue: 'Backa helt in i den blå rutan.',
    centre: (m:number) => m + ' m till rutans mitt.',
    shoulder: (a:string,b:string) => `Se över axeln (${a} eller ${b}) innan du backar.`,
    mirrors: (a:string,b:string,c:string) => `Kontrollera utrymmet bakom bilen i en spegel (${a}, ${b} eller ${c}) innan du backar.`,
    park: (p:string) => `Stanna i den blå rutan och välj P (${p}) med bromsen nedtryckt.`,
  },
  en: {
    pullForward:'Pull forward slowly until the front of the car crosses the edge of the blue bay. Stop and reverse again.',
    brakeNow:'Brake now',past:'You crossed the far edge of the bay.',back:'Check the mirrors and blind spots. Reverse slowly towards the centre of the bay.',
    line:'Steer towards the centre line of the bay.',
    inspection: 'Adjust the seat to a comfortable height first. Then check the mirrors.',
    rejected: 'Stop the car completely and hold the brake down before selecting the gear again.',
    gear: (brake:string, gear:string, key:string) => `Hold the brake down (${brake}) and select ${gear} (${key}).`,
    rear: 'Check the space behind you.', left: 'Steer left', right: 'Steer right', release: 'Release the steering control.',
    gate: (n:number, m:number) => `${m} m to gate ${n}.`,
    straighten: 'Straighten up and stop in the yellow bay.', yellow: 'Stop with the whole car inside the yellow bay.', blue: 'Reverse fully into the blue bay.',
    centre: (m:number) => m + ' m to the centre of the bay.',
    shoulder: (a:string,b:string) => `Look over your shoulder (${a} or ${b}) before reversing.`,
    mirrors: (a:string,b:string,c:string) => `Check the space behind you in a mirror (${a}, ${b} or ${c}) before reversing.`,
    park: (p:string) => `Stop in the blue bay and hold the brake down while selecting P (${p}).`,
  },
}

export function rejectedGearCue(language: LessonLanguage) {
  return cues[language].rejected
}

export function driveGearCue(language:LessonLanguage, key:KeyLabel, gear:'D'|'R'|'P'='D') {
  const action = gear==='P' ? 'park' : gear==='R' ? 'reverse' : 'drive'
  return cues[language].gear(key('brake',language),gear,key(action,language))
}

export function riskTrackAction(s:PracticeState,language:LessonLanguage,key:KeyLabel,direct:boolean) {
  if ((!s.cornerRun && s.drill!=='avoidance') || s.outcome!=='driving') return
  const city=cityCueText[language]
  if (s.gear!=='D') return s.speed ? city.brake(key('brake',language)) : driveGearCue(language,key)
  if (s.parkingBrake) return city.releaseHandbrake(key('parkingBrake',language))
  const {steer,pedal}=s.cornerRun ? bendMotion(s,direct) : avoidanceMotion(s,direct)
  const action=pedal==='slow' ? ruralCueText[language].slow(key('brake',language)) :
    pedal==='gas' ? city.gas(key('gas',language)) : riskCueText[language].coast
  const copy=cues[language]
  if (!steer) return copy.release+' '+action
  const button=key(steer<0?'steerLeft':'steerRight',language)
  const turn=direct ? peltotieText[language].gentle(steer<0,button) : (steer<0 ? copy.left : copy.right)+' ('+button+').'
  return turn+' '+action
}

function steeringCue(steer:number,language:LessonLanguage,key:KeyLabel) {
  const copy=cues[language]
  return steer < 0 ? copy.left + ' (' + key('steerLeft', language) + ').' : steer > 0 ? copy.right + ' (' + key('steerRight', language) + ').' : copy.release
}

export function threePointGuidance(s:PracticeState,language:LessonLanguage,key:KeyLabel,full=true) {
  const text=threePointText[language],city=cityCueText[language]
  const {leg,started,mirror,shoulder}=s.turn!
  const backing=leg==='back'
  const hint=leg==='first' ? text.firstGoal : backing ? text.backGoal : text.target
  const prompt=(instruction:string)=>({action:text.legs[leg]+' · '+instruction,hint})
  if (!started) {
    if (!mirror) return prompt((backing ? text.rightMirror : text.leftMirror)+' ('+key(backing?'mirror-right':'mirror-left',language)+').')
    if (!shoulder) return prompt((backing ? text.rightShoulder : text.leftShoulder)+' ('+key(backing?'shoulder-right':'shoulder-left',language)+').')
    if (leg==='first' && s.signal!=='left') return prompt(text.signal+' ('+key('signalLeft',language)+').')
  }
  const gear=backing?'R':'D'
  if (s.gear!==gear) return prompt(driveGearCue(language,key,gear))
  const {steer,brake,gas}=threePointGuide(s,leg)
  if (brake) return prompt(text.stop+' ('+key('brake',language)+').')
  const pedal=gas ? city.gas(key('gas',language)) : city.coast
  return prompt(steeringCue(steer,language,key)+' '+(full ? pedal : leg==='last' ? text.target : text.slow))
}

function cornerGoal(s:PracticeState,steer:number,language:LessonLanguage) {
  const text=reverseCornerText[language],copy=cues[language]
  if (!steer && s.z<0) return text.approach(Math.ceil(-s.z))
  if (s.gatesPassed<2) return text.bend
  const bay=course.reverseCorner.bay
  return copy.blue+' '+copy.centre(Math.round(Math.hypot(s.x-bay.x,s.z-bay.z)))
}

export function reverseCornerGuidance(s:PracticeState,language:LessonLanguage,key:KeyLabel) {
  const text=reverseCornerText[language],copy=cues[language],city=cityCueText[language]
  const brake=copy.brakeNow+' ('+key('brake',language)+').'
  const pedal=slowManoeuvreGas(s) ? city.gas(key('gas',language)) : city.coast
  if (!s.reverseStarted) {
    if (s.speed>0) return {action:brake,hint:copy.rear}
    if (!s.sawMirror) return {action:city.rear(key('mirror-center',language),false),hint:text.routeTip}
    if (!s.sawShoulder) return {action:threePointText[language].rightShoulder+' ('+key('shoulder-right',language)+').',hint:copy.rear}
  }
  if (s.gatesPassed===2) {
    const margins=stopMargins(s,'corner')
    if (s.reverseEntry && alignedAfterCorner(s)) {
      if (!s.speed) return {action:driveGearCue(language,key,'P'),hint:text.parked}
      if (s.speed>0 || stopPrompt(s,'corner')) return {action:brake,hint:text.stop}
    }
    // An overshoot needs a fresh entry in reverse. Pull out past the near edge first.
    if (!s.reverseEntry && (margins.inside || margins.far<0) && alignedAfterCorner(s)) {
      if (s.speed<0) return {action:brake,hint:copy.past}
      const action=s.gear==='D' ? copy.release+' '+pedal : driveGearCue(language,key)
      return {action,hint:copy.pullForward}
    }
    if (margins.far<0) return {action:s.speed ? brake : text.retry+' ('+key('retry',language)+').',hint:text.alignmentTip}
  }
  if (s.speed>0 || (s.speed<0 && s.gear!=='R')) return {action:brake,hint:copy.rear}
  if (s.gear!=='R') return {action:driveGearCue(language,key,'R'),hint:s.reverseStarted ? copy.back : copy.rear}
  const steer=reverseCornerGuide(s)
  return {action:steeringCue(steer,language,key)+' '+pedal,hint:cornerGoal(s,steer,language)}
}

export function handlingCue(s: PracticeState, language: LessonLanguage, key: KeyLabel) {
  const copy = cues[language]
  if (s.drill === 'inspection') return copy.inspection
  if (s.turn) return threePointGuidance(s,language,key,false).action
  if (s.drill==='stop' || (s.drill==='combined' && s.phase==='forward')) {
    const margins=stopMargins(s)
    const brake=key('brake',language)
    const distance=copy.centre(Math.round(Math.abs(s.z-course.stopBay.z)))
    if(stopPrompt(s)) return copy.brakeNow+' ('+brake+'). '+(margins.far<0 ? copy.past : distance)
    if(margins.far<0) return copy.past+' '+(s.gear==='R' ? copy.back+' '+distance : copy.gear(brake,'R',key('reverse',language)))
    if(s.gear==='R' && s.speed<0) return copy.brakeNow+' ('+brake+').'
    if(s.gear==='D') return (margins.side<0 ? copy.line : copy.yellow)+' '+distance
  }
  if (s.phase === 'forward' && s.gear !== 'D') return driveGearCue(language,key)
  if (s.drill === 'steering') {
    const target = steeringTarget(s)
    const metres = Math.round(Math.hypot(s.x - target.x, s.z - target.z))
    const direction = steeringCue(steeringGuide(s),language,key)
    const goal = s.gatesPassed < course.steeringGates.length ? copy.gate(s.gatesPassed + 1, metres) : copy.straighten + ' ' + copy.centre(metres)
    return direction + ' ' + goal
  }
  const straightReverse=s.variant==='reverse' || (s.drill==='combined' && s.phase==='reverse')
  if (straightReverse) {
    const margins=stopMargins(s,'blue')
    const brake=key('brake',language)
    if((s.speed<0 && stopPrompt(s,'blue')) || (s.speed>0 && margins.near<0)) {
      return copy.brakeNow+' ('+brake+'). '+(margins.far<0 ? copy.past : copy.centre(Math.round(Math.abs(s.z-course.reverseBay.z))))
    }
    if(!s.reverseEntry && (margins.far<0 || margins.inside)) {
      return s.gear==='D' ? copy.pullForward : copy.gear(brake,'D',key('drive',language))+' '+copy.pullForward
    }
    if(s.speed<0 && margins.side<0) return copy.line
  }
  const corner = s.variant === 'reverseCorner'
  if ((straightReverse || corner) && s.eventTick === null) {
    if (s.speed>0 && !s.reverseStarted) return copy.brakeNow+' ('+key('brake',language)+')'
    if (!s.sawMirror) return copy.mirrors(key('mirror-left', language), key('mirror-center', language), key('mirror-right', language))
    if (!s.sawShoulder) return copy.shoulder(key('shoulder-left', language), key('shoulder-right', language))
  }
  if (s.phase === 'reverse' && s.reverseEntry && (!corner || alignedAfterCorner(s))) {
    if (!s.speed) return copy.park(key('park', language))
    if (corner && stopPrompt(s,'corner')) return copy.brakeNow+' ('+key('brake',language)+'). '+reverseCornerText[language].stop
  }
  if (s.phase === 'reverse' && s.gear !== 'R') return copy.gear(key('brake', language), 'R', key('reverse', language)) + ' ' + copy.rear
  if (corner) {
    const steer = reverseCornerGuide(s)
    const goal = cornerGoal(s,steer,language)
    return !steer && s.z<0 ? goal : steeringCue(steer,language,key) + ' ' + goal
  }
  const forward = s.phase === 'forward'
  const target = forward ? course.stopBay : course.reverseBay
  return (forward ? copy.yellow : copy.blue) + ' ' + copy.centre(Math.round(Math.hypot(s.x - target.x, s.z - target.z)))
}
