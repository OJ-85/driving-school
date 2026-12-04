// The production build supplies the exact fingerprinted URLs for this release.
const scope = self.registration.scope
const prefix = 'ajovuoro-assets:' + scope + ':'
const cacheName = prefix + build.version
const resources = new Set(build.files.map(file => new URL(file, scope).href))

const offlineName = 'ajovuoro-offline:' + scope
const urlFor = path => new URL(path, scope).href
const packaged = new Set(Object.keys(build.offline).map(urlFor))
const saved = url => caches.match(url, { cacheName: offlineName }).catch(() => undefined)
let downloading

async function packageStatus() {
  const marker = await saved(urlFor('offline-version.json'))
  if (!marker) return 'absent'
  return await marker.json() === build.version ? 'ready' : 'older'
}

async function downloadPackage() {
  const cache = await caches.open(offlineName)
  // addAll replaces the shell, assets and version marker in one transaction.
  // Integrity checks also reject an HTML fallback or files from a later deployment.
  await cache.addAll(Object.entries(build.offline).map(([path, integrity]) =>
    new Request(urlFor(path), { cache: 'reload', integrity })))
  const keys = await cache.keys()
  await Promise.all(keys.filter(key => !packaged.has(key.url)).map(key => cache.delete(key)))
}

self.addEventListener('message', event => {
  const action = event.data
  const port = event.ports[0]
  if (!port || !event.source?.url?.startsWith(scope) || (action !== 'offline-status' && action !== 'offline-save')) return
  event.waitUntil((async () => {
    try {
      if (action === 'offline-save') {
        downloading ??= downloadPackage().finally(() => { downloading = undefined })
        await downloading
      }
      port.postMessage({ state: await packageStatus(), bytes: build.bytes })
    } catch { port.postMessage({ state: 'failed' }) }
  })())
})

async function networkOrSaved(request, key) {
  try {
    const response = await fetch(request)
    if (response.status < 500) return response
    return await saved(key) ?? response
  } catch (error) {
    const hit = await saved(key)
    if (hit) return hit
    throw error
  }
}

function usable(response, url) {
  if (!response || response.status !== 200 || response.url !== url) return false
  if (/\bno-store\b/i.test(response.headers.get('Cache-Control') || '')) return false
  const type = response.headers.get('Content-Type') || ''
  if (url.endsWith('.js')) return /javascript|ecmascript/i.test(type)
  if (url.endsWith('.css')) return type.startsWith('text/css')
  if (url.endsWith('.svg')) return type.split(';')[0] === 'image/svg+xml'
  if (url.endsWith('.webp')) return type.split(';')[0] === 'image/webp'
  return type.startsWith('audio/')
}

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys().catch(() => [])
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key).catch(() => false)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('Range') || request.cache === 'no-store') return
  const url = new URL(request.url)
  // Report links carry their language in the query and the snapshot in the fragment.
  url.search = ''
  url.hash = ''
  if (request.mode === 'navigate' && [scope, urlFor('index.html'), urlFor('opettaja.html')].includes(url.href)) {
    event.respondWith(networkOrSaved(request, url.href === scope ? urlFor('index.html') : url.href))
    return
  }
  if (!resources.has(request.url)) {
    // Older saved pages may request assets from their original release.
    if (request.url.startsWith(urlFor('assets/'))) {
      event.respondWith(saved(request.url).then(hit => hit ?? fetch(request)))
    } else if (packaged.has(request.url)) {
      event.respondWith(networkOrSaved(request, request.url))
    }
    return
  }
  event.respondWith((async () => {
    const cache = await caches.open(cacheName).catch(() => undefined)
    if (request.cache !== 'reload') {
      const offlineHit = await saved(request.url)
      if (offlineHit) return offlineHit
    }
    if (cache && request.cache !== 'reload') {
      // These manifest entries are static bytes identified by their content hashes.
      const hit = await cache.match(request.url).catch(() => undefined)
      if (hit) return hit
    }
    const response = await networkOrSaved(request, request.url)
    if (cache && usable(response, request.url)) event.waitUntil(cache.put(request.url, response.clone()).catch(() => {}))
    return response
  })())
})
