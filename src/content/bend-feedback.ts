import type { LessonLanguage } from './lesson-translations'
import type { CornerRun } from '../sim/corner-course'
import { riskReview } from './risk-feedback'

export const bendText = {
  fi:{
    title:'Ajolinja kaarteessa', paths:'Näytä ajolinja ja kosketuskohta',
    approach:'Lähestymissuora', bend:'Oikea kaarre', exit:'Poistumissuora',
    right:'Oikea reunaviiva', left:'Vasen reunaviiva',
    inside:'Kosketus kaarteen sisäreunaan', outside:'Kosketus kaarteen ulkoreunaan',
    steer:'Ensimmäinen ohjausliike', speed:'Nopeus',
    line:'Yhtenäinen viiva näyttää kuljetun reitin. Katkoviiva näyttää ajon jatkon.',
    before:'Pidä auto keskellä lähestymissuoraa ja sovita nopeus ennen kaarretta.',
    after:'Oikaise ohjaus kaarteen lopussa. Pidä auto reunojen välissä, kunnes koko auto on ylittänyt maaliviivan.',
    start:'Lähde D-vaihteella kohti kaarretta. Pysy lähtöviivan etupuolella.',
    end:'Aja D-vaihteella suoraan maaliviivan yli niin, että myös auton takaosa ylittää viivan.',
    inner:'Seuraa kaarteen muotoa. Kevennä ohjausta, jos auto lähestyy sisäreunaa.',
    outer:'Sovita nopeus jo lähestymissuoralla. Seuraa kaarteen muotoa, kunnes saavut poistumissuoralle.',
  },
  sv:{
    title:'Körlinjen i kurvan', paths:'Visa körlinjen och kontaktpunkten',
    approach:'Infartssträcka', bend:'Högerkurva', exit:'Utfartssträcka',
    right:'Höger kantlinje', left:'Vänster kantlinje',
    inside:'Kontakt med kurvans innerkant', outside:'Kontakt med kurvans ytterkant',
    steer:'Första styrrörelsen', speed:'Hastighet',
    line:'Den heldragna linjen visar den körda sträckan. Den streckade linjen visar fortsättningen.',
    before:'Håll bilen mitt på infartssträckan och anpassa hastigheten före kurvan.',
    after:'Räta upp bilen i slutet av kurvan. Håll bilen mellan kantlinjerna tills hela bilen har passerat mållinjen.',
    start:'Välj D och kör mot kurvan. Håll bilen framför startlinjen.',
    end:'Kör rakt över mållinjen i D tills också bilens bakre del har passerat linjen.',
    inner:'Följ kurvan. Minska rattutslaget om bilen närmar sig innerkanten.',
    outer:'Anpassa hastigheten redan på infartssträckan. Följ kurvan ända fram till utfartssträckan.',
  },
  en:{
    title:'Driving line through the bend', paths:'Show driving line and contact point',
    approach:'Approach straight', bend:'Right-hand bend', exit:'Exit straight',
    right:'Right edge line', left:'Left edge line',
    inside:'Contact with the inside edge of the bend', outside:'Contact with the outside edge of the bend',
    steer:'First steering input', speed:'Speed',
    line:'The solid line shows where you drove. The dashed line shows what happened next.',
    before:'Keep the car centred on the approach straight and adjust your speed before the bend.',
    after:'Straighten the steering as the bend ends. Stay between the lines until the entire car has crossed the finish.',
    start:'Select D and drive towards the bend. Stay ahead of the start line.',
    end:'Drive straight across the finish in D until the rear of the car has cleared the line.',
    inner:'Follow the curve. Ease the steering if the car approaches the inside edge.',
    outer:'Adjust your speed on the approach straight. Follow the curve all the way to the exit straight.',
  },
}

export function bendFinding(run: CornerRun | null, language: LessonLanguage) {
  const edge=run?.edge
  if(!edge) return
  const text=bendText[language], risk=riskReview[language]
  if(edge==='start' || edge==='end') return {title:risk.cornerEdge[edge],tip:text[edge]}
  const section=run.contact?.section
  if(!section) return {title:risk.cornerEdge[edge],tip:risk.cornerAdvice}
  if(section==='bend') return {title:text[edge],tip:edge==='inside' ? text.inner : text.outer}
  // Both straights follow the direction of the same right-hand bend.
  const side=edge==='inside' ? text.right : text.left
  return {title:text[section]+' · '+side,tip:section==='approach' ? text.before : text.after}
}
