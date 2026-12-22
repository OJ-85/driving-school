import type { LessonLanguage } from '../content/lesson-translations'
import { manualDrivingText } from '../content/manual-driving-text'
import { padGuideText } from '../content/gamepad-guide-text'
import { wheelGuideText } from '../content/wheel-guide-text'
import type { Action, KeyLabel } from '../controls/bindings'
import { gearLimit, shiftSequence, type GearChange } from '../sim/gear-change'
import { course, type PracticeState } from '../sim/practice'
import { stopMargins, stopPrompt, stopTargets } from '../sim/stop-bay'
import { HZ } from '../sim/vehicle'

const copy = {
  fi: {
    clutch:'Kytkin pohjaan', first:'Valitse ykkönen', neutral:'Valitse vapaa', restart:'Käynnistä moottori',
    second:'Valitse kakkonen', third:'Valitse kolmonen', ease:'Vapauta kaasu',
    coast:'Vapauta jarru', select:'Pidä kytkin pohjassa vaihteen valinnan ajan.',
    incomplete:'Vaihdesarja jäi kesken. Kytke ajossa vaihteet 1, 2, 3 ja 2.',
    brake:'Jarruta', secure:'Kytke seisontajarru', release:'Vapauta seisontajarru',
    gas:'Pidä kaasu painettuna', tap:'Napauta kytkimen nostoa', lift:'Nosta kytkin kokonaan',
    ready:'Lähde ykkösellä kohti keltaista ruutua.',
    stopped:'Pidä auto paikallaan ennen uutta mäkilähtöä.', hold:'Pidä kytkin tässä',
    bite:'Nosta kytkintä vähän kerrallaan tuntumaan.',
    wait:'Pidä kytkin tuntumassa, kunnes auto liikkuu reippaasti.',
    uphill:'Pidä kytkin tuntumassa ja lisää kaasua ylämäkeen.',
    moving:'Auto liikkuu. Voit nyt vapauttaa kytkimen.',
    target:'Aja kohti keltaisen ruudun keskikohtaa.',
    retry:'Yritä uudelleen', missed:'Auto ei enää mahdu ruutuun eteenpäin ajamalla.',
  },
  sv: {
    clutch:'Kopplingen i botten', first:'Lägg i ettan', neutral:'Lägg i friläge', restart:'Starta motorn',
    second:'Lägg i tvåan', third:'Lägg i trean', ease:'Släpp gasen',
    coast:'Släpp bromsen', select:'Håll kopplingen nedtryckt medan du lägger i växeln.',
    incomplete:'Växelföljden blev ofullständig. Koppla in växlarna 1, 2, 3 och 2 under körning.',
    brake:'Bromsa', secure:'Dra åt parkeringsbromsen', release:'Lossa parkeringsbromsen',
    gas:'Håll gasen nere', tap:'Tryck kort för att höja kopplingen', lift:'Släpp upp kopplingen helt',
    ready:'Starta på ettan mot den gula rutan.',
    stopped:'Håll bilen stilla inför nästa start i backen.', hold:'Håll kopplingen här',
    bite:'Släpp upp kopplingen lite i taget till dragläget.',
    wait:'Håll kopplingen i dragläget tills bilen har fått upp farten.',
    uphill:'Håll kopplingen i dragläget och ge mer gas i backen.',
    moving:'Bilen rör sig. Nu kan du släppa upp kopplingen.',
    target:'Kör mot mitten av den gula rutan.',
    retry:'Försök igen', missed:'Bilen får inte längre plats i rutan om du kör framåt.',
  },
  en: {
    clutch:'Clutch down', first:'Select first', neutral:'Select neutral', restart:'Start the engine',
    second:'Select second', third:'Select third', ease:'Release the gas',
    coast:'Release the brake', select:'Keep the clutch down while you select the gear.',
    incomplete:'Gear sequence incomplete. Engage gears 1, 2, 3 and 2 while moving.',
    brake:'Brake', secure:'Set the parking brake', release:'Release the parking brake',
    gas:'Hold the gas', tap:'Tap to lift the clutch', lift:'Lift the clutch fully',
    ready:'Start in first gear towards the yellow bay.',
    stopped:'Keep the car still before starting uphill again.', hold:'Keep the clutch here',
    bite:'Raise the clutch a little at a time to find the biting point.',
    wait:'Keep the clutch at the biting point while the car picks up speed.',
    uphill:'Hold the clutch at the biting point and add gas for the hill.',
    moving:'The car is moving. You can now let the clutch up.',
    target:'Drive towards the centre of the yellow bay.',
    retry:'Try again', missed:'You can no longer fit the car in the bay by driving forwards.',
  },
}

function readyForDownshift(s:PracticeState,shift:GearChange) {
  // Reach at least 0.8 m/s above the highest second-gear engagement speed (6 m/s).
  return shift.thirdPeakSpeed>=6.8 && Math.round(s.z-course.shiftBay.z)<=50
}

function rejection(s:PracticeState,shift:GearChange,language:LessonLanguage) {
  const {rejected}=shift
  const cue=manualDrivingText[language]
  if (rejected && s.tick-rejected.tick<2*HZ) return rejected.reason==='speed' ? cue.slow : cue.clutch
}

export function shiftHint(s:PracticeState, shift:GearChange, language:LessonLanguage, key:KeyLabel) {
  const warning=rejection(s,shift,language)
  if (warning) return warning
  const cue=manualDrivingText[language]
  const distance=Math.round(s.z-course.shiftBay.z)
  switch (shift.engagedAt.length) {
    case 0: return cue.first(key('drive',language))
    case 1: return cue.second(key('second',language))
    case 2: return cue.third(key('third',language))
    case 3: return readyForDownshift(s,shift)
      ? cue.downshift(key('second',language)) : cue.holdThird+' '+cue.distance(distance)
    default: return cue.shiftStop+' '+cue.distance(distance)
  }
}

