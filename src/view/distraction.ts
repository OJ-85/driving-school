import { attentionPhase, distractionCue, type Distraction } from '../sim/distraction'
import type { LessonLanguage } from '../content/lesson-translations'
import { peltotieText } from '../content/peltotie-text'
import type { Input } from '../sim/vehicle'

const panelText = {
  fi:{
    title:'Tilanne ohjaamossa', phone:distractionCue.phone+'.', fatigue:distractionCue.fatigue+'.',
    passenger:'Matkustaja ojentaa kutsukorttia. ”Lukisitko tämän?”', message:'Uusi viesti · Tuotko kaupasta maitoa kotimatkalla?',
    card:'Kutsu kesäjuhliin · Koivulan kylätalo · Lauantaina klo 15', readPhone:'Ota puhelin ja lue', readCard:'Lue kutsukortti',
  },
  sv:{
    title:'I bilen', phone:'Du har fått ett meddelande.', fatigue:'Ögonlocken känns tunga och du gäspar upprepade gånger.',
    passenger:'Passageraren räcker fram ett inbjudningskort. ”Kan du läsa det här?”', message:'Nytt meddelande · Kan du köpa mjölk på vägen hem?',
    card:'Inbjudan till sommarfest · Koivula byagård · Lördag kl. 15', readPhone:'Ta telefonen och läs', readCard:'Läs inbjudan',
  },
  en:{
    title:'In the cockpit', phone:'A message has arrived on your phone.', fatigue:'Your eyelids feel heavy and you keep yawning.',
    passenger:'The passenger holds out an invitation. “Could you read this?”', message:'New message · Can you pick up milk on your way home?',
    card:'Summer party invitation · Koivula village hall · Saturday at 3 pm', readPhone:'Pick up the phone and read', readCard:'Read the invitation',
  },
}

export function createDistractionPanel() {
  const panel = document.getElementById('attention-panel')!
  const text = document.getElementById('attention-cue')!
  const engage = document.getElementById('attention-engage') as HTMLButtonElement
  const dismiss = document.getElementById('attention-dismiss') as HTMLButtonElement
  let pending: Input['attention']
  let response: 'defer'|'return'|undefined
  function refocus() {
    if (response) pending=response
  }
  engage.addEventListener('click',()=>{ if (response==='defer') pending='engage' })
  dismiss.addEventListener('click',refocus)
  // Holding Enter on the reading choice must not activate its replacement.
  panel.addEventListener('keydown',event=>{
    if (event.key==='Enter' && event.repeat) event.preventDefault()
  })
  return {
    refocus,
    clear() { pending=undefined; response=undefined },
    next() { const action=pending; pending=undefined; return action },
    render(d: Distraction | undefined,tick:number,live:boolean,language:LessonLanguage = 'fi',key='',gamepad=false) {
      const phase = d && attentionPhase(d,tick)
      const previous=response
      response=live && phase==='offered' ? 'defer' : live && phase==='reading' ? 'return' : undefined
      // Capture focus before hiding a button. Browsers can drop it to the body immediately.
      const focused=panel.contains(document.activeElement)
      const reading=phase==='reading'
      panel.hidden = !d || phase==='waiting' || phase==='over'
      if (!response && focused) document.getElementById('viewport')?.focus({preventScroll:true})
      if (!d || panel.hidden) return
      panel.classList.toggle('reading',reading)
      panel.classList.toggle('phone',d.kind==='phone')
      const copy = panelText[language]
      panel.lang = language
      panel.setAttribute('aria-label',copy.title)
      const cue = reading ? (d.kind==='phone' ? copy.message : copy.card) : copy[d.kind]
      if (text.textContent!==cue) text.textContent=cue
      engage.hidden = response!=='defer'
      dismiss.hidden = !response
      if (!response || d.kind==='fatigue') return
      const road=peltotieText[language]
      const shortcut=gamepad ? key+' / '+road.padDown : key
      const label=(reading ? road.distracted : road.defer[d.kind])+' ('+shortcut+')'
      const read=d.kind==='phone' ? copy.readPhone : copy.readCard
      if (engage.textContent!==read) engage.textContent=read
      if (dismiss.textContent!==label) dismiss.textContent=label
      if (previous!==response && (!previous || focused)) dismiss.focus({preventScroll:true})
    },
  }
}
