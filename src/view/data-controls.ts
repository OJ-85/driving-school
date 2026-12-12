import { localSettingsText } from '../content/local-settings-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { theoryExamKey, type theoryExamRecord } from '../learning/theory-exam'
import { currentDataReset, dataResetKey, preferenceKeys } from '../controls/storage-keys'
import { clearProgress, exportProgress, importProgress } from '../learning/progress'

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

const eraseOutcomes = ['erased','partial','draftPartial','bothPartial'] as const
type EraseOutcome = typeof eraseOutcomes[number]
type Notice = 'exported' | 'exportFailed' | 'eraseFailed' | 'imported' | 'importFailed' | EraseOutcome

export function setupDataControls(language: () => LessonLanguage, exportExam: () => ReturnType<typeof theoryExamRecord> | undefined) {
  const panel = document.getElementById('data-panel') as HTMLDetailsElement
  const download = document.getElementById('export-data') as HTMLButtonElement
  const erase = document.getElementById('erase-data') as HTMLButtonElement
  const restore = document.getElementById('import-data') as HTMLButtonElement
  const restoreFile = document.getElementById('import-data-file') as HTMLInputElement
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
    restore.textContent = copy.restore
    status.lang = locale
    status.textContent = notice ? copy[notice] : ''
  }
  function show(next: Notice) {
    notice = next
    render()
  }
  let channel: BroadcastChannel | undefined
  try { channel = new BroadcastChannel('ajovuoro.data-cleared') } catch { /* Single-tab storage environment. */ }
  try {
    const message = sessionStorage.getItem(receipt)
    if (message) {
      try { sessionStorage.removeItem(receipt) } catch { /* Show the receipt even if it cannot be dismissed from storage. */ }
      queueMicrotask(() => {
        document.getElementById('open-settings')!.click()
        panel.open = true
        panel.querySelector('summary')!.focus()
        // Older versions also stored a plain Finnish receipt in this tab.
        for (const locale of ['fi', 'sv', 'en'] as const) {
          const outcome = eraseOutcomes.find(key =>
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
    try { sessionStorage.removeItem(theoryExamKey); return true } catch { return false }
  }
  function saveReceipt(locale: LessonLanguage, outcome: EraseOutcome) {
    try { sessionStorage.setItem(receipt, locale + '.' + outcome) }
    catch { window.alert(localSettingsText[locale][outcome]) }
  }
  const initialReset = currentDataReset()
  let reloading = false
  function resetThisTab() {
    if (reloading) return
    reloading = true
    if (!clearExamDraft()) saveReceipt(language(),'draftPartial')
    location.reload()
  }
  if (channel) channel.onmessage = event => { if (event.data === 'reload') resetThisTab() }
  window.addEventListener('storage', event => {
    if (event.key === dataResetKey && event.newValue !== initialReset) resetThisTab()
  })
  window.addEventListener('pageshow', event => {
    const latest = currentDataReset()
    if (event.persisted && latest !== undefined && latest !== initialReset) resetThisTab()
  })
  function busy(value: boolean) { download.disabled = erase.disabled = restore.disabled = value }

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

  restore.addEventListener('click', () => restoreFile.click())
  restoreFile.addEventListener('change', async () => {
    const chosen = restoreFile.files?.[0]
    restoreFile.value = ''
    if (!chosen) return
    busy(true)
    try {
      const file = JSON.parse(await chosen.text())
      if (file?.format !== 'ajovuoro' || file.version !== 1) throw new Error('Tuntematon tiedostomuoto.')
      await importProgress(file.progress)
      // Only this game's own preference keys are restored; anything else in the file is ignored.
      if (file.preferences && typeof file.preferences === 'object') {
        for (const key of Object.values(preferenceKeys)) {
          if (!(key in file.preferences)) continue
          const value = file.preferences[key]
          try { localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value)) } catch { /* Keep the progress that was restored. */ }
        }
      }
      show('imported')
      setTimeout(() => location.reload(), 1200)
    } catch { show('importFailed') }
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
    reloading = true
    let preferencesCleared = true
    for (const key of Object.values(preferenceKeys)) {
      try { localStorage.removeItem(key) } catch { preferencesCleared = false }
    }
    let draftsCleared = clearExamDraft()
    try {
      const marker = crypto.getRandomValues(new Uint32Array(3)).join('-')
      localStorage.setItem(dataResetKey, marker)
    } catch { draftsCleared = false }
    try { channel?.postMessage('reload') } catch { /* The storage event also notifies other tabs. */ }
    const outcome = draftsCleared ? (preferencesCleared ? 'erased' : 'partial')
      : (preferencesCleared ? 'draftPartial' : 'bothPartial')
    saveReceipt(locale,outcome)
    location.reload()
  })
  return render
}
