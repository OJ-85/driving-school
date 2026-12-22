import {exitFrame,exitObservation} from '../sim/vehicle-exit'
import type {Session} from '../sim/replay'
import { inspectionPart, inspectionText } from '../content/inspection-language'
import {inspectionReading,lastInspected} from '../sim/technical-inspection'
import { drawInspection } from './inspection-closeup'
import { uncheckedMirrors, type Cabin } from '../sim/practice'
import type { CabinAction } from '../sim/vehicle'
import { cabinLabels } from '../content/cockpit-language'
import { handlingText } from '../content/handling-text'
import type { LessonLanguage } from '../content/lesson-translations'

import type { KeyLabel } from '../controls/bindings'
import { cabinShortcut, nextSeat, padCheck, type CabinCommand } from '../controls/cabin-pad'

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
    const check=readOnly ? lastInspected(checks) ?? checks[index] : checks[index]
    const part=check && inspectionPart(check.topic,language)
    decisions.querySelector('[data-cabin="approve-component"]')!.textContent=copy.approve
    decisions.querySelector('[data-cabin="hold-component"]')!.textContent=copy.hold
    topic.textContent=part ? part.name+' · '+(checks.indexOf(check)+1)+'/'+checks.length : copy.done
    instruction.textContent=part?.instruction ?? ''
    instruction.hidden=!part || !!check.answer
    inspect.textContent=part?.inspect ?? ''
    inspect.hidden=readOnly || !check || check.observed
    reading.textContent=check?.observed && !check.answer ? inspectionReading(check,language) : ''
    reading.hidden=!reading.textContent
    decisions.hidden=readOnly || !check?.observed
    const answered=checks.filter(c=>c.answer)
    log.hidden=!answered.length
    log.replaceChildren(...answered.map(c=>{
      const item=document.createElement('li')
      item.textContent=inspectionPart(c.topic,language).name+' · '+inspectionReading(c,language)+' '+(c.answer!.hold?copy.held:copy.approved)
      return item
    }))
    if(check?.observed) {
      if(check.answer) log.lastElementChild!.append(closeup)
      else reading.before(closeup)
      drawInspection(closeup,check,language)
      closeup.hidden=false
    }
  }
  const queue: CabinAction[] = []
  const exitPanel=document.getElementById('vehicle-exit') as HTMLFieldSetElement
  const exitButtons=Array.from(exitPanel.querySelectorAll<HTMLButtonElement>('[data-cabin]'))
  const checks=document.getElementById('exit-checks')!, traffic=document.getElementById('exit-traffic')!
  const seatLabel=document.getElementById('seat-label')!
  seatLabel.dataset.padButton=cabinShortcut('seat')!
  const commands=new Map<CabinAction,HTMLButtonElement>()
  for(const button of [...buttons,...exitButtons]) {
    const action=button.dataset.cabin as CabinAction
    commands.set(action,button)
    const label=cabinShortcut(action)
    if(label) button.dataset.padButton=label
  }
  let seat:Cabin['seat']=null
  let reveal:CabinCommand|undefined
  let mirrors=0
  for(const button of exitButtons) button.addEventListener('click',()=>{
    if(!exitPanel.hidden && !exitPanel.disabled) queue.push(button.dataset.cabin as CabinAction)
  })
  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (!panel.disabled && !panel.hidden) queue.push(button.dataset.cabin as CabinAction)
    })
  }
  return {
    press(command:CabinCommand) {
      const button=commands.get(command==='seat' ? nextSeat(seat) : command)
      // Use exactly the live checklist. A hidden decision, locked finish
      // or replay control must not queue a command for a later step.
      if(!button || button.matches(':disabled') || button.closest('[hidden]')) return
      button.click()
      reveal=command
    },
    renderExit(s:Session|undefined,readOnly:boolean,language:LessonLanguage,pad=false) {
      const current=s && exitFrame(s)
      const active=!!current && pad && !readOnly
      const entering=active && !exitPanel.classList.contains('using-pad')
      exitPanel.classList.toggle('using-pad',active)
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
      checks.textContent=active ? copy.check(padCheck['mirror-left'],padCheck['shoulder-left']) :
        copy.check(key('mirror-left',language),key('shoulder-left',language))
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
      const observation=exitObservation(s.gaze,z)
      const message=exit.leftAt!==null ? copy.left : observation ? copy[observation] : ''
      if(traffic.textContent!==message) traffic.textContent=message
      if(active && (entering || reveal)) exitPanel.scrollIntoView({block:'nearest'})
      reveal=undefined
    },
    next: () => queue.shift(),
    clear: () => { queue.length=0; reveal=undefined; mirrors=0 },
    render(cabin: Cabin | undefined, readOnly: boolean, language: LessonLanguage = 'fi',pad=false) {
      const active=!!cabin && pad && !readOnly
      const entering=active && !panel.classList.contains('using-pad')
      panel.classList.toggle('using-pad',active)
      panel.hidden = !cabin
      if (!cabin) return
      seat=cabin.seat
      const copy = cabinLabels[language]
      if (panel.lang !== language) {
        panel.lang = language
        panel.querySelector('legend')!.textContent = copy.title
        seatLabel.textContent = copy.seat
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
      const pending = uncheckedMirrors(cabin).map(id => copy[id] + ' (' + (active ? padCheck[id] : key(id, language)) + ')')
      // On narrow screens the seat controls can be below the road caption.
      const reminder = readOnly || cabin.technical ? '' : !cabin.seat ? copy.first :
        cabin.mirrorResetTick!==undefined && pending.length ? copy.reset : ''
      const list = pending.length ? copy.pending + ' · ' + pending.join(', ') : copy.complete
      const message = reminder ? reminder+' '+list : list
      if (status.textContent!==message) status.textContent=message
      if(active) {
        // A controller user should not need a mouse to scroll to the next
        // component, its picture and decisions, or the final button.
        const complete=cabin.door && cabin.belt && cabin.seat && !pending.length
        if(reveal==='inspect-component' || (entering && cabin.technical && !decisions.hidden)) {
          decisions.scrollIntoView({block:'end'})
        } else if(reveal==='approve-component' || reveal==='hold-component' || (complete && (mirrors!==0 || reveal || entering))) {
          const target=!finish.disabled ? finish : decisions.hidden ? inspect : decisions
          target.scrollIntoView({block:'nearest'})
        } else if(entering || reveal) seatLabel.scrollIntoView({block:'center'})
      }
      mirrors=pending.length
      reveal=undefined
    },
  }
}
