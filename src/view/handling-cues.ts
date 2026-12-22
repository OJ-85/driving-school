import type { LessonLanguage } from '../content/lesson-translations'
import { handlingText, reverseCornerText } from '../content/handling-text'
import { cabinLabels, cockpitGaze } from '../content/cockpit-language'
import { threePointText } from '../content/three-point-text'
import { threePointGuide } from '../sim/three-point'
import { alignedAfterCorner, reverseCornerGuide } from '../sim/reverse-corner'
import type { KeyLabel } from '../controls/bindings'
import { cabinShortcut, padCheck, type CabinCommand } from '../controls/cabin-pad'
import { alignedInSteeringBay, course, inspectionMirrors, steeringGuide, steeringTarget, uncheckedMirrors, type Cabin, type PracticeState } from '../sim/practice'
import { bayApproach, stopMargins, stopPrompt } from '../sim/stop-bay'
import { HZ, slowManoeuvreGas } from '../sim/vehicle'
import { freshExitCheck, type VehicleExit } from '../sim/vehicle-exit'
import { avoidanceMotion, bendMotion } from '../sim/risk-track-guidance'
import { cityCueText } from '../content/city-cue-text'
import { ruralCueText } from '../content/rural-cue-text'
import { riskCueText } from '../content/risk-cue-text'
import { peltotieText } from '../content/peltotie-text'
import { manualGuidance, type ClutchControl } from './launch-coaching'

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
    park: (p:string,brake:string) => `Pysähdy siniseen ruutuun ja valitse jarru pohjassa (${brake}) P (${p}).`,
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
    park: (p:string,brake:string) => `Stanna i den blå rutan och välj P (${p}) med bromsen nedtryckt (${brake}).`,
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
    park: (p:string,brake:string) => `Stop in the blue bay and hold the brake down (${brake}) while selecting P (${p}).`,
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

function reverseCheck(s:PracticeState,language:LessonLanguage,key:KeyLabel,full:boolean) {
  if (s.reverseStarted || s.uncheckedReverseTick!==null) return
  const copy=cues[language]
  if (!s.sawMirror) return full ? cityCueText[language].rear(key('mirror-center',language),false) :
    copy.mirrors(key('mirror-left',language),key('mirror-center',language),key('mirror-right',language))
  if (!s.sawShoulder) return full ? threePointText[language].rightShoulder+' ('+key('shoulder-right',language)+').' :
    copy.shoulder(key('shoulder-left',language),key('shoulder-right',language))
}

