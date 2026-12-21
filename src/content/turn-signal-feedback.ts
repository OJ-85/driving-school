import type { LessonLanguage } from './lesson-translations'
import type { SignalTiming } from '../sim/free-turn-signal'
import type { SignalFault } from '../sim/turn-signal'
import { HZ } from '../sim/vehicle'

export function turnSignalTiming(leadSeconds:number,language:LessonLanguage) {
  const seconds=Math.abs(leadSeconds).toLocaleString(language,{maximumFractionDigits:2})
  if (!leadSeconds) return {fi:'Vilkun ja käännöksen alku osuivat samalle hetkelle.',sv:'Blinkersen slogs på när svängen började.',en:'The signal came on as the turn began.'}[language]
  return {
    fi:leadSeconds>0 ? `Vilkku syttyi ${seconds} s ennen käännöksen alkua. Harjoituksen vähimmäisennakko on 0,5 s.` : `Vilkku syttyi ${seconds} s käännöksen alkamisen jälkeen.`,
    sv:leadSeconds>0 ? `Blinkersen slogs på ${seconds} s innan svängen började. Övningen kräver minst 0,5 s framförhållning.` : `Blinkersen slogs på ${seconds} s efter att svängen började.`,
    en:leadSeconds>0 ? `The signal came on ${seconds} s before the turn began. This exercise requires at least 0.5 s of advance notice.` : `The signal came on ${seconds} s after the turn began.`,
  }[language]
}

export function freeSignalEvidence({started,changedAt,side}:SignalTiming,fault:SignalFault|undefined,language:LessonLanguage) {
  if (fault==='wrong') return {
    fi:{left:'Vilkutit oikealle, mutta käännyit vasemmalle.',right:'Vilkutit vasemmalle, mutta käännyit oikealle.'},
    sv:{left:'Du blinkade åt höger men svängde vänster.',right:'Du blinkade åt vänster men svängde höger.'},
    en:{left:'You signalled right and turned left.',right:'You signalled left and turned right.'},
  }[language][side]
  if (changedAt===undefined) return {
    fi:{left:'Käännyit vasemmalle ilman vilkkua.',right:'Käännyit oikealle ilman vilkkua.'},
    sv:{left:'Du svängde vänster utan att blinka.',right:'Du svängde höger utan att blinka.'},
    en:{left:'You turned left without signalling.',right:'You turned right without signalling.'},
  }[language][side]
  if (fault==='cancelled') {
    const seconds=((changedAt-started)/HZ).toLocaleString(language,{maximumFractionDigits:2})
    return {
      fi:`Vilkku sammui ${seconds} s käännöksen alkamisen jälkeen.`,
      sv:`Blinkersen slocknade ${seconds} s efter att svängen började.`,
      en:`The signal went off ${seconds} s after the turn began.`,
    }[language]
  }
  return turnSignalTiming((started-changedAt)/HZ,language)
}
