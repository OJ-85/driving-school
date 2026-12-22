import type { LessonLanguage } from '../content/lesson-translations'
import { preferenceKeys } from '../controls/storage-keys'
import { inputSettingsText } from '../content/input-settings-text'
import { drivingHelp, keyActions, keyMessages } from '../content/key-settings-text'
import { createDrivingGuide } from './wheel-guide'
import { actions, assignAlternate, availableKeys, assignKey, cleanAlternates, defaultAlternates, defaultKeys, fallbackAction, keyName, loadLayoutNames, readAlternates, readBindings, type Action, type Alternates, type Bindings } from '../controls/bindings'

const storageKey = preferenceKeys.bindings
export function createSettings(onOpen: () => void, onClose: () => void) {
  const dialog = document.getElementById('settings') as HTMLDialogElement
  const list = document.getElementById('key-list')!
  const status = document.getElementById('key-status')!
  let language: LessonLanguage = 'fi'
  let notice: 'changed' | 'reset' | 'pending' | 'taken' | { action: Action, moved?: string } | undefined
  let sessionOnly = false
  let bindings: Bindings
  let alternates: Alternates
  try {
    const raw = localStorage.getItem(storageKey)
    bindings = readBindings(raw)
    alternates = readAlternates(raw, bindings)
  } catch { bindings = { ...defaultKeys }; alternates = { ...defaultAlternates } }
  const lookup = new Map<string, Action>()
  const selectors = new Map<Action, HTMLSelectElement>()
  const secondSelectors = new Map<Action, HTMLSelectElement>()
  const keycaps = Array.from(document.querySelectorAll<HTMLElement>('[data-control]'))
  const keyboardLabel = (action: Action, locale = language) => keyName(bindings[action], locale)
  const guide = createDrivingGuide(keyboardLabel)
  function renderNotice() {
    const copy = keyMessages[language]
    let text = ''
    if (notice) {
      if (typeof notice === 'string') text = copy[notice]
      else {
        const action = keyActions[language][notice.action]
        const primary = keyName(bindings[notice.action], language)
        text = notice.moved ? copy.moved(keyName(notice.moved,language), action, primary) : copy.swapped(action, primary)
      }
      if (sessionOnly) text += ' ' + copy.session
    }
    status.textContent = text
  }
  function refresh() {
    lookup.clear()
    for (const action of actions) {
      lookup.set(bindings[action], action)
      selectors.get(action)!.value = bindings[action]
      const second = alternates[action]
      if (second) lookup.set(second, action)
      secondSelectors.get(action)!.value = second ?? ''
    }
    for (const cap of keycaps) {
      const action = cap.dataset.control as Action
      const key = cap.hasAttribute('data-alternate') ? alternates[action] : bindings[action]
      if (cap.hasAttribute('data-alternate')) cap.hidden = !key
      cap.textContent = key ? keyName(key, language) : ''
    }
    guide.render(language)
  }
  function apply(next: Bindings, message: NonNullable<typeof notice>, nextAlternates = alternates) {
    notice = message
    sessionOnly = false
    bindings = next
    alternates = cleanAlternates(bindings, nextAlternates)
    refresh()
    try { localStorage.setItem(storageKey, JSON.stringify({ version: 1, keys: bindings, alternates })) }
    catch { sessionOnly = true }
    renderNotice()
  }
  // Browsing a closed select must neither swap primary keys nor reset a
  // secondary choice each time the user passes an occupied key.
  function bindChoice(select: HTMLSelectElement, saved: () => string, change: () => void) {
    let browsing = false, pending = false
    function commit() {
      browsing = pending = false
      if (select.value !== saved()) change()
      else if (notice === 'pending') {
        notice = undefined
        renderNotice()
      }
    }
    select.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); commit() }
      else if (event.key === 'Escape' && pending) {
        event.preventDefault()
        browsing = pending = false
        select.value = saved()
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
  }
  // Inspect the previous owner before refresh rebuilds the lookup. Only
  // primary-to-primary conflicts swap keys. An alternate simply moves.
  function changeNotice(action: Action, code: string): NonNullable<typeof notice> {
    const owner = lookup.get(code)
    if (!owner || owner === action) return 'changed'
    return {action:owner, moved:alternates[owner] === code ? code : undefined}
  }
  for (const action of actions) {
    const row = document.createElement('div')
    const label = document.createElement('label')
    const select = document.createElement('select')
    select.id = 'binding-' + action
    label.htmlFor = select.id
    select.replaceChildren(...availableKeys.map(code => new Option(code, code)))
    selectors.set(action, select)
    bindChoice(select, () => bindings[action], () => {
      apply(assignKey(bindings, action, select.value), changeNotice(action, select.value))
    })
    const second = document.createElement('select')
    second.id = 'binding-' + action + '-2'
    second.replaceChildren(new Option('—', ''), ...availableKeys.map(code => new Option(code, code)))
    secondSelectors.set(action, second)
    bindChoice(second, () => alternates[action] ?? '', () => {
      const next = assignAlternate(bindings, alternates, action, second.value)
      if (next === alternates) {
        notice = 'taken'
        second.value = alternates[action] ?? ''
        renderNotice()
        return
      }
      apply(bindings, changeNotice(action, second.value), next)
    })
    const keys = document.createElement('div')
    keys.className = 'key-pair'
    keys.append(select, second)
    row.append(label, keys)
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
      const second = secondSelectors.get(action)!
      second.setAttribute('aria-label', keyMessages[language].secondKey(keyActions[language][action]))
      for (const option of Array.from(second.options)) option.textContent = option.value ? keyName(option.value, language) : keyMessages[language].none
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
    apply({ ...defaultKeys }, 'reset', defaultAlternates)
  })
  dialog.addEventListener('close', onClose)
  void loadLayoutNames().then(found => { if (found) setLanguage(language) })
  return {
    setLanguage,
    action(code: string) { return lookup.get(code) ?? fallbackAction(code, bound => lookup.get(bound)) },
    guide, keyboardLabel,
    label(action: Action, locale = language) { return guide.label(action, locale) ?? keyboardLabel(action, locale) },
    get open() { return dialog.open },
  }
}
