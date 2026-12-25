import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, normalizePath } from 'vite'
// Reject invalid bundled scenarios before starting the dev server or producing a release.
import './src/content/road-scenarios.ts'

// Browsers load Rapier's WebAssembly as a separate, streaming-compiled file instead of the
// base64 copy inside the compat package (about 0.4 MB smaller gzipped). Node tools and tests
// keep the compat package, which runs without a wasm loader. Both builds share the same
// deterministic Rust core, so collision results and replays are identical.
const browserRapier = !process.env.VITEST
const rapierModule = fileURLToPath(new URL('./scripts/rapier.js',import.meta.url))

// The Helsinki 3D map layers are optional offline parts, one per region (backlog B-83, B-100). An area
// marked `base` keeps its street network in the base package: its street map and drives need it.
const areaFolder = new URL('./data/osm/areas/',import.meta.url)
const optionalMaps = new Map(readdirSync(areaFolder).filter(file => file.endsWith('.json')).flatMap(file => {
  const area = JSON.parse(readFileSync(new URL(file,areaFolder),'utf8'))
  const layers = [!area.base && area,area.landscape,area.details,area.parts].filter(layer => layer && layer.version)
  return layers.map(layer => [layer.version + '.json','helsinki-' + area.region])
}))
function optionalPart(chunk) {
  const parts = new Set((chunk.moduleIds ?? []).map(id => id.includes('/data/osm/') ? optionalMaps.get(basename(id.split('?')[0])) : undefined))
  return parts.size === 1 ? [...parts][0] : undefined
}

export default defineConfig({
  resolve: browserRapier ? {
    alias: [
      { find: /^@dimforge\/rapier2d-deterministic-compat$/, replacement: rapierModule },
      // Route Rapier's raw.js to the same bindings as our explicit, retryable init().
      { find: /^\.\/rapier_wasm2d$/, replacement: '@dimforge/rapier2d-deterministic/rapier_wasm2d_bg.js' },
    ],
  } : undefined,
  optimizeDeps: { exclude: ['@dimforge/rapier2d-deterministic'] },
  server: {
    proxy: process.env.AJOVUORO_SYNC_PROXY ? {
      '/api/lesson-sync/': process.env.AJOVUORO_SYNC_PROXY,
      '/api/practice-statistics': process.env.AJOVUORO_SYNC_PROXY,
    } : undefined,
  },
  build: {
    modulePreload: {
      resolveDependencies(filename, deps, { hostType }) {
        // WebKit can reuse a failed modulepreload even after the learner reloads.
        // Let the game import fetch its JS graph and keep the stylesheet preload.
        return hostType === 'js' && /(^|\/)main-[\w-]+\.js$/.test(filename)
          ? deps.filter(dep => !dep.endsWith('.js'))
          : deps
      },
    },
    rollupOptions: {
      input: { index: 'index.html', instructor: 'opettaja.html' },
      // three.js changes far less often than the game: a separate chunk stays cached across game updates.
      output: { manualChunks: id => id.includes('/node_modules/three/') ? 'three' : undefined },
    },
    assetsInlineLimit(filePath) {
      if (filePath.endsWith('.webp')) return false
      // A missed roadside instruction affects the drive. Ship its artwork with the game code.
      const id = filePath.replaceAll('\\','/').match(/\/art\/signs\/([^/]+)\.svg$/)?.[1]
      if (id) return /^(A9|A11|C1|A17|A26|A29\.1|B[1-6]|C32(?:_[2-9])?|D2|D5|E[1267]|E2[4-9]|E30|E(?:9|10|14)\.1|G19|H19\.2|H23\.[12])$/.test(id)
    },
  },
  plugins: [{
    name: 'retry-rapier-import',
    apply: 'build',
    renderDynamicImport({ targetModuleId }) {
      if (targetModuleId !== normalizePath(rapierModule)) return
      // Browsers can remember a rejected import for the life of the tab.
      // A fragment gives each import a fresh module identity while keeping
      // the HTTP request and the installed offline pack's asset URL identical.
      return { left: 'import(', right: ' + "#" + performance.now())' }
    },
  }, {
    name: 'game-resource-cache',
    apply: 'build',
    writeBundle({ dir }, bundle) {
      const files = Object.keys(bundle).filter(file => file.startsWith('assets/') && /\.(js|css|mp3|svg|webp|wasm)$/.test(file)).sort()
      const offline = {}
      const parts = Object.fromEntries(files.map(file => [file,optionalPart(bundle[file])]).filter(([,part]) => part))
      const sizes = {}
      let bytes = 0
      function describe(path, content) {
        sizes[path] = Buffer.byteLength(content)
        bytes += sizes[path]
        offline[path] = 'sha256-' + createHash('sha256').update(content).digest('base64')
      }
      // Read final bytes after Vite has resolved preload references across chunks.
      for (const path of ['index.html', 'opettaja.html', 'manifest.webmanifest', 'ajovuoro.svg',
        'ajovuoro-192.png', 'ajovuoro-512.png', ...files]) {
        describe(path, readFileSync(join(dir, path)))
      }
      // Traffic-situation pictures (not signs) compress 2–3× better as lossy WebP with no visible change.
      const lossless = files.filter(path => path.startsWith('assets/kuva-') && path.endsWith('.webp')
        && readFileSync(join(dir, path)).subarray(12, 16).toString('latin1') === 'VP8L')
      if (lossless.length) this.error('Re-encode lossless WebP pictures as lossy (quality 85): ' + lossless.join(', '))
      const version = createHash('sha256').update(JSON.stringify(offline)).digest('hex').slice(0, 16)
      const marker = JSON.stringify(version)
      describe('offline-version.json', marker)
      writeFileSync(join(dir, 'offline-version.json'), marker)
      const worker = readFileSync(new URL('./scripts/resource-worker.js', import.meta.url), 'utf8')
      writeFileSync(join(dir, 'game-cache.js'), 'const build = ' + JSON.stringify({ version, files, offline, sizes, parts, bytes }) + '\n' + worker)
    },
  }],
})
