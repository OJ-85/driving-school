import { inputSettingsText } from '../content/input-settings-text'
import type { LessonLanguage } from '../content/lesson-translations'
import type { ExamPress } from '../controls/gamepad'

const el=(id:string)=>document.getElementById(id)!

export function examPadHelp(connected:boolean,language:LessonLanguage) {
  const hint=el('gamepad-exam')
  const ratings=!el('self-assessment').hidden
  hint.hidden=!connected || (!ratings && el('exam-report').hidden)
  if(hint.hidden) return
  const copy=inputSettingsText[language]
  hint.lang=language
  hint.textContent=ratings ? copy.padRatingsHelp : copy.padReportHelp
}

function reveal(control:HTMLElement) {
  control.focus({preventScroll:true})
  control.scrollIntoView({block:'center',behavior:'instant'})
}

export function pressRating(press:ExamPress) {
  const form=el('self-assessment')
  if(form.hidden || press==='review') return
  const inputs=Array.from(form.querySelectorAll('select'))
  const submit=form.querySelector('button')!
  const fields=[...inputs,submit]
  const index=fields.findIndex(node=>node===document.activeElement)
  const missing=inputs.find(node=>!node.value)
  if(press==='left' || press==='right') {
    const field=index<0 ? missing : inputs[index]
    if(!field) return
    // Cycle over the actual translated choices, skipping the initial placeholder.
    const last=field.options.length-1
    const i=field.selectedIndex
    field.selectedIndex=press==='right' ? (i>=last ? 1 : i+1) : (i<=1 ? last : i-1)
    reveal(field)
    field.dispatchEvent(new Event('input',{bubbles:true}))
    field.dispatchEvent(new Event('change',{bubbles:true}))
    return
  }
  if(index<0) return reveal(missing ?? submit)
  if(press==='accept') {
    if(fields[index]===submit) {
      if(missing) reveal(missing)
      else submit.click()
      return
    }
    if(!inputs[index].value) return reveal(inputs[index])
  }
  const step=press==='up' || press==='back' ? -1 : 1
  reveal(fields[index+step] ?? fields[index])
}

export function pressExamReport(press:ExamPress) {
  const report=el('exam-report')
  if(report.hidden) return
  const heading=el('title')
  if(press==='back') {
    heading.focus({preventScroll:true})
    heading.scrollIntoView({block:'start'})
    return
  }
  if(press==='review') {
    report.querySelector<HTMLButtonElement>('#exam-runs > li > button')?.click()
    return
  }
  if(press==='left' || press==='right') {
    // Clear the selection before scrolling so A cannot open an offscreen
    // exercise or restart the exam while the learner is reading the report.
    heading.focus({preventScroll:true})
    const panel=el('drive-panel')
    const scroll=getComputedStyle(panel).overflowY==='auto' ? panel : window
    const height=scroll===panel ? panel.clientHeight : window.innerHeight
    const page=Math.max(50,height-el('actions').offsetHeight-48)
    scroll.scrollBy({top:press==='right'?page:-page,behavior:'instant'})
    return
  }
  const buttons=Array.from(report.querySelectorAll('button')).concat(el('primary') as HTMLButtonElement)
    .filter(button=>!button.disabled && button.offsetParent!==null)
  const index=buttons.findIndex(button=>button===document.activeElement)
  if(press==='accept' && index>=0) {
    buttons[index].click()
    return
  }
  const step=press==='up' ? -1 : 1
  const next=index<0 ? (step<0 ? buttons.at(-1) : buttons[0]) : buttons[index+step]
  if(next) reveal(next)
}
