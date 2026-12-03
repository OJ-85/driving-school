import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
// Reject invalid bundled scenarios before starting the dev server or producing a release.
import './src/content/road-scenarios.ts'

export default defineConfig({
  build: {
    rollupOptions: { input: { index: 'index.html', instructor: 'opettaja.html' } },
    assetsInlineLimit(filePath) {
      if (filePath.endsWith('.webp')) return false
      // A missed roadside instruction affects the drive. Ship its artwork with the game code.
      const id = filePath.replaceAll('\\','/').match(/\/art\/signs\/([^/]+)\.svg$/)?.[1]
      if (id) return /^(A17|B[1-6]|C32_[2-5]|D2|D5|E[126]|H23\.[12])$/.test(id)
    },
  },
  plugins: [{
    name: 'game-resource-cache',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter(file => file.startsWith('assets/') && /\.(js|css|mp3|svg|webp)$/.test(file)).sort()
      const version = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 16)
      const worker = readFileSync(new URL('./scripts/resource-worker.js', import.meta.url), 'utf8')
      this.emitFile({ type: 'asset', fileName: 'game-cache.js', source:
        'const build = ' + JSON.stringify({ version, files }) + '\n' + worker })
    },
  }],
})
