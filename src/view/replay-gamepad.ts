import type { LessonLanguage } from '../content/lesson-translations'
import type { ReplayPress } from '../controls/gamepad'
import type { Mode } from './lesson-path'

const el=(id:string)=>document.getElementById(id)!
const labels={
  fi:{feedback:'↑ ↓ valitse palautteesta · A avaa · B alkuun',controls:'X toisto/tauko · Y kuvakulma · ← → hetket · ↑ hyppy · ↓ 5 s · A/B takaisin',compare:'RB vertailu'},
  sv:{feedback:'↑ ↓ välj i responsen · A öppna · B till början',controls:'X spela/pausa · Y kamera · ← → händelser · ↑ hoppa · ↓ 5 s · A/B tillbaka',compare:'RB jämför'},
  en:{feedback:'↑ ↓ select feedback · A open · B back to top',controls:'X play/pause · Y camera · ← → moments · ↑ jump · ↓ 5 s · A/B back',compare:'RB compare'},
}

export function gamepadReviewHelp(mode:Mode,connected:boolean,language:LessonLanguage) {
  const result=el('gamepad-result'), replay=el('gamepad-replay')
  result.hidden=!connected || mode!=='result' || el('review').hidden
  replay.hidden=!connected || mode!=='replay'
  if(!result.hidden) {
    result.lang=language
    const actions=el('feedback').querySelector('button:not([hidden]):not(:disabled)')
    result.textContent=(actions ? labels[language].feedback+' · ' : '')+'X '+el('review').textContent+(el('sample').hidden ? '' : ' · Y '+el('sample').textContent)
  }
  if(!replay.hidden) {
    const copy=labels[language]
    replay.lang=language
    replay.textContent=copy.controls+(el('compare-junction').hidden ? '' : ' · '+copy.compare)
  }
}

export function pressReplayButton(mode:Mode,press:ReplayPress) {
  const id=mode==='replay' ? press : mode==='result' && press==='play' ? 'review'
    : mode==='result' && press==='camera' ? 'sample' : undefined
  if(!id) return
  const target=el(id) as HTMLButtonElement
  if(id==='jump' && target.hidden) {
    const timeline=el('timeline') as HTMLInputElement
    timeline.value='0'
    timeline.dispatchEvent(new Event('input',{bubbles:true}))
    timeline.focus()
    return
  }
  if(target.hidden || target.disabled || target.offsetParent===null) return
  target.focus()
  target.click()
}
