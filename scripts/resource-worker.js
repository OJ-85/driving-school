// The production build supplies the exact fingerprinted URLs for this release.
const scope = self.registration.scope
const prefix = 'ajovuoro-assets:' + scope + ':'
const cacheName = prefix + build.version
const resources = new Set(build.files.map(file => new URL(file, scope).href))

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
  if (request.method !== 'GET' || !resources.has(request.url) || request.headers.has('Range') || request.cache === 'no-store') return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName).catch(() => undefined)
    if (cache && request.cache !== 'reload') {
      // These manifest entries are static bytes identified by their content hashes.
      const hit = await cache.match(request.url).catch(() => undefined)
      if (hit) return hit
    }
    const response = await fetch(request)
    if (cache && usable(response, request.url)) event.waitUntil(cache.put(request.url, response.clone()).catch(() => {}))
    return response
  })())
})