// Keep the requested gear stable while the car coasts with the clutch down.
// Below a usable speed, rebuild speed in a lower gear even after an earlier engagement.
function nextRatio(s:PracticeState,shift:GearChange,clutch:number) {
  const stage=shift.engagedAt.length
  const selected=s.gear==='D' ? shift.selected : 0
  if (!stage || s.speed<2.4) return 1
  if (stage===3 && readyForDownshift(s,shift)) {
    // Leave room for the driver's response, brake lag and the gear change before engagement.
    if (s.speed>7.6) return 'brake'
    if (s.speed>6) return 'coast'
    return 2
  }
  if (selected<2 && s.speed<(clutch>=.95 ? 3.6 : 15/3.6)) return 1
  if (stage===1 || stage===shiftSequence.length) return 2
  if (selected===3 && s.speed>=3.5) return 3
  return s.speed>=(clutch>=.95 ? 6 : 24/3.6) ? 3 : 2
}

export type ClutchControl = 'button' | 'pedal' | 'stick'
export function manualGuidance(s:PracticeState, language:LessonLanguage, key:KeyLabel, controlType:ClutchControl='button') {
  const manual=s.manual!
  const {clutch,hill,launched,running,shift}=manual
  const t=copy[language], cue=manualDrivingText[language]
  const control=(name:string,action:Action)=>name+' ('+key(action,language)+')'
  const down=control(t.clutch,'clutchDown'), brake=control(t.brake,'brake')
  const gas=control(t.gas,'gas'), secure=brake+' · '+control(t.secure,'parkingBrake')
  const stop=clutch<.95 ? down+' · '+brake : brake
  const target=shift ? 'shift' : 'yellow'
  const bay=stopMargins(s,target)
  const centre=stopTargets[target]
  const distance=cue.distance(Math.round(Math.hypot(s.x-centre.x,s.z-centre.z)))
  const finish=(shift ? cue.shiftStop : hill ? cue.hillStop : cue.stop)+' '+distance
  const toNeutral=clutch<.95 ? down : control(t.neutral,'neutral')

  if (hill && s.speed<0) return {action:stop,hint:cue.rolling}
  if (!running) {
    const hint=cue.restart(key('clutchDown',language),key('restart',language))
    if (s.speed) return {action:stop,hint}
    if (hill && !s.parkingBrake) return {action:secure,hint}
    if (clutch<.95 || s.gear!=='N') return {action:toNeutral,hint}
    return {action:control(t.restart,'restart'),hint}
  }
  if (bay.far<0) return {action:control(t.retry,'retry'),hint:t.missed}
  if (shift && !s.speed && bay.inside && shift.engagedAt.length<shiftSequence.length)
    return {action:control(t.retry,'retry'),hint:t.incomplete}
  if (launched && !s.speed && bay.inside)
    return {action:hill && !s.parkingBrake ? secure : toNeutral,hint:finish}
  if (launched && stopPrompt(s,target,hill?.grade ?? 0)) return {action:stop,hint:finish}

  if (shift) {
    const hint=shiftHint(s,shift,language,key)
    const ratio=nextRatio(s,shift,clutch)
    if (ratio==='brake') return {action:brake,hint}
    if (ratio==='coast') return {action:t.coast+' · '+down,hint}
    if (s.gear==='N' || shift.selected!==ratio) {
      if (s.speed>gearLimit(ratio)) return {action:brake,hint:cue.slow}
      if (clutch<.95) return {action:s.speed ? t.ease+' · '+down : down,hint}
      const action=ratio===1 ? control(t.first,'drive') : ratio===2 ? control(t.second,'second') : control(t.third,'third')
      return {action,hint:rejection(s,shift,language) ?? t.select}
    }
    if (ratio!==1 || s.speed>=2.4 || clutch<=.05) {
      if (clutch>.05) return {action:control(t.lift,'clutchLift'),hint:rejection(s,shift,language) ?? t.moving}
      if (shift.engagedAt.length===shiftSequence.length) return {action:gas,hint:t.target+' '+distance}
      return {action:ratio===3 && s.speed>=9 ? t.ease : gas,hint}
    }
  }

  // After a short stop the recorded launch still counts, but the car needs a fresh start.
  // The hill needs more clutch engagement and gas to overcome grade and rolling resistance.
  const biting=clutch<=(hill ? .38 : .5)
  const readyUphill=s.gear==='D' && biting && s.pedal>=.8
  if (hill && !s.speed && !s.parkingBrake && !readyUphill)
    return {action:secure,hint:t.stopped}
  if (s.gear==='N') return {action:clutch<.95 ? down : control(t.first,'drive'),hint:t.ready}
  if (!biting) {
    const lift = controlType === 'stick' ? padGuideText[language].lift
      : controlType === 'pedal' ? wheelGuideText[language].lift : control(t.tap,'clutchLift')
    return {action:gas+' · '+lift,hint:t.bite}
  }
  if (hill && s.parkingBrake) {
    const action=readyUphill ? gas+' · '+control(t.release,'parkingBrake') : gas+' · '+t.hold
    return {action,hint:t.uphill}
  }
  if (clutch>.05) {
    if (s.speed<.9) return {action:gas+' · '+t.hold,hint:t.wait}
    return {action:gas+' · '+control(t.lift,'clutchLift'),hint:t.moving}
  }
  return {action:gas,hint:t.target+' '+distance}
}
