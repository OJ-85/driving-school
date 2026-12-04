import { localSettingsText } from '../content/local-settings-text'
import type { LessonLanguage } from '../content/lesson-translations'

interface PackageReply { state: 'absent' | 'older' | 'ready' | 'failed', bytes?: number }

function askWorker(worker: ServiceWorker, save: boolean): Promise<PackageReply> {
  const channel = new MessageChannel()
  return new Promise(resolve => {
    function finish(reply: PackageReply) {
      clearTimeout(timer)
      channel.port1.close()
      resolve(reply)
    }
    const timer = setTimeout(() => finish({ state: 'failed' }), save ? 180000 : 5000)
    channel.port1.onmessage = event => finish(event.data)
    try { worker.postMessage(save ? 'offline-save' : 'offline-status', [channel.port2]) }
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
    } else {
      status.textContent = phase === 'idle' ? '' : copy[phase]
    }
  }

  async function refresh(save: boolean) {
    if (phase === 'saving' || !panel.open) return
    const request = ++generation
    if (!import.meta.env.PROD || !navigator.serviceWorker?.controller) {
      phase = 'unsupported'
      render()
      return
    }
    phase = save ? 'saving' : 'checking'
    render()
    const result = await askWorker(navigator.serviceWorker.controller, save)
    if (request !== generation) return
    phase = result.state
    bytes = result.bytes ?? 0
    render()
  }

  panel.addEventListener('toggle', () => void refresh(false))
  button.addEventListener('click', () => void refresh(true))
  navigator.serviceWorker?.addEventListener('controllerchange', () => void refresh(false))
  return render
}
