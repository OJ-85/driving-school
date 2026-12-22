import type { LessonLanguage } from '../content/lesson-translations'
import { inputSettingsText } from '../content/input-settings-text'
import type { PickerPress } from '../controls/gamepad'
import type { Mode } from './lesson-path'

const el=(id:string)=>document.getElementById(id)!

// Use the existing form order and native change handlers. A filter may
// rebuild the entire scenario list or hide the current driving options.
const selector=[
  '#exercise-picker select','#exercise-filters summary','#clear-filters','#assist-options input',
  '#tools-summary','#open-daily','#lesson','#lesson-outline :is(select,button,summary)',
  '#free-route select','#free-itinerary summary','#exam-format-picker :is(select,button)',
  '#exam-itinerary summary','#exam-briefing :is(select,button,summary)',
].join(',')
// A closed details element can still be the offset parent of its hidden fields.
function available(node:HTMLElement) {
  const closed=node.closest('details:not([open])')
  return node.offsetParent!==null && !node.matches(':disabled') && (!closed || closed.querySelector('summary')===node)
}
const mainField=()=>['exercise','lesson','free-destination','exam-format'].map(id=>el(id) as HTMLSelectElement).find(available)

export function pickerPadHelp(mode:Mode,connected:boolean,language:LessonLanguage) {
  const hint=el('gamepad-picker')
  hint.hidden=!connected || el('learning-mode').hidden || (mode!=='ready' && mode!=='result')
  if(hint.hidden) return
  const copy=inputSettingsText[language]
  hint.lang=language
  const help=mode==='ready' ? copy.padPickerHelp : copy.padModes
  hint.replaceChildren(...help.split(' · ').map(label=>{
    const group=document.createElement('span')
    group.textContent=label+' '
    return group
  }))
}

function reveal(node:HTMLElement) {
  node.focus({preventScroll:true})
  const target=node instanceof HTMLInputElement ? node.closest('label') ?? node : node
  target.scrollIntoView({block:'center',behavior:'instant'})
}

function changeMode(step:number) {
  const nav=el('learning-mode')
  const modes=Array.from(nav.querySelectorAll('button')).filter(available)
  const index=modes.findIndex(button=>button.getAttribute('aria-pressed')==='true')
  if(index<0) return
  const next=modes[(index+step+modes.length)%modes.length]
  next.click()
  // Keep the new mode and controller legend visible on small screens.
  next.focus({preventScroll:true})
  nav.scrollIntoView({block:'start',behavior:'instant'})
}

function cycle(field:HTMLSelectElement,step:number) {
  const options=Array.from(field.options).filter(option=>!option.hidden && !option.matches(':disabled'))
  const index=options.findIndex(option=>option.selected)
  if(options.length>1 && index>=0) {
    field.selectedIndex=options[(index+step+options.length)%options.length].index
    field.dispatchEvent(new Event('input',{bubbles:true}))
    field.dispatchEvent(new Event('change',{bubbles:true}))
  }
  if(available(field)) reveal(field)
}

export function pressPicker(mode:Mode,press:PickerPress) {
  if(el('gamepad-picker').hidden || el('drive-panel').hidden) return
  if(press==='previous-mode' || press==='next-mode') return changeMode(press==='previous-mode' ? -1 : 1)
  if(press==='brief') return reveal(el('title'))
  const step=press==='up' || press==='left' ? -1 : 1
  const main=mainField()
  if(mode==='result') {
    if(main) cycle(main,step)
    return
  }
  const controls=Array.from(el('drive-panel').querySelectorAll<HTMLElement>(selector)).filter(available)
  if(!controls.length) return
  const index=controls.findIndex(control=>control===document.activeElement)
  if(press==='up' || press==='down') {
    const next=index<0 ? (step<0 ? controls.at(-1)! : controls[0]) : controls[(index+step+controls.length)%controls.length]
    return reveal(next)
  }
  const selected=controls[index] ?? main
  if(!selected) return
  if(selected instanceof HTMLSelectElement) {
    if(press==='activate') reveal(selected)
    else cycle(selected,step)
  } else if(press==='activate') {
    selected.click()
    if(available(selected) && document.activeElement===selected) reveal(selected)
  }
}
