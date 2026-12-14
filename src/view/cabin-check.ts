import {cyclistAlongsideFrom,exitFrame,exitConfig} from '../sim/vehicle-exit'
import type {Session} from '../sim/replay'
import { inspectionPart, inspectionText } from '../content/inspection-language'
import {inspectionReading} from '../sim/technical-inspection'
import { drawInspection } from './inspection-closeup'
import type { Cabin } from '../sim/practice'
import type { CabinAction } from '../sim/vehicle'
import { cabinLabels } from '../content/cockpit-language'
import { handlingText } from '../content/handling-text'
import type { LessonLanguage } from '../content/lesson-translations'

import type { KeyLabel } from '../controls/bindings'

export function createCabinCheck(key: KeyLabel) {
  const panel = document.getElementById('cabin-check') as HTMLFieldSetElement
  const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-cabin]'))
  const status = document.getElementById('cabin-mirrors')!
  const technical=document.getElementById('technical-check')!
  const topic=document.getElementById('technical-topic')!, instruction=document.getElementById('technical-instruction')!
  const reading=document.getElementById('technical-reading')!, decisions=document.getElementById('technical-decisions')!
  const log=document.getElementById('technical-log')!
  const inspect=panel.querySelector<HTMLButtonElement>('[data-cabin="inspect-component"]')!
  const finish=panel.querySelector<HTMLButtonElement>('[data-cabin="finish"]')!
  const closeup=document.getElementById('inspection-closeup') as HTMLCanvasElement
  let last:Cabin['technical'], lastLanguage:LessonLanguage | undefined, lastReadOnly=false
  function renderTechnical(checks:Cabin['technical'],language:LessonLanguage,readOnly:boolean) {
    technical.hidden=!checks
    if(last===checks && lastLanguage===language && lastReadOnly===readOnly) return
    lastReadOnly=readOnly
    last=checks
    lastLanguage=language
    const index=checks?.findIndex(c=>!c.answer) ?? -1
    finish.disabled=index>=0
    closeup.hidden=true
    if(!checks) return
    const copy=inspectionText[language]
    const check=checks[index], part=check && inspectionPart(check.topic,language)
    decisions.querySelector('[data-cabin="approve-component"]')!.textContent=copy.approve
    decisions.querySelector('[data-cabin="hold-component"]')!.textContent=copy.hold
    topic.textContent=part ? part.name+' · '+(index+1)+'/'+checks.length : copy.done
    instruction.textContent=part?.instruction ?? ''
    instruction.hidden=!part
    inspect.textContent=part?.inspect ?? ''
    inspect.hidden=!check || check.observed
    reading.textContent=check?.observed ? inspectionReading(check,language) : ''
    reading.hidden=!reading.textContent
    decisions.hidden=!check?.observed
    const answered=checks.filter(c=>c.answer)
    log.hidden=!answered.length
    log.replaceChildren(...answered.map(c=>{
      const item=document.createElement('li')
      item.textContent=inspectionPart(c.topic,language).name+' · '+inspectionReading(c,language)+' '+(c.answer!.hold?copy.held:copy.approved)
      return item
    }))
    // On a recorded decision frame the next component may already be pending.
    const visible=check?.observed ? check : readOnly ? answered.at(-1) : undefined
    if(visible) {
      if(visible===check) reading.before(closeup)
      else log.lastElementChild!.append(closeup)
      drawInspection(closeup,visible,language)
      closeup.hidden=false
    }
  }
  const queue: CabinAction[] = []
  const exitPanel=document.getElementById('vehicle-exit') as HTMLFieldSetElement
  const exitButtons=Array.from(exitPanel.querySelectorAll<HTMLButtonElement>('[data-cabin]'))
  const checks=document.getElementById('exit-checks')!, traffic=document.getElementById('exit-traffic')!
  for(const button of exitButtons) button.addEventListener('click',()=>{
    if(!exitPanel.hidden && !exitPanel.disabled) queue.push(button.dataset.cabin as CabinAction)
  })
  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (!panel.disabled && !panel.hidden) queue.push(button.dataset.cabin as CabinAction)
    })
  }
  return {
    renderExit(s:Session|undefined,readOnly:boolean,language:LessonLanguage) {
      const current=s && exitFrame(s)
      exitPanel.hidden=!current
      if(!current || !s) return
      const {exit,z}=current
      const copy=handlingText[language]
      if (exitPanel.lang!==language) {
        exitPanel.lang=language
        exitPanel.querySelector('legend')!.textContent=copy.exitTitle
        exitPanel.querySelector('[data-cabin="open-driver-door"]')!.textContent=copy.open
        exitPanel.querySelector('[data-cabin="leave-vehicle"]')!.textContent=copy.leave
      }
      exitPanel.disabled=readOnly
      checks.textContent=copy.check(key('mirror-left',language),key('shoulder-left',language))
      for(const button of exitButtons){
        switch(button.dataset.cabin){
          case 'parking-brake':
            button.disabled=exit.parkingBrake
            button.textContent=exit.parkingBrake?copy.secured:copy.brake
            break
          case 'stop-engine':
            button.disabled=exit.engineOff
            button.textContent=exit.engineOff?copy.off:copy.engine
            break
          case 'open-driver-door': button.hidden=exit.openedAt!==null;break
          case 'leave-vehicle': button.hidden=exit.openedAt===null || exit.leftAt!==null;break
        }
      }
      const message=exit.leftAt!==null ? copy.left : s.gaze==='mirror-left' ?
        (z>2 ? copy.approaching : copy.clearMirror) :
        s.gaze==='shoulder-left' ? (z<=cyclistAlongsideFrom && z>=exitConfig.cyclist.clearAt ? copy.alongside : copy.clearShoulder) : ''
      if(traffic.textContent!==message) traffic.textContent=message
    },
    next: () => queue.shift(),
    clear: () => { queue.length = 0 },
    render(cabin: Cabin | undefined, readOnly: boolean, language: LessonLanguage = 'fi') {
      panel.hidden = !cabin
      if (!cabin) return
      const copy = cabinLabels[language]
      if (panel.lang !== language) {
        panel.lang = language
        panel.querySelector('legend')!.textContent = copy.title
        document.getElementById('seat-label')!.textContent = copy.seat
        for (const seat of ['seat-low','seat-middle','seat-high'] as const) {
          panel.querySelector(`[data-cabin="${seat}"]`)!.textContent = copy[seat]
        }
        finish.textContent = copy.finish
      }
      panel.disabled = readOnly
      renderTechnical(cabin.technical,language,readOnly)
      for (const button of buttons) {
        const action = button.dataset.cabin
        if (button.closest('#technical-check')) continue
        if (action === 'finish') { button.hidden = readOnly; continue }
        const checked = action === 'door' ? cabin.door : action === 'belt' ? cabin.belt : action === cabin.seat
        button.setAttribute('aria-pressed', String(checked))
        if (action === 'door') button.textContent = checked ? copy.closed : copy.door
        if (action === 'belt') button.textContent = checked ? copy.fastened : copy.belt
      }
      const pending = (['mirror-left','mirror-center','mirror-right'] as const)
        .filter(id => !cabin.mirrors.includes(id)).map(id => copy[id] + ' (' + key(id, language) + ')')
      status.textContent = pending.length ? copy.pending + ' · ' + pending.join(', ') : copy.complete
    },
  }
}
