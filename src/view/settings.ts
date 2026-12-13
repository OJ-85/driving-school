import type { LessonLanguage } from '../content/lesson-translations'
import { preferenceKeys } from '../controls/storage-keys'
import { inputSettingsText } from '../content/input-settings-text'
import { drivingHelp, keyActions, keyMessages } from '../content/key-settings-text'
import { actions, availableKeys, assignKey, defaultKeys, fallbackAction, keyName, loadLayoutNames, readBindings, type Action, type Bindings } from '../controls/bindings'

const storageKey = preferenceKeys.bindings
export function createSettings(onOpen: () => void, onClose: () => void) {
  const dialog = document.getElementById('settings') as HTMLDialogElement
  const list = document.getElementById('key-list')!
  const status = document.getElementById('key-status')!
  let language: LessonLanguage = 'fi'
  let notice: 'changed' | 'reset' | 'pending' | { action: Action, key: string } | undefined
  let sessionOnly = false
  let bindings: Bindings
  try { bindings = readBindings(localStorage.getItem(storageKey)) } catch { bindings = { ...defaultKeys } }
  const lookup = new Map<string, Action>()
  const selectors = new Map<Action, HTMLSelectElement>()
  const keycaps = Array.from(document.querySelectorAll<HTMLElement>('[data-control]'))
  function renderNotice() {
    const copy = keyMessages[language]
    let text = ''
    if (notice) {
      text = typeof notice === 'string' ? copy[notice] : copy.swapped(keyActions[language][notice.action], keyName(notice.key, language))
      if (sessionOnly) text += ' ' + copy.session
    }
    status.textContent = text
  }
  function refresh() {
    lookup.clear()
    for (const action of actions) {
      lookup.set(bindings[action], action)
      selectors.get(action)!.value = bindings[action]
    }
    for (const cap of keycaps) cap.textContent = keyName(bindings[cap.dataset.control as Action], language)
  }
  function apply(next: Bindings, message: NonNullable<typeof notice>) {
    notice = message
    sessionOnly = false
    bindings = next
    refresh()
    try { localStorage.setItem(storageKey, JSON.stringify({ version: 1, keys: bindings })) }
    catch { sessionOnly = true }
    renderNotice()
  }
  for (const action of actions) {
    const row = document.createElement('div')
    const label = document.createElement('label')
    const select = document.createElement('select')
    select.id = 'binding-' + action
    label.htmlFor = select.id
    select.replaceChildren(...availableKeys.map(code => new Option(code, code)))
    selectors.set(action, select)
    // Arrow keys change a closed select one option at a time. Applying each step would swap
    // keys away from other actions, so keyboard browsing waits for Enter or leaving the list.
    let browsing = false, pending = false
    function commit() {
      browsing = pending = false
      if (select.value === bindings[action]) return
      const other = lookup.get(select.value)
      const message = other && other !== action
        ? { action: other, key: bindings[action] }
        : 'changed'
      apply(assignKey(bindings, action, select.value), message)
    }
    select.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); commit() }
      else if (event.key === 'Escape' && pending) {
        event.preventDefault()
        browsing = pending = false
        select.value = bindings[action]
        notice = undefined
        renderNotice()
      } else if (!event.altKey && (event.key.startsWith('Arrow') || ['Home', 'End', 'PageUp', 'PageDown'].includes(event.key) || event.key.length === 1)) browsing = true
    })
    select.addEventListener('change', () => {
      if (!browsing) return commit()
      pending = true
      notice = 'pending'
      renderNotice()
    })
    select.addEventListener('blur', () => { if (pending) commit(); browsing = false })
    row.append(label, select)
    list.append(row)
  }
  const copyElements = Array.from(dialog.querySelectorAll<HTMLElement>('[data-input-text]'))
  const controls = document.getElementById('controls')!
  const helpElements = Array.from(controls.querySelectorAll<HTMLElement>('[data-driving-help]'))
  function setLanguage(next: LessonLanguage) {
    language = next
    controls.lang = language
    const help = { ...keyActions[language], ...drivingHelp[language] }
    for (const item of helpElements) item.textContent = help[item.dataset.drivingHelp as keyof typeof help]
    const copy = inputSettingsText[language]
    for (const id of ['keyboard-panel', 'gamepad-panel', 'wheel-panel']) document.getElementById(id)!.lang = language
    for (const item of copyElements) item.textContent = copy[item.dataset.inputText as keyof typeof copy]
    for (const [action, select] of selectors) {
      select.labels![0].textContent = keyActions[language][action]
      for (const option of Array.from(select.options)) option.textContent = keyName(option.value, language)
    }
    for (const cap of keycaps) cap.lang = language
    refresh()
    renderNotice()
  }
  document.getElementById('open-settings')!.addEventListener('click', () => {
    onOpen()
    notice = undefined
    renderNotice()
    dialog.showModal()
  })
  document.getElementById('reset-keys')!.addEventListener('click', () => {
    apply({ ...defaultKeys }, 'reset')
  })
  dialog.addEventListener('close', onClose)
  void loadLayoutNames().then(found => { if (found) setLanguage(language) })
  return {
    setLanguage,
    action(code: string) { return lookup.get(code) ?? fallbackAction(code, bound => lookup.get(bound)) },
    label(action: Action, language?: LessonLanguage) { return keyName(bindings[action], language) },
    get open() { return dialog.open },
  }
}
