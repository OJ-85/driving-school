import type { Action, KeyLabel } from '../controls/bindings'
import type { WheelButtons, wheelInput } from '../controls/wheel'
import type { LessonLanguage } from '../content/lesson-translations'
import { wheelGuideText } from '../content/wheel-guide-text'
import { wheelButtonsText } from '../content/wheel-buttons-text'
import { keyActions } from '../content/key-settings-text'

export function createWheelGuide(key: KeyLabel) {
  const panel = document.getElementById('wheel-guide')!
  const list = panel.querySelector('dl')!
  let mapping: WheelButtons | undefined
  let count: number | undefined
  let clutch = false
  let language: LessonLanguage = 'fi'
  const assigned = new Map<Action, number>()

  function analogue(action: Action, locale: LessonLanguage) {
    const copy = wheelGuideText[locale]
    if (action === 'gas' || action === 'brake') return copy[action]
    if (action === 'steerLeft' || action === 'steerRight') return copy.wheel
    if (clutch && (action === 'clutchDown' || action === 'clutchLift')) return copy.clutch
  }

  function button(action: Action, locale: LessonLanguage) {
    const channel = assigned.get(action)
    if (channel !== undefined) return wheelButtonsText[locale].button + ' ' + (channel + 1)
  }

  function label(action: Action, locale = language) {
    if (count !== undefined) return analogue(action, locale) ?? button(action, locale)
  }

  function render(locale: LessonLanguage) {
    language = locale
    panel.hidden = count === undefined
    list.replaceChildren()
    if (panel.hidden) return
    panel.querySelector('summary')!.textContent = wheelGuideText[locale].title
    panel.querySelector('p')!.textContent = wheelGuideText[locale].guide
    const available = new Set<Action>(['gas', 'brake', 'steerLeft', 'steerRight'])
    if (clutch) { available.add('clutchDown'); available.add('clutchLift') }
    for (const action of assigned.keys()) available.add(action)
    for (const action of available) {
      const row = document.createElement('div')
      const name = document.createElement('dt'), controls = document.createElement('dd')
      name.textContent = keyActions[locale][action]
      const cap = document.createElement('kbd')
      cap.textContent = key(action, locale)
      const inputs = [analogue(action, locale), button(action, locale)].filter(Boolean)
      controls.append(inputs.join(' / ') + ' · ', cap)
      row.append(name, controls)
      list.append(row)
    }
  }

  // Readings fluctuate every frame. Rebuild only when the available controls change.
  function update(buttons: WheelButtons | undefined, input: ReturnType<typeof wheelInput>) {
    const size = input?.buttons.length
    const pedal = input?.clutch !== undefined
    if (mapping === buttons && size === count && clutch === pedal) return false
    mapping = buttons
    count = size
    clutch = pedal
    assigned.clear()
    if (buttons && input) {
      for (const [action, channel] of Object.entries(buttons).sort((a,b) => a[1] - b[1])) {
        if (input.buttons[channel]) assigned.set(action as Action, channel)
      }
    }
    render(language)
    return true
  }

  return { render, update, label,
    get connected() { return count !== undefined },
    get clutchPedal() { return clutch },
  }
}
