// The production build supplies the exact fingerprinted URLs for this release.
const scope = self.registration.scope
const prefix = 'ajovuoro-assets:' + scope + ':'
const cacheName = prefix + build.version
const resources = new Set(build.files.map(file => new URL(file, scope).href))

const offlineName = 'ajovuoro-offline:' + scope
const urlFor = path => new URL(path, scope).href
const packaged = new Set(Object.keys(build.offline).map(urlFor))
const saved = url => caches.match(url, { cacheName: offlineName }).catch(() => undefined)
let lastDownload = Promise.resolve()
const queued = new Map()
const downloadPorts = new Map()

// Translated theory pictures are most of the package. Save only the languages the
// learner uses; Finnish pictures stay because every language falls back to them.
const languagesKey = 'offline-languages.json'
const releaseLanguagesKey = version => urlFor('offline-languages-' + encodeURIComponent(version) + '.json')
const pictureLanguage = path => path.match(/-(sv|en)-[\w-]{8}\.webp$/)?.[1]
// The Helsinki 3D map layers are optional parts, one per region, saved like a language under names
// such as 'helsinki-centre' (B-83, B-100). The build lists which files belong to each part.
// Earlier releases saved all maps of that time as 'helsinki'. Keep offering the regions they covered.
const partOf = path => pictureLanguage(path) ?? build.parts[path]
const optionalParts = new Set(Object.values(build.parts))
const expand = part => part === 'helsinki' ? ['helsinki-centre', 'helsinki-north-east'].filter(name => optionalParts.has(name)) : [part]
const wantedPaths = languages => Object.keys(build.offline).filter(path => {
  const part = partOf(path)
  return !part || languages.includes(part)
})
const sizeOf = paths => paths.reduce((sum, path) => sum + (build.sizes?.[path] ?? 0), 0)

async function installedPackage() {
  const marker = await saved(urlFor('offline-version.json'))
  if (!marker) return
  const version = await marker.json()
  const list = await saved(releaseLanguagesKey(version)) ?? await saved(urlFor(languagesKey))
  if (list) return {version, languages:[...new Set(['fi', ...(await list.json()).flatMap(expand)])]}
  // The oldest packages included all languages. A later installer could write
  // the current shell and then fail before writing its list. Check the actual files.
  const all = ['fi','sv','en']
  if (version !== build.version) return {version, languages:all}
  const cache = await caches.open(offlineName)
  const keys = new Set((await cache.keys()).map(key => key.url))
  const complete = all.filter(language => wantedPaths([language]).every(path => keys.has(urlFor(path))))
  if (complete.length) return {version, languages:complete}
}

async function packageStatus(language) {
  const requested = expand(language)
  const installed = await installedPackage()
  const wanted = languages => ({ bytes: sizeOf(wantedPaths(languages)) })
  if (!installed) return { state: 'absent', ...wanted(requested) }
  const {version, languages} = installed
  if (version !== build.version) return { state: 'older', ...wanted([...languages,...requested]) }
  if (requested.every(part => languages.includes(part))) return { state: 'ready', ...wanted(languages) }
  const have = new Set(wantedPaths(languages))
  const missing = wantedPaths([...languages, ...requested]).filter(path => !have.has(path))
  return { state: 'absent', bytes: sizeOf(missing) }
}

async function matchesRelease(cache, path) {
  const response = await cache.match(urlFor(path))
  if (!response || !response.ok) return false
  const hash = await crypto.subtle.digest('SHA-256', await response.arrayBuffer())
  return 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(hash))) === build.offline[path]
}

async function downloadPackage(language) {
  const installed = await installedPackage()
  const languages = [...new Set([...(installed?.languages ?? ['fi']), ...expand(language)])]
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
    for (const [port, requested] of downloadPorts) {
      // Keep queued tabs alive without showing another language's percentage.
      port.postMessage({ completed: requested === language ? first + batch.length : 0, total: keep.size })
    }
  }
  const list = releaseLanguagesKey(build.version)
  const saveList = () => cache.put(list, new Response(JSON.stringify(languages)))
  const newRelease = installed?.version !== build.version
  // The shell and its marker change atomically. Stage a new release's list first.
  // When extending the installed release, publish its extra languages after the shell succeeds.
  if (newRelease) await saveList()
  const shell = Object.keys(build.offline).filter(path => !resources.has(urlFor(path)))
  await cache.addAll(shell.map(request))
  if (!newRelease) await saveList()
  keep.add(list)
  const keys = await cache.keys()
  await Promise.all(keys.filter(key => !keep.has(key.url)).map(key => cache.delete(key)))
  for (const client of await self.clients.matchAll({type:'window'})) client.postMessage('offline-package-updated')
}

function saveLanguage(language) {
  if (!queued.has(language)) {
    const job = lastDownload.then(() => downloadPackage(language)).finally(() => queued.delete(language))
    queued.set(language, job)
    lastDownload = job.catch(() => {})
  }
  return queued.get(language)
}

self.addEventListener('message', event => {
  const [action, requested] = String(event.data).split(':')
  const language = ['sv', 'en'].includes(requested) || String(requested).startsWith('helsinki') ? requested : 'fi'
  const [port, progress] = event.ports
  if (!port || !event.source?.url?.startsWith(scope) || (action !== 'offline-status' && action !== 'offline-save')) return
  event.waitUntil((async () => {
    // A region without imported areas has nothing to save.
    if (language.startsWith('helsinki-') && !optionalParts.has(language)) { port.postMessage({ state: 'unavailable' }); return }
    try {
      if (action === 'offline-save') {
        if (progress) downloadPorts.set(progress,language)
        await saveLanguage(language)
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
  // Retried module imports can have distinct fragments but share one file.
  // Keep the query intact when matching a resource against the build.
  url.hash = ''
  const asset = url.href
  // Report links carry their language in the query and the snapshot in the fragment.
  url.search = ''
  if (request.mode === 'navigate' && [scope, urlFor('index.html'), urlFor('opettaja.html')].includes(url.href)) {
    event.respondWith(networkOrSaved(request, url.href === scope ? urlFor('index.html') : url.href))
    return
  }
  if (!resources.has(asset)) {
    // Older saved pages may request assets from their original release.
    if (asset.startsWith(urlFor('assets/'))) {
      event.respondWith(saved(asset).then(hit => hit ?? fetch(request)))
    } else if (packaged.has(asset)) {
      event.respondWith(networkOrSaved(request, asset))
    }
    return
  }
  event.respondWith((async () => {
    const cache = await caches.open(cacheName).catch(() => undefined)
    if (request.cache !== 'reload') {
      const offlineHit = await saved(asset)
      if (offlineHit) return offlineHit
    }
    if (cache && request.cache !== 'reload') {
      // These manifest entries are static bytes identified by their content hashes.
      const hit = await cache.match(asset).catch(() => undefined)
      if (hit) return hit
    }
    const response = await networkOrSaved(request, asset)
    if (cache && usable(response, asset)) event.waitUntil(cache.put(asset, response.clone()).catch(() => {}))
    return response
  })())
})
