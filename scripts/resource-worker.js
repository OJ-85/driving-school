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
const downloadPorts = new Set()

// Translated theory pictures are most of the package. Save only the languages the
// learner uses; Finnish pictures stay because every language falls back to them.
const languagesKey = 'offline-languages.json'
const pictureLanguage = path => path.match(/-(sv|en)-[\w-]{8}\.webp$/)?.[1]
const wantedPaths = languages => Object.keys(build.offline).filter(path => {
  const language = pictureLanguage(path)
  return !language || languages.includes(language)
})
const sizeOf = paths => paths.reduce((sum, path) => sum + (build.sizes?.[path] ?? 0), 0)

async function savedLanguages() {
  const marker = await saved(urlFor('offline-version.json'))
  if (!marker || await marker.json() !== build.version) return []
  const list = await saved(urlFor(languagesKey))
  // Packages saved before per-language downloads hold every picture.
  return list ? await list.json() : ['fi', 'sv', 'en']
}

async function packageStatus(language) {
  const marker = await saved(urlFor('offline-version.json'))
  const wanted = languages => ({ bytes: sizeOf(wantedPaths(languages)) })
  if (!marker) return { state: 'absent', ...wanted([language]) }
  const languages = await savedLanguages()
  if (!languages.length) return { state: 'older', ...wanted([language]) }
  if (languages.includes(language)) return { state: 'ready', ...wanted(languages) }
  const have = new Set(wantedPaths(languages))
  const missing = wantedPaths([...languages, language]).filter(path => !have.has(path))
  return { state: 'absent', bytes: sizeOf(missing) }
}

async function matchesRelease(cache, path) {
  const response = await cache.match(urlFor(path))
  if (!response || !response.ok) return false
  const hash = await crypto.subtle.digest('SHA-256', await response.arrayBuffer())
  return 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(hash))) === build.offline[path]
}

async function downloadPackage(language) {
  const languages = [...new Set([...await savedLanguages(), language])]
  const paths = new Set(wantedPaths(languages))
  const files = build.files.filter(path => paths.has(path))
  const keep = new Set([...paths].map(urlFor))
  const cache = await caches.open(offlineName)
  const request = path => new Request(urlFor(path), { cache: 'reload', integrity: build.offline[path] })
  // Each asset URL names immutable content. Stage those files without changing the
  // installed entry pages; a single large addAll can exhaust browser network slots.
  const staged = new Set((await cache.keys()).map(key => key.url))
  const batchSize = 24
  for (let first = 0; first < files.length; first += batchSize) {
    const batch = files.slice(first, first + batchSize)
    const reusable = await Promise.all(batch.map(path => staged.has(urlFor(path)) && matchesRelease(cache, path)))
    const missing = batch.filter((_, index) => !reusable[index])
    if (missing.length) await cache.addAll(missing.map(request))
    for (const port of downloadPorts) {
      port.postMessage({ completed: first + batch.length, total: keep.size })
    }
  }
  // Replace all stable URLs together, including the release marker. A failed
  // download leaves the previous entry pages and everything they reference usable.
  const shell = Object.keys(build.offline).filter(path => !resources.has(urlFor(path)))
  await cache.addAll(shell.map(request))
  await cache.put(urlFor(languagesKey), new Response(JSON.stringify(languages)))
  keep.add(urlFor(languagesKey))
  const keys = await cache.keys()
  await Promise.all(keys.filter(key => !keep.has(key.url)).map(key => cache.delete(key)))
}

self.addEventListener('message', event => {
  const [action, requested] = String(event.data).split(':')
  const language = ['fi', 'sv', 'en'].includes(requested) ? requested : 'fi'
  const [port, progress] = event.ports
  if (!port || !event.source?.url?.startsWith(scope) || (action !== 'offline-status' && action !== 'offline-save')) return
  event.waitUntil((async () => {
    try {
      if (action === 'offline-save') {
        if (progress) downloadPorts.add(progress)
        downloading ??= downloadPackage(language).finally(() => { downloading = undefined })
        await downloading
      }
      port.postMessage(await packageStatus(language))
    } catch { port.postMessage({ state: 'failed' }) }
    finally { downloadPorts.delete(progress) }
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
  if (url.endsWith('.wasm')) return type.split(';')[0] === 'application/wasm'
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
