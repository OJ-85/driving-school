import {examRoadText} from '../content/exam-road-text'
import {ruleReviewDates} from '../content/law-reviews'
import type {LessonLanguage} from '../content/lesson-translations'
import {cyclistAlongsideFrom,exitConfig,exitCyclistZ,freshExitCheck,type VehicleExit} from '../sim/vehicle-exit'

const seconds=exitConfig.lookSeconds
const details={
  fi:{
    mirror:'Vasen sivupeili jäi tarkistamatta.',shoulder:'Vasen katve jäi tarkistamatta.',
    earlyMirror:'Tarkistit vasemman sivupeilin liian aikaisin.',earlyShoulder:'Tarkistit vasemman katveen liian aikaisin.',
    window:`Harjoituksessa molemmat tarkistukset tehdään viimeisten ${seconds} sekunnin aikana ennen avaamista.`,
    behind:'Pyöräilijä lähestyi takaa, kun ovi oli auki.',alongside:'Pyöräilijä oli oven kohdalla.',
    brake:'Seisontajarru ei ollut kytkettynä.',engine:'Moottori jäi käyntiin.',
    secure:'Estä auton hallitsematon liikkeellelähtö.',
  },
  sv:{
    mirror:'Du kontrollerade inte vänster sidospegel.',shoulder:'Du kontrollerade inte döda vinkeln till vänster.',
    earlyMirror:'Du kontrollerade vänster sidospegel för tidigt.',earlyShoulder:'Du kontrollerade döda vinkeln till vänster för tidigt.',
    window:`I övningen ska båda kontrollerna göras under de sista ${seconds} sekunderna innan du öppnar dörren.`,
    behind:'Cyklisten närmade sig bakifrån medan dörren var öppen.',alongside:'Cyklisten var i höjd med dörren.',
    brake:'Parkeringsbromsen var inte åtdragen.',engine:'Motorn var fortfarande igång.',
    secure:'Se till att bilen inte kan komma i rörelse okontrollerat.',
  },
  en:{
    mirror:'You missed the left mirror check.',shoulder:'You missed the left blind spot check.',
    earlyMirror:'You checked the left mirror too early.',earlyShoulder:'You checked the left blind spot too early.',
    window:`In this exercise, make both checks in the last ${seconds} seconds before opening the door.`,
    behind:'The cyclist was approaching from behind while the door was open.',alongside:'The cyclist was beside the door.',
    brake:'The parking brake was off.',engine:'The engine was still running.',
    secure:'Make sure the car cannot roll away.',
  },
}

type ExitEvent=VehicleExit['events'][number]

export function exitRule(exit:VehicleExit,event:ExitEvent,language:LessonLanguage) {
  const key=event.rule
  const text=examRoadText[language].exitRules[key]
  const copy=details[language]
  const notes:string[]=[]
  if(key==='look' && exit.openingChecks) {
    const {mirrorTick,shoulderTick}=exit.openingChecks
    if(!freshExitCheck(mirrorTick,event.tick)) notes.push(mirrorTick===null ? copy.mirror : copy.earlyMirror)
    if(!freshExitCheck(shoulderTick,event.tick)) notes.push(shoulderTick===null ? copy.shoulder : copy.earlyShoulder)
    notes.push(copy.window)
  } else if(key==='traffic') {
    notes.push(exitCyclistZ(exit,event.tick)>cyclistAlongsideFrom ? copy.behind : copy.alongside)
  } else if(key==='secure') {
    if(!exit.parkingBrake) notes.push(copy.brake)
    if(!exit.engineOff) notes.push(copy.engine)
    notes.push(copy.secure)
  }
  return {...exitConfig.rules[key],title:text.title,tip:[...notes,text.tip].join(' '),
    lawCheckedOn:ruleReviewDates.get('vehicle-exit.'+key)}
}

const previous={
  look:{title:'Ovi avattiin tarkistamatta liikennettä',section:'Autosta poistumisen havainnointi'},
  traffic:{title:'Ovi esti pyöräilijän ohituksen',section:'Tieliikennelaki 41 §'},
  secure:{title:'Auto jäi varmistamatta',section:'Harjoitusauton pysäköinti'},
}

// Only translate recognised older wording. Do not add observations to an archived drive.
export function previousExitRule(exit:VehicleExit,tick:number,row:{title:string,section:string,tip:string}) {
  return exit.events.find(event=>{
    const old=previous[event.rule]
    return event.tick===tick && old.title===row.title && old.section===row.section && exitConfig.rules[event.rule].tip===row.tip
  })?.rule
}
