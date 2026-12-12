import { localSettingsText } from '../content/local-settings-text'
import type { LessonLanguage } from '../content/lesson-translations'

interface PackageReply { state: 'absent' | 'older' | 'ready' | 'failed', bytes?: number }

function askWorker(worker: ServiceWorker, save: boolean, language: LessonLanguage, progress: (fraction: number) => void): Promise<PackageReply> {
  const channel = new MessageChannel()
  const updates = save ? new MessageChannel() : undefined
  return new Promise(resolve => {
    function finish(reply: PackageReply) {
      clearTimeout(timer)
      channel.port1.close()
      updates?.port1.close()
      resolve(reply)
    }
    const timeout = () => setTimeout(() => finish({ state: 'failed' }), save ? 180000 : 5000)
    let timer = timeout()
    channel.port1.onmessage = event => finish(event.data)
    if (updates) updates.port1.onmessage = ({ data }) => {
      clearTimeout(timer)
      timer = timeout()
      progress(data.completed / data.total)
    }
    try { worker.postMessage((save ? 'offline-save:' : 'offline-status:') + language, updates ? [channel.port2, updates.port2] : [channel.port2]) }
    catch { finish({ state: 'failed' }) }
  })
}

export function createOfflineSettings(language: () => LessonLanguage) {
  const panel = document.getElementById('offline-panel') as HTMLDetailsElement
  const button = document.getElementById('offline-save') as HTMLButtonElement
  const status = document.getElementById('offline-status')!
  let generation = 0
  let phase: PackageReply['state'] | 'idle' | 'unsupported' | 'saving' | 'checking' = 'idle'
  let bytes = 0
  let completedFraction = 0

  function render() {
    const locale = language()
    const copy = localSettingsText[locale]
    panel.lang = locale
    panel.querySelector('summary')!.textContent = copy.offline
    panel.querySelector('p')!.textContent = copy.offlineHelp
    button.disabled = phase !== 'absent' && phase !== 'older' && phase !== 'failed'
    button.textContent = phase === 'ready' ? copy.saved : phase === 'older' ? copy.update : copy.save
    if (phase === 'absent' || phase === 'older') {
      const mb = (bytes / 1000000).toLocaleString(locale, { maximumFractionDigits: 1 })
      status.textContent = copy[phase](mb)
    } else if (phase === 'saving' && completedFraction > 0) {
      status.textContent = copy.saving + ' ' + completedFraction.toLocaleString(locale, { style: 'percent' })
    } else {
      status.textContent = phase === 'idle' ? '' : copy[phase]
    }
  }

  async function refresh(save: boolean) {
    if (phase === 'saving' || !panel.open) return
    const request = ++generation
    const worker = navigator.serviceWorker?.controller
    if (!import.meta.env.PROD || !worker) {
      phase = 'unsupported'
      render()
      return
    }
    phase = save ? 'saving' : 'checking'
    completedFraction = 0
    render()
    const requestedLanguage = language()
    const result = await askWorker(worker, save, requestedLanguage, fraction => {
      const next = Math.floor(fraction * 10) / 10
      if (request !== generation || completedFraction === next) return
      completedFraction = next
      render()
    })
    if (request !== generation) return
    if (requestedLanguage !== language() || worker !== navigator.serviceWorker.controller) {
      phase = 'idle'
      render()
      await refresh(false)
      return
    }
    phase = result.state
    bytes = result.bytes ?? 0
    render()
  }

  panel.addEventListener('toggle', () => void refresh(false))
  button.addEventListener('click', () => void refresh(true))
  navigator.serviceWorker?.addEventListener('controllerchange', () => void refresh(false))
  navigator.serviceWorker?.addEventListener('message', event => {
    if (event.source === navigator.serviceWorker.controller && event.data === 'offline-package-updated') void refresh(false)
  })
  // Translated pictures download per language, so the package status follows the UI language.
  let shownLanguage = language()
  return () => {
    render()
    if (shownLanguage === language()) return
    shownLanguage = language()
    if (phase !== 'idle' && phase !== 'unsupported') void refresh(false)
  }
}
