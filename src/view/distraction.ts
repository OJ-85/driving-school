import { attentionPhase, distractionCue, type Distraction } from '../sim/distraction'
import type { LessonLanguage } from '../content/lesson-translations'
import type { Input } from '../sim/vehicle'

const panelText = {
  fi:{
    title:'Tilanne ohjaamossa', phone:distractionCue.phone+'.', fatigue:distractionCue.fatigue+'.',
    passenger:'Matkustaja ojentaa kutsukorttia. ”Lukisitko tämän?”', message:'Uusi viesti · Tuotko kaupasta maitoa kotimatkalla?',
    card:'Kutsu kesäjuhliin · Koivulan kylätalo · Lauantaina klo 15', readPhone:'Ota puhelin ja lue', readCard:'Lue kutsukortti',
    road:'Palaa seuraamaan tietä', deferPhone:'Jätä viesti odottamaan', deferCard:'Pyydä näyttämään tauolla',
  },
  sv:{
    title:'I bilen', phone:'Du har fått ett meddelande.', fatigue:'Ögonlocken känns tunga och du gäspar upprepade gånger.',
    passenger:'Passageraren räcker fram ett inbjudningskort. ”Kan du läsa det här?”', message:'Nytt meddelande · Kan du köpa mjölk på vägen hem?',
    card:'Inbjudan till sommarfest · Koivula byagård · Lördag kl. 15', readPhone:'Ta telefonen och läs', readCard:'Läs inbjudan',
    road:'Titta på vägen igen', deferPhone:'Låt meddelandet vänta', deferCard:'Be att få se kortet under pausen',
  },
  en:{
    title:'In the cockpit', phone:'A message has arrived on your phone.', fatigue:'Your eyelids feel heavy and you keep yawning.',
    passenger:'The passenger holds out an invitation. “Could you read this?”', message:'New message · Can you pick up milk on your way home?',
    card:'Summer party invitation · Koivula village hall · Saturday at 3 pm', readPhone:'Pick up the phone and read', readCard:'Read the invitation',
    road:'Look back at the road', deferPhone:'Leave the message for later', deferCard:'Ask to see the card during a break',
  },
}

export function createDistractionPanel() {
  const panel = document.getElementById('attention-panel')!
  const text = document.getElementById('attention-cue')!
  const engage = document.getElementById('attention-engage') as HTMLButtonElement
  const dismiss = document.getElementById('attention-dismiss') as HTMLButtonElement
  let pending: Input['attention']
  let reading = false
  engage.addEventListener('click',()=>{ pending='engage' })
  dismiss.addEventListener('click',()=>{ pending=reading ? 'return' : 'defer' })
  return {
    clear() { pending=undefined },
    next() { const action=pending; pending=undefined; return action },
    render(d: Distraction | undefined,tick:number,live:boolean,language:LessonLanguage = 'fi') {
      const phase = d && attentionPhase(d,tick)
      const wasHidden = panel.hidden
      panel.hidden = !d || phase==='waiting' || phase==='over'
      // Keyboard and screen-reader users land on the prompt's answer when it appears, and back
      // in the driving view when it goes, so the five-second choice doesn't need a Tab hunt.
      if (panel.hidden && !wasHidden && panel.contains(document.activeElement)) document.getElementById('viewport')?.focus({preventScroll:true})
      if (!d || panel.hidden) return
      reading = phase==='reading'
      panel.classList.toggle('reading',reading)
      panel.classList.toggle('phone',d.kind==='phone')
      const copy = panelText[language]
      panel.lang = language
      panel.setAttribute('aria-label',copy.title)
      const cue = reading ? (d.kind==='phone' ? copy.message : copy.card) : copy[d.kind]
      if (text.textContent!==cue) text.textContent=cue
      engage.hidden = !live || phase!=='offered'
      dismiss.hidden = !live || phase==='tired'
      engage.textContent = d.kind==='phone' ? copy.readPhone : copy.readCard
      dismiss.textContent = reading ? copy.road : d.kind==='phone' ? copy.deferPhone : copy.deferCard
      if (wasHidden && live && !dismiss.hidden) dismiss.focus({preventScroll:true})
    },
  }
}
