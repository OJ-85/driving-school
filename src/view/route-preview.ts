import type { LessonLanguage } from '../content/lesson-translations'

export const words = {
  fi:{title:'Suunnittele reitti',from:'A · Lähtö',to:'B · Määränpää',
    same:'Valitse eri lähtöpaikka ja määränpää.',missing:'Näiden paikkojen välillä ei ole ajoreittiä tässä karttaotteessa.',distance:'Reitin pituus',
    follow:'Lähde liikkeelle',straight:'Jatka suoraan',left:'Käänny vasemmalle',right:'Käänny oikealle',listen:'Kuuntele reittiohjeet',stop:'Lopeta kuuntelu'},
  sv:{title:'Planera en rutt',from:'A · Start',to:'B · Mål',
    same:'Välj olika platser för start och mål.',missing:'Det finns ingen körväg mellan platserna inom detta kartutsnitt.',distance:'Ruttens längd',
    follow:'Följ',straight:'Fortsätt rakt fram på',left:'Sväng vänster in på',right:'Sväng höger in på',listen:'Lyssna på vägbeskrivningen',stop:'Sluta lyssna'},
  en:{title:'Plan a route',from:'A · Start',to:'B · Destination',
    same:'Choose a different start and destination.',missing:'No driving route connects these places within this map extract.',distance:'Route length',
    follow:'Follow',straight:'Continue straight onto',left:'Turn left onto',right:'Turn right onto',listen:'Listen to directions',stop:'Stop listening'},
}

export function routeVoice(details:HTMLDetailsElement,list:HTMLElement,listen:HTMLButtonElement,
  language:()=>LessonLanguage,volume:()=>number) {
  const synth = window.speechSynthesis
  let utterance:SpeechSynthesisUtterance|undefined
  function voice() {
    return synth?.getVoices().find(v=>v.localService && v.lang.split(/[-_]/)[0].toLowerCase()===language())
  }
  function updateVoice() {
    listen.hidden = !details.open || !list.childElementCount || !volume() || !voice() || !window.SpeechSynthesisUtterance
    listen.textContent = words[language()][utterance ? 'stop' : 'listen']
  }
  function silence() {
    if (utterance) { utterance = undefined; synth.cancel(); updateVoice() }
  }
  listen.addEventListener('click',()=>{
    if (utterance) { silence(); return }
    const speaker = voice()
    if (!speaker || !volume()) return
    const message = new SpeechSynthesisUtterance(Array.from(list.children,li=>li.textContent).join('. '))
    message.lang = speaker.lang
    message.voice = speaker
    message.volume = volume()
    message.onend = message.onerror = () => { if (utterance===message) { utterance=undefined; updateVoice() } }
    utterance = message
    updateVoice()
    synth.speak(message)
  })
  synth?.addEventListener('voiceschanged',updateVoice)
  details.closest('dialog')!.addEventListener('close',silence)
  return {updateVoice,silence}
}
