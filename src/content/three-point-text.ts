import type {TurnEvent} from '../sim/three-point'
import type {LessonLanguage} from './lesson-translations'
import {drills} from './course-scenarios'

export const threePointText = {
  fi: {
    legs:{first:'1/3 · Ajo vasemmalle',back:'2/3 · Peruutus oikealle',last:'3/3 · Paluu toiseen suuntaan'},
    firstGoal:'Pysähdy radan vasemmalle puolelle ennen peruuttamista.',
    backGoal:'Pysähdy radan oikealle puolelle ennen kuin ajat jälleen eteenpäin.',
    signal:'Näytä vasenta vilkkua', slow:'Aja hitaasti.', stop:'Pysähdy nyt', target:'Pysähdy keltaiseen ruutuun.',
    leftMirror:'Tarkista vasen sivupeili', rightMirror:'Tarkista oikea sivupeili',
    leftShoulder:'Katso vasemman olan yli', rightShoulder:'Katso oikean olan yli',
    firstStop:'Ensimmäinen pysähdys', backStop:'Peruutus päättyi', aligned:'Auto kääntyi tulosuuntaan',
    summary:drills.threePoint.summary,
    faults:{
      mirror:'Sivupeili jäi tarkistamatta', shoulder:'Katve jäi tarkistamatta', signal:'Vasen vilkku puuttui',
      sequence:'Käännöksen liikejärjestys katkesi', finish:'Pysähdys jäi tavoiteruudun ulkopuolelle tai vinoon',
    },
    signalTip:'Näytä vasenta vilkkua ennen ensimmäistä liikkeellelähtöä.',
    sequenceTip:'Pysähdy ensin radan vasemmalla puolella ja uudelleen oikealle peruutettuasi. Vaihda ajosuuntaa vasta pysähdyttyäsi.',
    finishTip:'Oikaise ohjaus ja pysäytä koko auto keltaiseen ruutuun tulosuuntaan päin.',
  },
  sv: {
    legs:{first:'1/3 · Framåt åt vänster',back:'2/3 · Backa åt höger',last:'3/3 · Tillbaka i motsatt riktning'},
    firstGoal:'Stanna på vänster sida av banan innan du backar.',
    backGoal:'Stanna på höger sida av banan innan du kör framåt igen.',
    signal:'Blinka vänster',slow:'Kör långsamt.',stop:'Stanna nu',target:'Stanna i den gula rutan.',
    leftMirror:'Kontrollera vänster sidospegel',rightMirror:'Kontrollera höger sidospegel',
    leftShoulder:'Se över vänster axel',rightShoulder:'Se över höger axel',
    firstStop:'Första stoppet',backStop:'Backningen avslutades',aligned:'Bilen vänd åt motsatt håll',
    summary:'Du kontrollerade omgivningen, blinkade och vände bilen i tre steg.',
    faults:{
      mirror:'Sidospegeln kontrollerades inte',shoulder:'Döda vinkeln kontrollerades inte',signal:'Vänster blinkers saknades',
      sequence:'Fel ordning i vändningen',finish:'Bilen stannade utanför rutan eller snett i den',
    },
    signalTip:'Blinka vänster innan du kör i väg första gången.',
    sequenceTip:'Stanna först till vänster och igen när du har backat åt höger. Byt riktning först när bilen står stilla.',
    finishTip:'Räta upp hjulen och stanna med hela bilen i den gula rutan i motsatt färdriktning.',
  },
  en: {
    legs:{first:'1/3 · Forward left',back:'2/3 · Reverse right',last:'3/3 · Return in the opposite direction'},
    firstGoal:'Stop on the left side of the track before reversing.',
    backGoal:'Stop on the right side of the track before moving forward again.',
    signal:'Signal left',slow:'Move slowly.',stop:'Stop now',target:'Stop in the yellow bay.',
    leftMirror:'Check the left side mirror',rightMirror:'Check the right side mirror',
    leftShoulder:'Look over your left shoulder',rightShoulder:'Look over your right shoulder',
    firstStop:'First stop',backStop:'Reversing completed',aligned:'Car facing the opposite way',
    summary:'You checked your surroundings, signalled and turned the car around in three moves.',
    faults:{
      mirror:'Side mirror check missed',shoulder:'Blind spot check missed',signal:'Left signal missing',
      sequence:'Incorrect turning sequence',finish:'Car stopped outside the bay or at an angle',
    },
    signalTip:'Signal left before moving off for the first time.',
    sequenceTip:'Stop on the left first, then reverse to the right and stop again. Change direction only at a standstill.',
    finishTip:'Straighten the wheels and stop with the whole car in the yellow bay facing the opposite way.',
  },
}

export function turnFeedback({leg,rule}:TurnEvent,language:LessonLanguage) {
  const copy=threePointText[language]
  const tip=rule==='mirror' ? (leg==='back'?copy.rightMirror:copy.leftMirror)+'.' :
    rule==='shoulder' ? (leg==='back'?copy.rightShoulder:copy.leftShoulder)+'.' :
    rule==='signal' ? copy.signalTip : rule==='sequence' ? copy.sequenceTip : copy.finishTip
  return {title:copy.legs[leg]+' · '+copy.faults[rule],tip}
}