export function reverseCornerGuidance(s:PracticeState,language:LessonLanguage,key:KeyLabel) {
  const text=reverseCornerText[language],copy=cues[language],city=cityCueText[language]
  const brake=copy.brakeNow+' ('+key('brake',language)+').'
  const pedal=slowManoeuvreGas(s) ? city.gas(key('gas',language)) : city.coast
  if (!s.reverseStarted && s.speed>0) return {action:brake,hint:copy.rear}
  const check=reverseCheck(s,language,key,true)
  if (check) return {action:check,hint:s.sawMirror ? copy.rear : text.routeTip}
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

function isStraightBay(s:PracticeState) {
  return s.variant==='stop' || s.variant==='reverse' || s.variant==='combined'
}

export function straightBayGuidance(s:PracticeState,language:LessonLanguage,key:KeyLabel,full=true) {
  const copy=cues[language],city=cityCueText[language]
  const forward=s.phase==='forward'
  const target=forward ? 'yellow' : 'blue'
  const margins=stopMargins(s,target)
  const bay=forward ? course.stopBay : course.reverseBay
  const distance=copy.centre(Math.round(Math.hypot(s.x-bay.x,s.z-bay.z)))
  const brake=key('brake',language)
  const stop={action:copy.brakeNow+' ('+brake+').',hint:margins.far<0 ? copy.past : distance}
  if (s.gear==='N' && s.speed) return stop
  const shift=(gear:'D'|'R',hint:string)=>({action:driveGearCue(language,key,gear),hint})
  const move=(hint:string,slow=true)=>{
    if (!full) return {action:'',hint}
    const {steer,correcting}=bayApproach(s,target)
    if (correcting && Math.abs(s.speed)>2.6) return {action:stop.action,hint:copy.line}
    // Let the car coast between bursts of gas. Use manoeuvring speed for
    // reverse and corrections, with more room to accelerate on the long approach.
    const gas=slow || correcting ? slowManoeuvreGas(s) : s.speed<(s.pedal>.1 ? 4.5 : 3.2)
    const steering=correcting ? steeringCue(steer,language,key)+' ' : ''
    return {action:steering+(gas ? city.gas(key('gas',language)) : city.coast),hint}
  }
  if (forward) {
    if (stopPrompt(s) || (s.speed<0 && margins.far>=0)) return stop
    if (margins.far<0) {
      if (s.gear!=='R') return {action:copy.past+' '+driveGearCue(language,key,'R'),hint:copy.rear}
      return move(copy.back+' '+distance)
    }
    // Even after backing into the yellow bay, the stop must be recorded in D.
    if (s.gear!=='D') return shift('D',copy.yellow)
    return move((margins.side<0 ? copy.line : copy.yellow)+' '+distance,false)
  }

  if ((s.speed<0 && stopPrompt(s,target)) || (s.speed>0 && margins.near<0)) return stop
  // Crossing the blue bay forwards does not count as a reverse entry.
  if (!s.reverseEntry && (margins.far<0 || margins.inside))
    return s.gear==='D' ? move(copy.pullForward) : shift('D',copy.pullForward)
  if (s.speed>0) return stop
  const check=reverseCheck(s,language,key,full)
  if (check) return {action:check,hint:copy.rear}
  if (s.reverseEntry && !s.speed) return {action:copy.park(key('park',language),brake),hint:handlingText[language].blue}
  if (s.gear!=='R') return shift('R',copy.rear)
  return move((margins.side<0 ? copy.line : copy.blue)+' '+distance)
}

function gateGuidance(s:PracticeState,language:LessonLanguage,key:KeyLabel,full=true) {
  const copy=cues[language],city=cityCueText[language]
  const target=steeringTarget(s)
  const metres=Math.round(Math.hypot(s.x-target.x,s.z-target.z))
  const final=s.gatesPassed===course.steeringGates.length
  const hint=final ? copy.straighten+' '+copy.centre(metres) : copy.gate(s.gatesPassed+1,metres)
  const direction=steeringCue(steeringGuide(s),language,key)
  if (!full) return {action:direction,hint}
  const brake=copy.brakeNow+' ('+key('brake',language)+').'
  if (s.gear!=='D' && s.speed) return {action:brake,hint}
  if (final) {
    const margins=stopMargins(s,'steering')
    // At or beyond the centre, avoid prompting another burst of gas if
    // the car stopped too far sideways or at too steep an angle to finish.
    if (s.z<=target.z && !alignedInSteeringBay(s)) {
      const retry=reverseCornerText[language].retry+' ('+key('retry',language)+').'
      return {action:s.speed ? brake : retry,hint:margins.far<0 ? copy.past : copy.straighten}
    }
    if (stopPrompt(s,'steering')) return {action:brake,hint}
  }
  if (s.gear!=='D') return {action:driveGearCue(language,key),hint}
  const pedal=slowManoeuvreGas(s) ? city.gas(key('gas',language)) : city.coast
  return {action:direction+' '+pedal,hint}
}

function cabinAction(text:string,command:CabinCommand,pad:boolean) {
  return pad ? text+' ('+cabinShortcut(command)+')' : text
}

function cabinGuidance(cabin:Cabin,language:LessonLanguage,key:KeyLabel,pad:boolean) {
  const copy=cabinLabels[language]
  if (!cabin.seat) {
    const heights=[copy['seat-low'],copy['seat-middle'],copy['seat-high']]
    return {action:cabinAction(copy.seat,'seat',pad)+' · '+heights.join(' / '),hint:cues[language].inspection}
  }
  const [mirror]=uncheckedMirrors(cabin)
  const progress=copy.mirrors+' · '+cabin.mirrors.length+'/'+inspectionMirrors.length
  const hint=mirror && cabin.mirrorResetTick!==undefined ? copy.reset+' '+progress : progress
  if (!cabin.door) return {action:cabinAction(copy.door,'door',pad),hint}
  if (!cabin.belt) return {action:cabinAction(copy.belt,'belt',pad),hint}
  if (mirror) return {action:cockpitGaze[language][mirror]+' ('+(pad ? padCheck[mirror] : key(mirror,language))+')',hint}
  return {action:cabinAction(copy.finish,'finish',pad),hint:copy.ready}
}

function exitGuidance(exit:VehicleExit,tick:number,language:LessonLanguage,key:KeyLabel,pad:boolean) {
  const copy=handlingText[language]
  if (!exit.parkingBrake) return {action:copy.brake+' ('+(pad ? cabinShortcut('parking-brake') : key('parkingBrake',language))+')',hint:copy.exitTitle}
  if (!exit.engineOff) return {action:cabinAction(copy.engine,'stop-engine',pad),hint:copy.secured}
  if (exit.openedAt!==null) return {action:cabinAction(copy.leave,'leave-vehicle',pad),hint:copy.off}

  const {mirrorTick,shoulderTick,lastCyclistTick}=exit
  const look=(id:'mirror-left'|'shoulder-left')=>cockpitGaze[language][id]+' ('+(pad ? padCheck[id] : key(id,language))+')'
  // Keep the last sighting until the learner actually looks again.
  if (lastCyclistTick!==undefined && lastCyclistTick===Math.max(mirrorTick??-1,shoulderTick??-1)) {
    const side=lastCyclistTick===mirrorTick ? 'mirror-left' : 'shoulder-left'
    return {action:copy.wait+' · '+look(side),hint:copy.doorClosed}
  }
  // Allow a second to act on a prompt. Recheck both views after a sighting,
  // with the shoulder check last, before suggesting the door button.
  if (mirrorTick===null || mirrorTick<=(lastCyclistTick??-1) || !freshExitCheck(mirrorTick,tick+HZ))
    return {action:look('mirror-left'),hint:mirrorTick===null ? copy.off : copy.repeatChecks}
  if (shoulderTick===null || shoulderTick<=mirrorTick)
    return {action:look('shoulder-left'),hint:copy.clearMirror}
  return {action:cabinAction(copy.open,'open-driver-door',pad),hint:copy.clearShoulder}
}

export function handlingGuidance(s:PracticeState,language:LessonLanguage,key:KeyLabel,pad=false,clutch:ClutchControl='button') {
  if (s.variant==='exit' && s.exit) return exitGuidance(s.exit,s.tick,language,key,pad)
  if (s.variant==='inspection') return cabinGuidance(s.cabin,language,key,pad)
  if (s.manual) return manualGuidance(s,language,key,clutch)
  if (s.turn) return threePointGuidance(s,language,key)
  if (s.variant==='reverseCorner') return reverseCornerGuidance(s,language,key)
  if (s.drill==='steering') return gateGuidance(s,language,key)
  if (isStraightBay(s)) return straightBayGuidance(s,language,key)
}

export function handlingCue(s: PracticeState, language: LessonLanguage, key: KeyLabel) {
  const copy = cues[language]
  if (s.drill === 'inspection') return s.cabin.seat ? cabinLabels[language].title : copy.inspection
  if (s.turn) return threePointGuidance(s,language,key,false).action
  if (isStraightBay(s)) {
    const {action,hint}=straightBayGuidance(s,language,key,false)
    return action ? action+' '+hint : hint
  }
  if (s.phase === 'forward' && s.gear !== 'D') return driveGearCue(language,key)
  if (s.drill === 'steering') {
    const {action,hint}=gateGuidance(s,language,key,false)
    return action+' '+hint
  }
  const corner = s.variant === 'reverseCorner'
  if (corner) {
    if (s.speed>0 && !s.reverseStarted) return copy.brakeNow+' ('+key('brake',language)+')'
    const check=reverseCheck(s,language,key,false)
    if (check) return check
  }
  if (s.phase === 'reverse' && s.reverseEntry && (!corner || alignedAfterCorner(s))) {
    if (!s.speed) return copy.park(key('park', language),key('brake',language))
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
