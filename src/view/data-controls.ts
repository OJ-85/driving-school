import { theoryExamKey } from '../learning/theory-exam'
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

export function setupDataControls() {
  const download = document.getElementById('export-data') as HTMLButtonElement
  const erase = document.getElementById('erase-data') as HTMLButtonElement
  const status = document.getElementById('data-status')!
  const receipt = 'ajovuoro.data-removal-notice'
  let reset: BroadcastChannel | undefined
  try { reset = new BroadcastChannel('ajovuoro.data-cleared') } catch { /* Single-tab storage environment. */ }
  try {
    const message = sessionStorage.getItem(receipt)
    if (message) {
      sessionStorage.removeItem(receipt)
      queueMicrotask(() => {
        document.getElementById('open-settings')!.click()
        const panel = document.getElementById('data-panel') as HTMLDetailsElement
        panel.open = true
        panel.querySelector('summary')!.focus()
        status.textContent = message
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
        preferences: exportPreferences(), progress: await exportProgress() }
      const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type:'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'ajovuoro-omat-tiedot-' + file.exportedAt.slice(0, 10) + '.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
      status.textContent = 'Tiedosto on valmis ladattavaksi.'
    } catch { status.textContent = 'Kaikkia tietoja ei voitu lukea. Tarkista selaimen tallennusoikeus ja yritä uudelleen.' }
    finally { busy(false) }
  })

  erase.addEventListener('click', async () => {
    if (!window.confirm('Poistetaanko tältä selainprofiililta Ajovuoron kaikki suoritukset, ajohistoria, uusinnat, teoriatiedot ja asetukset? Poisto on pysyvä. Avoimet Ajovuoro-välilehdet palaavat aloitukseen.')) return
    busy(true)
    try {
      await clearProgress()
    } catch {
      status.textContent = 'Edistymistietojen poisto epäonnistui. Sulje muut Ajovuoro-välilehdet ja yritä uudelleen.'
      busy(false)
      return
    }
    let message = 'Ajovuoron tiedot poistettiin tästä selainprofiilista.'
    try {
      for (const key of Object.values(preferenceKeys)) localStorage.removeItem(key)
    } catch { message = 'Edistyminen poistettiin. Asetusten poisto jäi kesken. Tarkista selaimen tallennusoikeus ja yritä uudelleen.' }
    clearExamDraft()
    reset?.postMessage('reload')
    try { sessionStorage.setItem(receipt, message) }
    catch { window.alert(message) }
    location.reload()
  })
}
