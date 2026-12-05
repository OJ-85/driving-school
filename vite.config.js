import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
// Reject invalid bundled scenarios before starting the dev server or producing a release.
import './src/content/road-scenarios.ts'

export default defineConfig({
  server: {
    proxy: process.env.AJOVUORO_SYNC_PROXY ? {
      '/api/lesson-sync/': process.env.AJOVUORO_SYNC_PROXY,
      '/api/practice-statistics': process.env.AJOVUORO_SYNC_PROXY,
    } : undefined,
  },
  build: {
    rollupOptions: { input: { index: 'index.html', instructor: 'opettaja.html' } },
    assetsInlineLimit(filePath) {
      if (filePath.endsWith('.webp')) return false
      // A missed roadside instruction affects the drive. Ship its artwork with the game code.
      const id = filePath.replaceAll('\\','/').match(/\/art\/signs\/([^/]+)\.svg$/)?.[1]
      if (id) return /^(A9|A11|C1|A17|A26|A29\.1|B[1-6]|C32(?:_[2-9])?|D2|D5|E[1267]|E2[4-9]|E30|E(?:9|10|14)\.1|G19|H19\.2|H23\.[12])$/.test(id)
    },
  },
  plugins: [{
    name: 'game-resource-cache',
    apply: 'build',
    writeBundle({ dir }, bundle) {
      const files = Object.keys(bundle).filter(file => file.startsWith('assets/') && /\.(js|css|mp3|svg|webp)$/.test(file)).sort()
      const offline = {}
      let bytes = 0
      function describe(path, content) {
        bytes += Buffer.byteLength(content)
        offline[path] = 'sha256-' + createHash('sha256').update(content).digest('base64')
      }
      // Read final bytes after Vite has resolved preload references across chunks.
      for (const path of ['index.html', 'opettaja.html', 'manifest.webmanifest', 'ajovuoro.svg',
        'ajovuoro-192.png', 'ajovuoro-512.png', ...files]) {
        describe(path, readFileSync(join(dir, path)))
      }
      const version = createHash('sha256').update(JSON.stringify(offline)).digest('hex').slice(0, 16)
      const marker = JSON.stringify(version)
      describe('offline-version.json', marker)
      writeFileSync(join(dir, 'offline-version.json'), marker)
      const worker = readFileSync(new URL('./scripts/resource-worker.js', import.meta.url), 'utf8')
      writeFileSync(join(dir, 'game-cache.js'), 'const build = ' + JSON.stringify({ version, files, offline, bytes }) + '\n' + worker)
    },
  }],
})
