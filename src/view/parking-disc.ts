import { inputSettingsText } from '../content/input-settings-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { parkingText } from '../content/parking-text'
import type { DiscPress } from '../controls/gamepad'
import { discClockTime, discInputMinute } from '../sim/parking'

// The two fields wrap independently, like the hour and minute fields of a
// native time input. Start edits at midnight without suggesting an answer.
export function adjustDisc(value:string,press:Exclude<DiscPress,'submit'>) {
  if (press==='clear') return ''
  const parsed=discInputMinute(value)
  const time=typeof parsed==='number' ? parsed : 0
  const hours=Math.floor(time/60)+(press==='left' ? -1 : press==='right' ? 1 : 0)
  const minutes=time%60+(press==='up' ? 1 : press==='down' ? -1 : 0)
  return discClockTime((hours+24)%24*60+(minutes+60)%60,'en')
}

export function createParkingDisc(submit:(minute:number|'none')=>void) {
  const panel=document.getElementById('disc-panel') as HTMLFormElement
  const field=document.getElementById('disc-time') as HTMLInputElement
  const help=document.getElementById('disc-pad')!
  const clock=help.querySelector('output')!
  let locale:LessonLanguage='fi'
  function refresh() {
    field.setCustomValidity('')
    const minute=discInputMinute(field.value)
    clock.value=typeof minute==='number' ? discClockTime(minute,locale) : '– –'
  }
  field.addEventListener('input',refresh)
  panel.addEventListener('submit',event=>{
    event.preventDefault()
    if(panel.hidden) return
    const minute=discInputMinute(field.value)
    if(minute===undefined) {
      field.setCustomValidity(parkingText[locale].format)
      field.reportValidity()
      return
    }
    submit(minute)
  })
  return {
    panel,
    hide(reset:boolean) {
      panel.hidden=true
      if(reset) {
        field.value=''
        field.setCustomValidity('')
      }
    },
    render(arrival:number|undefined,language:LessonLanguage,connected:boolean) {
      if(arrival===undefined) {
        panel.hidden=true
        return
      }
      if(!panel.hidden && locale===language && help.hidden===!connected) return
      const copy=parkingText[language]
      locale=language
      panel.lang=language
      panel.setAttribute('aria-label',copy.panel)
      document.getElementById('disc-arrival')!.textContent=copy.arrival+' '+discClockTime(arrival,language)+' · '+copy.duration
      document.getElementById('disc-label')!.textContent=copy.time
      document.getElementById('disc-submit')!.textContent=copy.leave
      document.getElementById('disc-hint')!.textContent=copy.hint
      help.querySelector('span')!.textContent=inputSettingsText[language].padDiscHelp
      field.setAttribute('aria-describedby',connected ? 'disc-hint disc-pad' : 'disc-hint')
      help.hidden=!connected
      panel.hidden=false
      refresh()
      panel.scrollIntoView({block:'nearest',behavior:'instant'})
    },
    press(press:DiscPress) {
      if(panel.hidden) return
      if(press==='submit') panel.requestSubmit()
      else {
        field.value=adjustDisc(field.value,press)
        refresh()
      }
    },
  }
}
