import { keyActions } from '../content/key-settings-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { wheelButtonsText } from '../content/wheel-buttons-text'
import { pedalButton, pressedChannels, wheelActions, type WheelAction, type WheelButtons, type WheelProfile } from '../controls/wheel'

type Notice = 'waiting' | 'pedal' | 'inUse' | 'removed' | 'saved' | 'missing' | 'noButtons'

export function createWheelAssignments(save: (buttons: WheelButtons) => boolean) {
  const panel = document.getElementById('wheel-buttons')!
  const select = document.getElementById('wheel-action') as HTMLSelectElement
  const assign = document.getElementById('wheel-assign') as HTMLButtonElement
  const clear = document.getElementById('wheel-clear') as HTMLButtonElement
  const list = document.getElementById('wheel-assignments')!
  const status = document.getElementById('wheel-button-status')!
  let language: LessonLanguage = 'fi'
  let profile: WheelProfile | undefined
  let listening = false, released = false
  let notice: Notice | undefined, conflict: WheelAction | undefined
  const labels = new Map<number, HTMLElement>()

  function render() {
    const copy = wheelButtonsText[language], names = keyActions[language]
    panel.hidden = !profile
    if (!profile) return
    const action = (select.value || wheelActions[0]) as WheelAction
    const buttons = profile.buttons ?? {}
    if (panel.lang !== language) {
      panel.lang = language
      document.getElementById('wheel-buttons-title')!.textContent = copy.title
      select.labels![0].textContent = copy.action
      select.replaceChildren(...wheelActions.map(key => new Option(names[key], key)))
      select.value = action
    }
    select.disabled = listening
    assign.textContent = listening ? copy.cancel : copy.assign
    clear.textContent = copy.clear
    clear.hidden = listening || buttons[action] === undefined
    const channel = buttons[action]
    const detail = conflict ? names[conflict] : channel === undefined || listening ? names[action]
      : names[action] + ' · ' + copy.button + ' ' + (channel + 1)
    status.textContent = [notice && copy[notice], detail].filter(Boolean).join(' ')
    list.replaceChildren()
    labels.clear()
    const sorted = Object.entries(buttons).sort((a,b) => a[1] - b[1])
    for (const [key,index] of sorted) {
      const row = document.createElement('li'), number = document.createElement('strong')
      number.textContent = copy.button + ' ' + (index + 1)
      row.append(number, names[key as WheelAction])
      list.append(row)
      labels.set(index, row)
    }
  }

  function reset(next?: Notice) {
    listening = released = false
    notice = next
    conflict = undefined
    render()
  }
  function update(channel?: number) {
    const buttons = { ...profile?.buttons }
    const action = select.value as WheelAction
    if (channel === undefined) delete buttons[action]
    else buttons[action] = channel
    // Storage failures are announced by the calibration panel.
    const persisted = save(buttons)
    reset(persisted ? channel === undefined ? 'removed' : 'saved' : undefined)
  }
  select.addEventListener('change', () => reset())
  assign.addEventListener('click', () => {
    if (listening) return reset()
    listening = true
    released = false
    notice = 'waiting'
    conflict = undefined
    render()
  })
  clear.addEventListener('click', () => {
    update()
    assign.focus()
  })

  function poll(buttons: readonly GamepadButton[] | undefined) {
    if (!profile) return
    for (const [channel, row] of labels) row.classList.toggle('pressed', !!buttons?.[channel]?.pressed)
    if (!listening) return
    if (!buttons) return reset('missing')
    if (!buttons.length) return reset('noButtons')
    const down = pressedChannels(buttons)
    if (!down.length) { released = true; return }
    if (!released) return
    released = false
    const channel = down[0]
    if (down.length !== 1) { notice = 'waiting'; conflict = undefined; return render() }
    conflict = wheelActions.find(key => key !== select.value && profile?.buttons?.[key] === channel)
    if (conflict) { listening = false; notice = 'inUse'; return render() }
    if (pedalButton(profile, channel)) { notice = 'pedal'; return render() }
    update(channel)
  }
  return {
    poll,
    cancel() { if (listening) reset() },
    show(next: WheelProfile | undefined, locale: LessonLanguage) {
      language = locale
      if (next === profile) return render()
      profile = next
      reset()
    },
  }
}
