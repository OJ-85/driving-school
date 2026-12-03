import { attentionPhase, distractionCue, type Distraction } from '../sim/distraction'
import type { Input } from '../sim/vehicle'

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
    render(d: Distraction | undefined,tick:number,live:boolean) {
      const phase = d && attentionPhase(d,tick)
      panel.hidden = !d || phase==='waiting' || phase==='over'
      if (!d || panel.hidden) return
      reading = phase==='reading'
      panel.classList.toggle('reading',reading)
      panel.classList.toggle('phone',d.kind==='phone')
      const cue = reading ? (d.kind==='phone' ? 'Uusi viesti · Tuotko kaupasta maitoa kotimatkalla?' :
        'Kutsu kesäjuhliin · Koivulan kylätalo · Lauantaina klo 15') :
        d.kind==='passenger' ? 'Matkustaja ojentaa kutsukorttia. ”Lukisitko tämän?”' : distractionCue[d.kind]+'.'
      if (text.textContent!==cue) text.textContent=cue
      engage.hidden = !live || phase!=='offered'
      dismiss.hidden = !live || phase==='tired'
      engage.textContent = d.kind==='phone' ? 'Ota puhelin ja lue' : 'Lue kutsukortti'
      dismiss.textContent = reading ? 'Palaa seuraamaan tietä' : d.kind==='phone' ? 'Jätä viesti odottamaan' : 'Pyydä näyttämään tauolla'
    },
  }
}
