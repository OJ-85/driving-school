import { gamepadLabel, padGuideText } from '../content/gamepad-guide-text'
import { actions } from '../controls/bindings'
import type { ClutchControl } from './launch-coaching'
import type { Action, KeyLabel } from '../controls/bindings'
import type { WheelButtons, wheelInput } from '../controls/wheel'
import type { LessonLanguage } from '../content/lesson-translations'
import { wheelGuideText } from '../content/wheel-guide-text'
import { wheelButtonsText } from '../content/wheel-buttons-text'
import { keyActions } from '../content/key-settings-text'

export function createDrivingGuide(key: KeyLabel) {
  const panel = document.getElementById('wheel-guide')!
  const list = panel.querySelector('dl')!
  let mapping: WheelButtons | undefined
  let count: number | undefined
  let clutch = false
  let gamepad = false
  let usingPad = false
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
    if (gamepad) return usingPad ? gamepadLabel(action, locale) : undefined
    if (count !== undefined) return analogue(action, locale) ?? button(action, locale)
  }

  function render(locale: LessonLanguage) {
    language = locale
    panel.hidden = !gamepad && count === undefined
    list.replaceChildren()
    if (panel.hidden) return
    const copy = gamepad ? padGuideText[locale] : wheelGuideText[locale]
    panel.querySelector('summary')!.textContent = copy.title
    panel.querySelector('p')!.textContent = copy.guide
    const available = new Set<Action>(['gas', 'brake', 'steerLeft', 'steerRight'])
    if (clutch) { available.add('clutchDown'); available.add('clutchLift') }
    for (const action of assigned.keys()) available.add(action)
    for (const action of gamepad ? actions : available) {
      const inputs = gamepad ? [gamepadLabel(action, locale)] : [analogue(action, locale), button(action, locale)]
      if (!inputs.some(Boolean)) continue
      const row = document.createElement('div')
      const name = document.createElement('dt'), controls = document.createElement('dd')
      name.textContent = keyActions[locale][action]
      const cap = document.createElement('kbd')
      cap.textContent = key(action, locale)
      controls.append(inputs.filter(Boolean).join(' / ') + ' · ', cap)
      row.append(name, controls)
      list.append(row)
    }
  }

  // Readings fluctuate every frame. Rebuild only when the available controls change.
  function update(buttons: WheelButtons | undefined, input: ReturnType<typeof wheelInput>, pad:boolean, inputStarted:boolean) {
    const size = input?.buttons.length
    const pedal = input?.clutch !== undefined
    const wasUsingPad = usingPad
    usingPad = pad && (!gamepad || usingPad || inputStarted)
    if (mapping === buttons && size === count && clutch === pedal && gamepad === pad) return usingPad !== wasUsingPad
    gamepad = pad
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
    keyboard() {
      const changed = usingPad
      usingPad = false
      return changed
    },
    get clutchControl():ClutchControl { return usingPad ? 'stick' : clutch ? 'pedal' : 'button' },
    get connected() { return gamepad || count !== undefined },
  }
}
