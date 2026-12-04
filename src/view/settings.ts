import type { LessonLanguage } from '../content/lesson-translations'
import { preferenceKeys } from '../controls/storage-keys'
import { actions, actionNames, availableKeys, assignKey, defaultKeys, keyName, readBindings, type Action, type Bindings } from '../controls/bindings'

const storageKey = preferenceKeys.bindings
export function createSettings(onOpen: () => void, onClose: () => void) {
  const dialog = document.getElementById('settings') as HTMLDialogElement
  const list = document.getElementById('key-list')!
  const status = document.getElementById('key-status')!
  let bindings: Bindings
  try { bindings = readBindings(localStorage.getItem(storageKey)) } catch { bindings = { ...defaultKeys } }
  const lookup = new Map<string, Action>()
  const selectors = new Map<Action, HTMLSelectElement>()
  const keycaps = Array.from(document.querySelectorAll<HTMLElement>('[data-control]'))
  function refresh() {
    lookup.clear()
    for (const action of actions) {
      lookup.set(bindings[action], action)
      selectors.get(action)!.value = bindings[action]
    }
    for (const cap of keycaps) cap.textContent = keyName(bindings[cap.dataset.control as Action])
  }
  function apply(next: Bindings, message: string) {
    bindings = next
    refresh()
    try { localStorage.setItem(storageKey, JSON.stringify({ version: 1, keys: bindings })) }
    catch { message += ' Muutokset ovat käytössä tämän sivun sulkemiseen asti.' }
    status.textContent = message
  }
  for (const action of actions) {
    const row = document.createElement('div')
    const label = document.createElement('label')
    label.textContent = actionNames[action]
    const select = document.createElement('select')
    select.id = 'binding-' + action
    label.htmlFor = select.id
    select.replaceChildren(...availableKeys.map(code => new Option(keyName(code), code)))
    selectors.set(action, select)
    select.addEventListener('change', () => {
      const other = lookup.get(select.value)
      const message = other && other !== action
        ? actionNames[other] + ' käyttää nyt näppäintä ' + keyName(bindings[action]) + '.'
        : 'Näppäin vaihdettu.'
      apply(assignKey(bindings, action, select.value), message)
    })
    row.append(label, select)
    list.append(row)
  }
  refresh()
  document.getElementById('open-settings')!.addEventListener('click', () => {
    onOpen()
    status.textContent = ''
    dialog.showModal()
  })
  document.getElementById('reset-keys')!.addEventListener('click', () => {
    apply({ ...defaultKeys }, 'Oletusnäppäimet palautettu.')
  })
  dialog.addEventListener('close', onClose)
  return {
    action(code: string) { return lookup.get(code) },
    label(action: Action, language?: LessonLanguage) { return keyName(bindings[action], language) },
    get open() { return dialog.open },
  }
}
