import { localSettingsText } from '../content/local-settings-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { theoryExamKey, type theoryExamRecord } from '../learning/theory-exam'
import { preferenceKeys } from '../controls/storage-keys'
import { clearProgress, exportProgress } from '../learning/progress'

function exportPreferences() {
  const values: Record<string, unknown> = {}
  for (const key of Object.values(preferenceKeys)) {
    const raw = localStorage.getItem(key)
    if (raw === null) continue
    try { values[key] = JSON.parse(raw) }
    catch { values[key] = raw }
  }
  return values
}

type Notice = 'exported' | 'exportFailed' | 'eraseFailed' | 'erased' | 'partial'

export function setupDataControls(language: () => LessonLanguage, exportExam: () => ReturnType<typeof theoryExamRecord> | undefined) {
  const panel = document.getElementById('data-panel') as HTMLDetailsElement
  const download = document.getElementById('export-data') as HTMLButtonElement
  const erase = document.getElementById('erase-data') as HTMLButtonElement
  const status = document.getElementById('data-status')!
  const receipt = 'ajovuoro.data-removal-notice'
  let notice: Notice | undefined
  function render() {
    const locale = language()
    const copy = localSettingsText[locale]
    panel.lang = locale
    panel.querySelector('summary')!.textContent = copy.data
    document.getElementById('data-stored')!.textContent = copy.stored
    document.getElementById('data-sharing')!.textContent = copy.sharing
    download.textContent = copy.download
    erase.textContent = copy.erase
    status.lang = locale
    status.textContent = notice ? copy[notice] : ''
  }
  function show(next: Notice) {
    notice = next
    render()
  }
  let reset: BroadcastChannel | undefined
  try { reset = new BroadcastChannel('ajovuoro.data-cleared') } catch { /* Single-tab storage environment. */ }
  try {
    const message = sessionStorage.getItem(receipt)
    if (message) {
      sessionStorage.removeItem(receipt)
      queueMicrotask(() => {
        document.getElementById('open-settings')!.click()
        panel.open = true
        panel.querySelector('summary')!.focus()
        // Older versions also stored a plain Finnish receipt in this tab.
        for (const locale of ['fi', 'sv', 'en'] as const) {
          const outcome = (['erased', 'partial'] as const).find(key =>
            message === locale + '.' + key || (locale === 'fi' && message === localSettingsText.fi[key]))
          if (outcome) {
            notice = outcome
            status.lang = locale
            status.textContent = localSettingsText[locale][outcome]
            break
          }
        }
      })
    }
  } catch { /* The controls also work with session storage disabled. */ }
  function clearExamDraft() {
    try { sessionStorage.removeItem(theoryExamKey) } catch { /* No tab storage available. */ }
  }
  if (reset) reset.onmessage = event => {
    if (event.data === 'reload') { clearExamDraft(); location.reload() }
  }
  function busy(value: boolean) { download.disabled = erase.disabled = value }

  download.addEventListener('click', async () => {
    busy(true)
    try {
      const file = { format: 'ajovuoro', version: 1, exportedAt: new Date().toISOString(),
        preferences: exportPreferences(), theoryExam: exportExam(), progress: await exportProgress() }
      const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type:'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'ajovuoro-omat-tiedot-' + file.exportedAt.slice(0, 10) + '.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
      show('exported')
    } catch { show('exportFailed') }
    finally { busy(false) }
  })

  erase.addEventListener('click', async () => {
    const locale = language()
    const copy = localSettingsText[locale]
    if (!window.confirm(copy.confirm)) return
    busy(true)
    try {
      await clearProgress()
    } catch {
      show('eraseFailed')
      busy(false)
      return
    }
    let outcome: 'erased' | 'partial' = 'erased'
    try {
      for (const key of Object.values(preferenceKeys)) localStorage.removeItem(key)
    } catch { outcome = 'partial' }
    clearExamDraft()
    reset?.postMessage('reload')
    try { sessionStorage.setItem(receipt, locale + '.' + outcome) }
    catch { window.alert(copy[outcome]) }
    location.reload()
  })
  return render
}
