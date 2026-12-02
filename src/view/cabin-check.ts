import type { Cabin } from '../sim/practice'
import type { CabinAction } from '../sim/vehicle'

export function createCabinCheck() {
  const panel = document.getElementById('cabin-check') as HTMLFieldSetElement
  const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-cabin]'))
  const status = document.getElementById('cabin-mirrors')!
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
      for (const button of buttons) {
        const action = button.dataset.cabin
        if (action === 'finish') { button.hidden = readOnly; continue }
        const checked = action === 'door' ? cabin.door : action === 'belt' ? cabin.belt : action === cabin.seat
        button.setAttribute('aria-pressed', String(checked))
        if (action === 'door') button.textContent = checked ? 'Ovi suljettu' : 'Sulje ovi'
        if (action === 'belt') button.textContent = checked ? 'Vyö kiinnitetty' : 'Kiinnitä vyö'
      }
      const pending = [['mirror-left', 'vasen (1)'], ['mirror-center', 'keskimmäinen (2)'], ['mirror-right', 'oikea (3)']]
        .filter(([id]) => !cabin.mirrors.includes(id)).map(([, label]) => label)
      status.textContent = pending.length ? 'Tarkistettavat peilit · ' + pending.join(', ') : 'Kaikki kolme peiliä tarkistettu.'
    },
  }
}
