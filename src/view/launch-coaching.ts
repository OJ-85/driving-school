import type { LessonLanguage } from '../content/lesson-translations'
import { manualDrivingText } from '../content/manual-driving-text'
import type { Action, KeyLabel } from '../controls/bindings'
import { course, type PracticeState } from '../sim/practice'
import { stopMargins, stopPrompt } from '../sim/stop-bay'

const copy = {
  fi: {
    clutch:'Kytkin pohjaan', first:'Valitse ykkönen', neutral:'Valitse vapaa', restart:'Käynnistä moottori',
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

export function launchGuidance(s:PracticeState, language:LessonLanguage, key:KeyLabel) {
  const manual=s.manual!
  const {clutch,hill,launched,running}=manual
  const t=copy[language], cue=manualDrivingText[language]
  const control=(name:string,action:Action)=>name+' ('+key(action,language)+')'
  const down=control(t.clutch,'clutchDown'), brake=control(t.brake,'brake')
  const gas=control(t.gas,'gas'), secure=brake+' · '+control(t.secure,'parkingBrake')
  const stop=clutch<.95 ? down+' · '+brake : brake
  const bay=stopMargins(s)
  const distance=cue.distance(Math.round(Math.hypot(s.x-course.stopBay.x,s.z-course.stopBay.z)))
  const finish=(hill ? cue.hillStop : cue.stop)+' '+distance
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
  if (launched && !s.speed && bay.inside)
    return {action:hill && !s.parkingBrake ? secure : toNeutral,hint:finish}
  if (launched && stopPrompt(s,'yellow',hill?.grade ?? 0)) return {action:stop,hint:finish}

  // After a short stop the recorded launch still counts, but the car needs a fresh start.
  // The hill needs more clutch engagement and gas to overcome grade and rolling resistance.
  const biting=clutch<=(hill ? .38 : .5)
  const readyUphill=s.gear==='D' && biting && s.pedal>=.8
  if (hill && !s.speed && !s.parkingBrake && !readyUphill)
    return {action:secure,hint:t.stopped}
  if (s.gear==='N') return {action:clutch<.95 ? down : control(t.first,'drive'),hint:t.ready}
  if (!biting) return {action:gas+' · '+control(t.tap,'clutchLift'),hint:t.bite}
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
