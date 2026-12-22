import type { LessonLanguage } from '../content/lesson-translations'
import type { RuralTourState } from '../sim/rural-tour'
import { ruralSkipTarget } from '../sim/rural-autopilot'

export const ruralSkipText = {
  fi: {
    game:'Peli ajoi', learner:'Ajoit itse', begin:'Nopeutus alkoi', takeover:'Otit ohjauksen',
    log:'Tieosuudet ja ohjauksen vaihdot',
    split:(manual:string,automatic:string)=>'Maantieosuudella ajoit itse '+manual+' ja peli ajoi '+automatic+'. Molemmat sisältyvät ajoaikaan.',
    solo:'Ajoit maantieosuuden ilman nopeutusta.',
    skip:'Nopeuta ja pysähdy tauolle', take:'Ota ohjaus', resume:'Jatka omalla ohjauksella',
    offer:'Peli ohjaa autoa 8-kertaisella pelinopeudella ja keskeyttää ajon ennen seuraavaa nopeusrajoituksen muutosta tai reitin loppua.',
    running:'Peli ohjaa autoa. Voit ottaa ohjauksen heti kaasulla, jarrulla tai ohjausliikkeellä.',
    remaining:'Taukoon', paused:'Nopeutus päättyi', ready:'Ajo on tauolla. Kun jatkat, ohjaat autoa itse.',
  },
  sv: {
    game:'Spelet körde', learner:'Du körde', begin:'Snabbspolningen började', takeover:'Du tog över styrningen',
    log:'Vägavsnitt och förarbyten',
    split:(manual:string,automatic:string)=>'På landsvägen körde du i '+manual+' och spelet i '+automatic+'. Båda ingår i körtiden.',
    solo:'Du körde landsvägssträckan utan snabbspolning.',
    skip:'Snabbspola till paus', take:'Ta över styrningen', resume:'Fortsätt och kör själv',
    offer:'Spelet kör bilen i åtta gånger spelhastigheten och pausar före nästa ändring av hastighetsgränsen eller ruttens slut.',
    running:'Spelet kör bilen. Ta över när som helst genom att gasa, bromsa eller styra.',
    remaining:'Till paus', paused:'Snabbspolningen är klar', ready:'Körningen är pausad. När du fortsätter kör du själv.',
  },
  en: {
    game:'Game was driving', learner:'You were driving', begin:'Fast-forward started', takeover:'You took control',
    log:'Road sections and changes of driver',
    split:(manual:string,automatic:string)=>'On the rural stage you drove for '+manual+' and the game drove for '+automatic+'. Both count towards the total time.',
    solo:'You drove the rural stage without fast-forward.',
    skip:'Fast-forward and pause', take:'Take control', resume:'Resume and drive',
    offer:'The game drives at 8× your game speed and pauses before the next speed limit change or the end of the route.',
    running:'The game is driving. Use the accelerator, brake or steering to take control immediately.',
    remaining:'Pause in', paused:'Fast-forward complete', ready:'The drive is paused. You take control when you resume.',
  },
}

export function createRuralSkip(toggle:()=>void) {
  const button=document.getElementById('rural-skip')!
  const note=document.getElementById('rural-skip-note')!
  const distance=document.getElementById('rural-countdown')!
  button.addEventListener('click',toggle)
  return (frame:RuralTourState|undefined,language:LessonLanguage,target:number|undefined,paused:boolean)=>{
    if(!frame && note.hidden) return
    const active=!!frame && target!==undefined
    const available=!!frame && (active || ruralSkipTarget(frame)!==undefined)
    if(button.hidden===available) button.hidden=!available
    if(distance.hidden===active) distance.hidden=!active
    if(note.hidden===(available || paused)) note.hidden=!available && !paused
    if(note.hidden) return
    const copy=ruralSkipText[language]
    if(note.lang!==language) button.lang=note.lang=distance.lang=language
    const message=paused ? copy.ready : active ? copy.running : copy.offer
    if(note.textContent!==message) note.textContent=message
    const label=active ? copy.take : copy.skip
    if(button.textContent!==label) button.textContent=label
    if(active) {
      const remaining=Math.ceil(target-frame.distance).toLocaleString(language)
      distance.textContent='8× · '+copy.remaining+' '+remaining+' m'
    }
  }
}
