// @ts-check
// Runs a smoke subset of the tests/browser-*.js scripts against a production preview.
// Usage: npm run test:smoke [-- --browser=firefox tests/browser-flow.js ...]
// Set PLAYWRIGHT_CHROMIUM to use a Chrome or Chromium binary other than Playwright's own.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const smoke = [
  'tests/browser-flow.js',
  'tests/browser-playtest.js',
  'tests/browser-kallio-map.js',
  'tests/browser-kamppi-map.mjs',
  'tests/browser-editor-languages.mjs',
  'tests/browser-urban-languages.mjs',
  'tests/browser-junction-languages.mjs',
  'tests/browser-railway-roadworks-languages.mjs',
  'tests/browser-signposted-languages.mjs',
  'tests/browser-motorway.js',
  'tests/browser-rural-entry.js',
  'tests/browser-overtaking.js',
  'tests/browser-distractions.js',
  'tests/browser-kamppi-drive.mjs',
  'tests/browser-kamppi-signals.mjs',
  'tests/browser-signed-junctions.mjs',
  'tests/browser-junction-flow.js',
  'tests/browser-kamppi-queue.mjs',
  'tests/browser-kamppi-crossings.mjs',
  'tests/browser-kamppi-change.mjs',
  'tests/browser-kamppi-clearance.mjs',
  'tests/browser-kamppi-3d.mjs',
  'tests/browser-kamppi-perf.mjs',
  'tests/browser-kallio-drive.js',
  'tests/browser-kallio-planned.mjs',
  'tests/browser-kallio-restriction.mjs',
  'tests/browser-kallio-cyclist.mjs',
  'tests/browser-media-settings.js',
  'tests/browser-driving-help.mjs',
  'tests/browser-assessment.js',
  'tests/browser-data-controls.js',
  'tests/browser-theory-loading.js',
  'tests/browser-exam-review.mjs',
  'tests/browser-theory-issue.mjs',
  'tests/browser-exam-unanswered.mjs',
  'tests/browser-startup.mjs',
  'tests/browser-startup-languages.mjs',
  'tests/browser-physics-retry.mjs',
  'tests/browser-offline-languages.js',
  'tests/browser-manual-launch.js',
  'tests/browser-parking-brake.js',
  'tests/browser-teacher-path.mjs',
  'tests/browser-second-keys.mjs',
  'tests/browser-settings-accessibility.mjs',
  'tests/browser-menu-accessibility.mjs',
  'tests/browser-theory-focus.mjs',
  'tests/browser-exam-resume.mjs',
  'tests/browser-exam-exit.mjs',
  'tests/browser-crossings.js',
  'tests/browser-demister.js',
  'tests/browser-rural-tour-languages.mjs',
  'tests/browser-passing-mirrors.mjs',
  'tests/browser-parking-languages.mjs',
  'tests/browser-handling-languages.mjs',
  'tests/browser-steering-gates.mjs',
  'tests/browser-stopping-bay.mjs',
  'tests/browser-course-contact.mjs',
  'tests/browser-combined-practice.mjs',
  'tests/browser-reverse-bay.mjs',
  'tests/browser-reverse-reposition.mjs',
  'tests/browser-reverse-corner.mjs',
  'tests/browser-three-point.mjs',
  'tests/browser-inspection-mirrors.mjs',
  'tests/browser-vehicle-exit.js',
  'tests/browser-risk-course-languages.mjs',
  'tests/browser-practice-scenes.mjs',
  'tests/browser-pedestrian-guide.mjs',
  'tests/browser-junction-guide.mjs',
  'tests/browser-mobile-replay.mjs',
  'tests/browser-touch-example.mjs',
  // New scripts go last, so the shards keep the scripts they already ran.
  'tests/browser-lansisatama-3d.mjs',
  'tests/browser-roundabout-guide.mjs',
  'tests/browser-cycle-turn-guide.mjs',
  'tests/browser-left-turn-guide.mjs',
  'tests/browser-turn-contacts.js',
  'tests/browser-turn-markings.js',
  'tests/browser-scooter-picture-languages.js',
  'tests/browser-offline-helsinki.js',
  'tests/browser-hakaniemi-3d.mjs',
  'tests/browser-keha-3d.mjs',
  'tests/browser-departure-clearance.js',
  'tests/browser-lane-change.js',
  'tests/browser-lane-change.js?cityLanguage=sv',
  'tests/browser-lane-change.js?cityLanguage=en',
  'tests/browser-bus-stop.js',
  'tests/browser-bus-stop.js?cityLanguage=sv',
  'tests/browser-bus-stop.js?cityLanguage=en',
  'tests/browser-parking.js',
  'tests/browser-parking.js?cityLanguage=sv',
  'tests/browser-parking.js?cityLanguage=en',
  'tests/browser-narrow-street-guide.mjs',
  'tests/browser-narrow-clearance.js?seed=fixed',
  'tests/browser-shared-streets.js?street=home',
  'tests/browser-shared-streets.js?street=walk',
  'tests/browser-shared-streets.js?street=cycle',
  'tests/browser-railway.js',
  'tests/browser-roadworks.js',
  'tests/browser-rural-entry.js?ruralLanguage=sv',
  'tests/browser-rural-entry.js?ruralLanguage=en',
  'tests/browser-second-oncoming.mjs',
  'tests/browser-school-replay.js',
  'tests/browser-school-zone.js',
  'tests/browser-wildlife.js',
  'tests/browser-wildlife-languages.js',
  'tests/browser-hazard-timing.mjs',
  'tests/browser-hazard-practice.mjs',
  'tests/browser-theory-hazard-touch.mjs',
  'tests/browser-hazard-progress.mjs',
  'tests/browser-cycle-crossing-practice.js',
  'tests/browser-free-driving.js',
  'tests/browser-free-driving-signals.js',
  'tests/browser-free-driving-near-miss.js?walker=1',
  'tests/browser-free-driving-near-miss.js',
  'tests/browser-free-driving-near-miss.js?bike=1',
  'tests/browser-free-driving-signals.js?retry=1',
  'tests/browser-retry-instructor.js',
  'tests/browser-retry-extras.js',
  'tests/browser-exam-backup.mjs',
  'tests/browser-exam-reflection.mjs',
  'tests/browser-drive-backup.mjs',
  'tests/browser-scenario-conditions.mjs',
  'tests/browser-junction-practice.mjs',
  'tests/browser-free-itinerary.mjs',
  'tests/browser-free-reroute.mjs',
  'tests/browser-free-destination.mjs',
  'tests/browser-free-scenery.mjs',
  'tests/browser-silent-drive.mjs',
  'tests/browser-exam-preparation.mjs',
  'tests/browser-bend-speed.mjs',
  'tests/browser-issue-report.js',
  'tests/browser-issue-report.js?language=sv',
  'tests/browser-issue-report.js?language=en',
  'tests/browser-lesson-brief.mjs',
  'tests/browser-practice-settings.mjs',
  'tests/browser-progress-layout.mjs',
]
// CI distributes the default suite across runners. Explicit file lists always run in full.
const args = process.argv.slice(2)
const browserFlags = args.filter(arg => arg.startsWith('--browser='))
const engine = browserFlags[0]?.slice('--browser='.length) ?? 'chromium'
const requested = args.filter(arg => !arg.startsWith('--browser='))
if (browserFlags.length > 1 || requested.some(arg => arg.startsWith('-')) ||
  (engine !== 'chromium' && engine !== 'firefox' && engine !== 'webkit')) {
  throw Error('Choose one of --browser=chromium, --browser=firefox or --browser=webkit')
}
let files = requested.length ? requested : smoke
if (!requested.length && process.env.SMOKE_SHARD) {
  const [shard, count] = process.env.SMOKE_SHARD.split('/').map(Number)
  if (!/^\d+\/\d+$/.test(process.env.SMOKE_SHARD) || shard < 1 || shard > count || count > smoke.length) {
    throw Error('Expected SMOKE_SHARD in the form 1/3')
  }
  files = smoke.filter((_, i) => i % count === shard - 1)
  console.log(`Browser shard ${shard}/${count}`)
}
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const address = server.httpServer.address()
const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 4173}/`
// A Windows checkout can run the complete local verification with the
// installed Edge, even before downloading Playwright's Chromium.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM || undefined
const useEdge = !executablePath && process.platform === 'win32' && !existsSync(chromium.executablePath())
const launch = engine === 'chromium' ? chromium.launch({
  executablePath, channel: useEdge ? 'msedge' : undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
}) : engine === 'firefox' ? firefox.launch() : webkit.launch()
const browser = await launch.catch(error => {
  server.httpServer.close()
  throw error
})
console.log(`Testing ${engine === 'chromium' && useEdge ? 'Edge' : browser.browserType().name()} ${browser.version()} · ${files.length} script${files.length === 1 ? '' : 's'}`)
let failed = 0
try {
  for (const file of files) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
    const page = await context.newPage()
    /** @type {string[]} */
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const started = Date.now()
    try {
      // Node fixtures own their origin and navigation. Browser-only scripts use the normal preview.
      const fixture = file.endsWith('.mjs')
      // Browser-only scripts can select a locale through the preview URL.
      const [path, query] = file.split('?', 2)
      if (!fixture) await page.goto(query ? base + '?' + query : base)
      const run = fixture ? (await import(pathToFileURL(resolve(file)).href)).default
        : new Function('return (' + (await readFile(path, 'utf8')).trim().replace(/;$/, '') + ')')()
      /** @type {NodeJS.Timeout | undefined} */
      let timer
      const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timed out after 150 s')), 150_000) })
      const result = await Promise.race([run(page, base), limit]).finally(() => clearTimeout(timer))
      if (errors.length) throw new Error('page errors: ' + errors.join(' | '))
      console.log(`ok   ${file} (${((Date.now() - started) / 1000).toFixed(1)} s) ${JSON.stringify(result ?? null)}`)
    } catch (error) {
      failed++
      console.log(`FAIL ${file} (${((Date.now() - started) / 1000).toFixed(1)} s)\n     ${String(error instanceof Error ? error.message : error).split('\n').slice(0, 4).join('\n     ')}`)
    }
    await context.close()
  }
} finally {
  await browser.close()
  await new Promise(resolve => server.httpServer.close(resolve))
}
if (failed) {
  console.log(`${failed} of ${files.length} browser scripts failed.`)
  process.exitCode = 1
}
