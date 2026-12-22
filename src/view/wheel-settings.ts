import { controllerText } from '../content/controller-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { preferenceKeys } from '../controls/storage-keys'
import { captureTravel, neutralControls, pedalButton, sameControl, validProfile, wheelInput, type Devices, type Travel, type WheelProfile } from '../controls/wheel'
import { createWheelAssignments } from './wheel-buttons'

type Step = 'left' | 'right' | 'gas' | 'brake' | 'clutch' | 'preview'
type Notice = 'active' | 'removed' | 'noWheel' | 'reconnect' | 'tooLittle' | 'opposite' | 'distinct' | 'cancelled'

export function createWheelSettings() {
  const panel = document.getElementById('wheel-panel') as HTMLDetailsElement
  const dialog = document.getElementById('settings') as HTMLDialogElement
  const button = (id: string) => document.getElementById(id) as HTMLButtonElement
  const capture = button('wheel-capture'), cancel = button('wheel-cancel'), forget = button('wheel-forget')
  const message = document.getElementById('wheel-message')!, live = document.getElementById('wheel-live')!
  let saved: WheelProfile | undefined
  try {
    const data = JSON.parse(localStorage.getItem(preferenceKeys.wheel) ?? 'null')
    if (validProfile(data)) saved = data
  } catch { /* Use session settings when storage is unavailable. */ }
  let devices: Devices = []
  let active: ReturnType<typeof wheelInput>
  let step: Step | undefined, neutral: Travel[] = [], left: Travel | undefined, right = 0, gas: Travel | undefined, brake: Travel | undefined
  let draft: WheelProfile | undefined

  let locale: LessonLanguage = 'fi'
  let copy = controllerText.fi
  let notice: Notice | undefined
  let sessionOnly = false
  let percentSuffix = ' %'
  const assignments = createWheelAssignments(buttons => !!saved && store({ ...saved, buttons }))

  function render() {
    const focused = document.activeElement
    capture.textContent = step === 'preview' ? copy.use : step ? copy.capture : copy.start
    cancel.hidden = !step
    forget.hidden = !saved || !!step
    message.textContent = [notice && copy[notice], sessionOnly && copy.session,
      step ? copy[step] : saved && copy.savedWheel + saved.left.device].filter(Boolean).join(' ')
    live.setAttribute('aria-label', copy.readings)
    assignments.show(step ? undefined : saved, locale)
    if (dialog.open && ((focused === cancel && cancel.hidden) || (focused === forget && forget.hidden))) capture.focus()
  }
  function display(next?: Notice, temporary = false) {
    notice = next
    sessionOnly = temporary
    render()
  }
  function finish(next?: Notice, temporary = false) {
    step = undefined
    draft = undefined
    display(next, temporary)
  }
  function store(profile?: WheelProfile) {
    saved = profile
    let temporary = false
    try {
      if (profile) localStorage.setItem(preferenceKeys.wheel, JSON.stringify(profile))
      else localStorage.removeItem(preferenceKeys.wheel)
    } catch { temporary = true }
    finish(profile ? 'active' : 'removed', temporary)
    return !temporary
  }
  capture.addEventListener('click', () => {
    if (!step) {
      neutral = neutralControls(devices)
      if (!neutral.some(t => t.kind === 'axis')) {
        display('noWheel')
        return
      }
      left = gas = brake = undefined
      step = 'left'
    } else if (step === 'preview') {
      if (draft && wheelInput(draft, devices)) store(draft)
      else display('reconnect')
      return
    } else {
      const travel = captureTravel(neutral, devices, t => {
        if (step === 'left') return t.kind === 'axis'
        if (step === 'right') return !!left && sameControl(t, left)
        return !!left && !sameControl(t, left)
      })
      // The clutch step is optional: no pedal movement means the wheel set has none.
      if (!travel && step !== 'clutch') { display('tooLittle'); return }
      if (step === 'left') { left = travel; step = 'right' }
      else if (step === 'right' && left && travel) {
        if ((travel.end - left.rest) * (left.end - left.rest) >= 0) { display('opposite'); return }
        right = travel.end
        step = 'gas'
      } else if (step === 'gas') { gas = travel; step = 'brake' }
      else if (step === 'brake' && left && gas && travel) {
        if (!validProfile({version: 1, left, right, gas, brake: travel})) { display('distinct'); return }
        brake = travel
        step = 'clutch'
      } else if (left && gas && brake) {
        const profile: WheelProfile = {version: 1, left, right, gas, brake, ...(travel && {clutch: travel})}
        if (!validProfile(profile)) { display('distinct'); return }
        if (saved?.left.device === left.device && saved.buttons) {
          profile.buttons = Object.fromEntries(Object.entries(saved.buttons).filter(([, index]) => !pedalButton(profile, index)))
        }
        draft = profile
        step = 'preview'
      }
    }
    display()
  })
  cancel.addEventListener('click', () => finish('cancelled'))
  forget.addEventListener('click', () => store())
  panel.addEventListener('toggle', () => { if (!panel.open) assignments.cancel() })
  dialog.addEventListener('close', () => { assignments.cancel(); finish() })
  display()

  function poll(connected: Devices) {
    devices = connected
    active = saved && wheelInput(saved, devices)
    if (dialog.open && panel.open) {
      const sample = draft ? wheelInput(draft, devices) : !step ? active : undefined
      const pct = (v: number) => Math.round(v * 100) + percentSuffix
      const text = sample ? copy.steering + ' ' + pct(sample.steer) + ' · ' + copy.throttle + ' ' + pct(sample.gas) + ' · ' + copy.pedal + ' ' + pct(sample.brake)
        + (sample.clutch === undefined ? '' : ' · ' + copy.clutchPedal + ' ' + pct(sample.clutch))
        : (draft || (saved && !step)) ? copy.missing : ''
      if (live.textContent !== text) live.textContent = text
      assignments.poll(active?.buttons)
    }
    return saved ? {profile: saved, input: active} : undefined
  }
  return {
    poll,
    get active() { return active },
    get buttons() { return saved?.buttons },
    setLanguage(language: LessonLanguage) {
      locale = language
      copy = controllerText[language]
      percentSuffix = language === 'en' ? '%' : ' %'
      render()
    },
  }
}
