import {technicalChecks} from '../content/technical-checks'
import {inspectionReading} from '../sim/technical-inspection'
import type { Cabin } from '../sim/practice'
import type { CabinAction } from '../sim/vehicle'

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
  let last:Cabin['technical'], lastReadOnly=false
  function renderTechnical(checks:Cabin['technical'],readOnly:boolean) {
    technical.hidden=!checks
    if(last===checks && lastReadOnly===readOnly) return
    last=checks;lastReadOnly=readOnly
    const index=checks?.findIndex(c=>!c.answer) ?? -1
    finish.disabled=index>=0
    if(!checks) return
    const check=checks[index], part=check && technicalChecks[check.topic]
    topic.textContent=part ? part.name+' · '+(index+1)+'/'+checks.length : 'Tekninen tarkastus tehty'
    instruction.textContent=part?.instruction ?? ''
    instruction.hidden=!part
    inspect.textContent=part?.inspect ?? ''
    inspect.hidden=!check || check.observed
    reading.textContent=check?.observed ? inspectionReading(check) : ''
    reading.hidden=!reading.textContent
    decisions.hidden=!check?.observed
    const answered=checks.filter(c=>c.answer)
    log.hidden=!answered.length
    log.replaceChildren(...answered.map(c=>{
      const item=document.createElement('li')
      item.textContent=technicalChecks[c.topic].name+' · '+inspectionReading(c)+' '+(c.answer!.hold?'Päätit korjata ennen ajoa.':'Hyväksyit kohteen ajoon.')
      return item
    }))
  }
  const queue: CabinAction[] = []
  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (!panel.disabled && !panel.hidden) queue.push(button.dataset.cabin as CabinAction)
    })
  }
  return {
    next: () => queue.shift(),
    clear: () => { queue.length = 0 },
    render(cabin: Cabin | undefined, readOnly: boolean) {
      panel.hidden = !cabin
      if (!cabin) return
      panel.disabled = readOnly
      renderTechnical(cabin.technical,readOnly)
      for (const button of buttons) {
        const action = button.dataset.cabin
        if (button.closest('#technical-check')) continue
        if (action === 'finish') { button.hidden = readOnly; continue }
        const checked = action === 'door' ? cabin.door : action === 'belt' ? cabin.belt : action === cabin.seat
        button.setAttribute('aria-pressed', String(checked))
        if (action === 'door') button.textContent = checked ? 'Ovi suljettu' : 'Sulje ovi'
        if (action === 'belt') button.textContent = checked ? 'Vyö kiinnitetty' : 'Kiinnitä vyö'
      }
      const pending = [['mirror-left', `vasen (${key('mirror-left')})`], ['mirror-center', `keskimmäinen (${key('mirror-center')})`], ['mirror-right', `oikea (${key('mirror-right')})`]]
        .filter(([id]) => !cabin.mirrors.includes(id)).map(([, label]) => label)
      status.textContent = pending.length ? 'Tarkistettavat peilit · ' + pending.join(', ') : 'Kaikki kolme peiliä tarkistettu.'
    },
  }
}
