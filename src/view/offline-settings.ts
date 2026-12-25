import { localSettingsText } from '../content/local-settings-text'
import { helsinkiRegions, regionIds, type HelsinkiRegion } from '../content/helsinki-regions'
import type { LessonLanguage } from '../content/lesson-translations'

interface PackageReply { state: 'absent' | 'older' | 'ready' | 'failed' | 'unavailable', bytes?: number }

function askWorker(worker: ServiceWorker, save: boolean, language: LessonLanguage | `helsinki-${HelsinkiRegion}`, progress: (fraction: number) => void): Promise<PackageReply> {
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
  // The Helsinki 3D map layers are optional, offered by region once the game itself is saved (B-83, B-100).
  const mapPanel = document.getElementById('offline-helsinki')!
  const mapHelp = document.getElementById('offline-helsinki-help')!
  const mapStatus = document.getElementById('offline-helsinki-status')!
  const maps = regionIds.map(region => {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'secondary'
    button.id = 'offline-helsinki-' + region
    button.addEventListener('click', () => void refreshMaps(region, true))
    item.append(button)
    return {region, item, button, state: 'unavailable' as PackageReply['state'] | 'saving', bytes: 0, fraction: 0}
  })
  mapPanel.querySelector('ul')!.append(...maps.map(map => map.item))
  /** The region whose progress or result the status line tells. */
  let reported: HelsinkiRegion | undefined
  let generation = 0
  let phase: Exclude<PackageReply['state'], 'unavailable'> | 'idle' | 'unsupported' | 'saving' | 'checking' = 'idle'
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
    renderMaps()
  }

  function renderMaps() {
    const locale = language(), copy = localSettingsText[locale]
    mapPanel.hidden = phase !== 'ready' || maps.every(map => map.state === 'unavailable')
    mapHelp.textContent = copy.helsinkiHelp
    for (const {region, item, button, state, bytes} of maps) {
      const name = helsinkiRegions[region][locale]
      item.hidden = state === 'unavailable'
      button.disabled = state !== 'absent' && state !== 'failed'
      button.textContent = state === 'ready' ? copy.helsinkiSaved(name)
        : copy.helsinkiSave(name, (bytes / 1000000).toLocaleString(locale, { maximumFractionDigits: 1 }))
    }
    const map = maps.find(map => map.region === reported)
    const name = map && helsinkiRegions[map.region][locale]
    mapStatus.textContent = !map || !name ? ''
      : map.state === 'saving' ? copy.helsinkiSaving(name) + (map.fraction > 0 ? ' ' + map.fraction.toLocaleString(locale, { style: 'percent' }) : '')
      : map.state === 'ready' ? copy.helsinkiReady(name) : map.state === 'failed' ? copy.failed : ''
  }

  async function refreshMaps(region: HelsinkiRegion, save: boolean) {
    const worker = navigator.serviceWorker?.controller
    const map = maps.find(map => map.region === region)!
    if (phase !== 'ready' || !worker || map.state === 'saving') return
    if (save) { map.state = 'saving'; map.fraction = 0; reported = region; renderMaps() }
    const result = await askWorker(worker, save, `helsinki-${region}`, fraction => {
      const next = Math.floor(fraction * 10) / 10
      if (map.fraction === next) return
      map.fraction = next
      renderMaps()
    })
    // A status request sent before a download must not replace its progress.
    if (!save && (map.state as string) === 'saving') return
    map.state = result.state === 'older' ? 'unavailable' : result.state
    map.bytes = result.bytes ?? map.bytes
    renderMaps()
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
    phase = result.state === 'unavailable' ? 'failed' : result.state
    bytes = result.bytes ?? 0
    render()
    await Promise.all(regionIds.map(region => refreshMaps(region, false)))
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
