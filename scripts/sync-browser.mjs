// @ts-check
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'
import { writeExamFixture } from './full-exam-fixture.mjs'
import { createLessonSyncServer } from './lesson-sync.mjs'
import { smokeOptions } from './smoke-options.mjs'

const suite = [
  'tests/browser-sharing-controls.mjs',
  'tests/browser-live-instructor.js',
  'tests/browser-lesson-sync.js',
  'tests/browser-drive-sync.js',
  'tests/browser-exam-sync.js',
  'tests/browser-full-exam-sync.js',
  'tests/browser-practice-statistics.js',
]
const args = process.argv.slice(2)
const { requested, batch } = smokeOptions(args, { defaultBatch: '' })
if (batch || requested.some(file => !suite.includes(file))) throw Error('Choose a browser and optional scripts from the sync suite')
const files = requested.length ? requested : suite

// Neither the offline release nor a configured developer database belongs to this run.
const service = createLessonSyncServer(':memory:', { practiceStats: true })
const outDir = await mkdtemp(join(tmpdir(), 'ajovuoro-sync-preview-'))
try {
  service.listen(0, '127.0.0.1')
  await once(service, 'listening')
  const address = service.address()
  if (!address || typeof address === 'string') throw Error('Missing local sync port')
  process.env.AJOVUORO_SYNC_PROXY = 'http://127.0.0.1:' + address.port
  process.env.VITE_LESSON_SYNC = '1'
  process.env.VITE_PRACTICE_STATS = '1'
  await build({ build: { outDir, emptyOutDir: false }, logLevel: 'warn' })
  if (files.includes('tests/browser-full-exam-sync.js')) {
    await writeExamFixture(pathToFileURL(join(outDir, 'output/playwright/')), true)
  }
  const checks = requested.length ? args : [...args, ...suite]
  const child = spawn(process.execPath, ['scripts/browser-smoke.mjs', ...checks], {
    stdio: 'inherit', env: { ...process.env, AJOVUORO_SMOKE_DIST: outDir },
  })
  const [code] = await once(child, 'close')
  process.exitCode = code ?? 1
} finally {
  service.close()
  service.closeAllConnections()
  await rm(outDir, { recursive: true, force: true, maxRetries: 3 })
}
