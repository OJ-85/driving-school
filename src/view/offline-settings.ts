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

export function createOfflineSettings() {
  const panel = document.getElementById('offline-panel') as HTMLDetailsElement
  const button = document.getElementById('offline-save') as HTMLButtonElement
  const status = document.getElementById('offline-status')!
  let generation = 0, saving = false

  async function refresh(save: boolean) {
    if (saving || !panel.open) return
    const request = ++generation
    button.disabled = true
    if (!import.meta.env.PROD || !navigator.serviceWorker?.controller) {
      status.textContent = 'Offline-lataus edellyttää palvelutyöntekijää. Avaa julkaistu peli HTTPS-yhteydellä tai paikallisesti ja salli sivustotietojen tallennus.'
      return
    }
    saving = save
    status.textContent = save ? 'Ladataan peliä. Pidä sivu auki, kunnes lataus valmistuu.' : 'Tarkistetaan offline-lataus…'
    const result = await askWorker(navigator.serviceWorker.controller, save)
    if (request !== generation) return
    saving = false
    const mb = ((result.bytes ?? 0) / 1000000).toLocaleString('fi-FI', { maximumFractionDigits: 1 })
    button.disabled = result.state === 'ready'
    button.textContent = result.state === 'ready' ? 'Peli ladattu' : result.state === 'older' ? 'Päivitä offline-versio' : 'Lataa peli offline-käyttöön'
    switch (result.state) {
      case 'absent': status.textContent = 'Ladattavaa noin ' + mb + ' Mt.'; break
      case 'ready': status.textContent = 'Peli on valmis käyttöön ilman verkkoa tällä laitteella.'; break
      case 'older': status.textContent = 'Laitteella on aiempi offline-versio. Päivityksen koko on noin ' + mb + ' Mt.'; break
      case 'failed': status.textContent = 'Offline-latausta ei voitu vahvistaa. Tarkista yhteys ja vapaa tila. Avaa peli tarvittaessa uudelleen ja yritä uudestaan.'; break
    }
  }

  panel.addEventListener('toggle', () => void refresh(false))
  button.addEventListener('click', () => void refresh(true))
  navigator.serviceWorker?.addEventListener('controllerchange', () => void refresh(false))
}
