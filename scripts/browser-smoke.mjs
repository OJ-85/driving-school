// @ts-check
// Runs a smoke subset of the tests/browser-*.js scripts against a production preview.
// Usage: npm run test:smoke [-- --browser=firefox tests/browser-flow.js ...]
// npm run test:smoke:helsinki runs the 3D view of every Helsinki area instead, also in shards.
// Set PLAYWRIGHT_CHROMIUM to use a Chrome or Chromium binary other than Playwright's own.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { smokeBatch, smokeOptions } from './smoke-options.mjs'
import { smokeProgress } from './smoke-progress.mjs'
import { readAreas } from './import-helsinki.mjs'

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
  'tests/browser-motorway-coaching.mjs',
  'tests/browser-rural-entry.js',
  'tests/browser-rural-coaching.mjs',
  'tests/browser-overtaking.js',
  'tests/browser-peltotie-coaching.mjs',
  'tests/browser-passing-coach.mjs',
  'tests/browser-rest-area-coaching.mjs',
  'tests/browser-distractions.js',
  'tests/browser-attention-controls.mjs',
  'tests/browser-kamppi-drive.mjs',
  'tests/browser-kamppi-signals.mjs',
  'tests/browser-signed-junctions.mjs',
  'tests/browser-junction-flow.js',
  'tests/browser-kamppi-queue.mjs',
  'tests/browser-kamppi-crossings.mjs',
  'tests/browser-kamppi-change.mjs',
  'tests/browser-kamppi-clearance.mjs',
  'tests/browser-kamppi-3d.mjs',
  'tests/browser-map-lifetime.mjs',
  'tests/browser-kamppi-perf.mjs',
  'tests/browser-kallio-drive.js',
  'tests/browser-kallio-planned.mjs',
  'tests/browser-kallio-restriction.mjs',
  'tests/browser-kallio-cyclist.mjs',
  'tests/browser-media-settings.js',
  'tests/browser-graphics-retry.mjs',
  'tests/browser-device-settings.mjs',
  'tests/browser-device-check.mjs',
  'tests/browser-device-exam.mjs',
  'tests/browser-device-feedback.mjs',
  'tests/browser-driving-help.mjs',
  'tests/browser-fog-lights.js',
  'tests/browser-fog-lights.js?checkLanguage=sv',
  'tests/browser-fog-lights.js?checkLanguage=en',
  'tests/browser-assessment.js',
  'tests/browser-data-controls.js',
  'tests/browser-review-restore.mjs',
  'tests/browser-theory-loading.js',
  'tests/browser-theory.js',
  'tests/browser-theory-due.mjs',
  'tests/browser-theory-round.mjs',
  'tests/browser-theory-pictures.js',
  'tests/browser-theory-picture-comparisons.js',
  'tests/browser-theory-drive.mjs',
  'tests/browser-inspection-pictures.js',
  'tests/browser-sign-lookup.js',
  'tests/browser-sign-practice.js',
  'tests/browser-sign-focus.mjs',
  'tests/browser-sign-pictures.mjs',
  'tests/browser-exam-review.mjs',
  'tests/browser-exam-overview.mjs',
  'tests/browser-exam-retry.mjs',
  'tests/browser-theory-exam.js',
  'tests/browser-theory-issue.mjs',
  'tests/browser-exam-unanswered.mjs',
  'tests/browser-exam-marks.mjs',
  'tests/browser-startup.mjs',
  'tests/browser-startup-languages.mjs',
  'tests/browser-physics-retry.mjs',
  'tests/browser-offline-languages.js',
  'tests/browser-manual-launch.js',
  'tests/browser-launch-coaching.mjs',
  'tests/browser-parking-brake.js',
  'tests/browser-teacher-path.mjs',
  'tests/browser-teacher-plans.mjs',
  'tests/browser-share-progress.js',
  'tests/browser-share-progress.js?language=sv',
  'tests/browser-share-progress.js?language=en',
  'tests/browser-second-keys.mjs',
  'tests/browser-settings-accessibility.mjs',
  'tests/browser-menu-accessibility.mjs',
  'tests/browser-theory-focus.mjs',
  'tests/browser-webgl-resize.mjs',
  'tests/browser-mirror-presentation.mjs',
  'tests/browser-theory-time-warning.js',
  'tests/browser-theory-countdown.mjs',
  'tests/browser-exam-resume.mjs',
  'tests/browser-full-exam-resume.mjs',
    'tests/browser-dense-exam.mjs',
  'tests/browser-rural-handoff.mjs',
  'tests/browser-exam-exit.mjs',
  'tests/browser-crossings.js',
  'tests/browser-crossing-coaching.mjs',
  'tests/browser-demister.js',
  'tests/browser-rural-tour-languages.mjs',
  'tests/browser-scenery-batches.mjs',
  'tests/browser-passing-mirrors.mjs',
  'tests/browser-parking-languages.mjs',
  'tests/browser-handling-languages.mjs',
  'tests/browser-steering-gates.mjs',
  'tests/browser-stopping-bay.mjs',
  'tests/browser-straight-coaching.mjs',
  'tests/browser-steering-coaching.mjs',
  'tests/browser-cabin-coaching.mjs',
  'tests/browser-practice.js',
  'tests/browser-handling-lessons.js',
  'tests/browser-course-contact.mjs',
  'tests/browser-combined-practice.mjs',
  'tests/browser-reverse-bay.mjs',
  'tests/browser-reverse-reposition.mjs',
  'tests/browser-reverse-corner.mjs',
  'tests/browser-reverse-corner-coaching.mjs',
  'tests/browser-three-point.mjs',
  'tests/browser-three-point-coaching.mjs',
  'tests/browser-inspection-mirrors.mjs',
  'tests/browser-vehicle-exit.js',
  'tests/browser-exit-coaching.mjs',
  'tests/browser-risk-course-languages.mjs',
  'tests/browser-bend-edges.mjs',
  'tests/browser-avoidance-gates.mjs',
  'tests/browser-risk-track-coaching.mjs',
  'tests/browser-braking-course.js',
  'tests/browser-braking-coaching.mjs',
  'tests/browser-daily-challenge.js',
  'tests/browser-daily-challenge.js?language=sv',
  'tests/browser-daily-challenge.js?language=en',
  'tests/browser-low-sun.js',
  'tests/browser-gaze-captions.mjs',
  'tests/browser-practice-scenes.mjs',
  'tests/browser-pedestrian-guide.mjs',
  'tests/browser-junction-guide.mjs',
  'tests/browser-junction-comparison.mjs',
  'tests/browser-junction-queue.mjs',
  'tests/browser-traffic-lights.js',
  'tests/browser-mobile-replay.mjs',
  'tests/browser-touch-example.mjs',
  // New scripts go last, so the shards keep the scripts they already ran.
  'tests/browser-roundabout-guide.mjs',
  'tests/browser-cycle-turn-guide.mjs',
  'tests/browser-left-turn-guide.mjs',
  'tests/browser-turn-contacts.js',
  'tests/browser-turn-markings.js',
  'tests/browser-scooter-picture-languages.js',
  'tests/browser-offline-helsinki.js',
  'tests/browser-departure-clearance.js',
  'tests/browser-departure-coaching.mjs',
  'tests/browser-lane-coaching.mjs',
  'tests/browser-lane-change.js',
  'tests/browser-lane-change.js?cityLanguage=sv',
  'tests/browser-lane-change.js?cityLanguage=en',
  'tests/browser-bus-stop.js',
  'tests/browser-bus-stop.js?cityLanguage=sv',
  'tests/browser-bus-stop.js?cityLanguage=en',
  'tests/browser-bus-coaching.mjs',
  'tests/browser-parking.js',
  'tests/browser-parking.js?cityLanguage=sv',
  'tests/browser-parking.js?cityLanguage=en',
  'tests/browser-parking-coaching.mjs',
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
  'tests/browser-school-coaching.mjs',
  'tests/browser-school-zone.js',
  'tests/browser-night-coaching.mjs',
  'tests/browser-replay-controls.mjs',
  'tests/browser-wildlife.js',
  'tests/browser-wildlife-languages.js',
  'tests/browser-hazard-timing.mjs',
  'tests/browser-hazard-gamepad.mjs',
  'tests/browser-hazard-drive.mjs',
  'tests/browser-hazard-issue.mjs',
  'tests/browser-hazard-keys.mjs',
  'tests/browser-hazard-accessibility.mjs',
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
  'tests/browser-retry-context.mjs',
  'tests/browser-retry-grades.mjs',
  'tests/browser-recurring.mjs',
  'tests/browser-retry-extras.js',
  'tests/browser-exam-backup.mjs',
  'tests/browser-exam-reflection.mjs',
  'tests/browser-exam-improvements.mjs',
  'tests/browser-exam-gaps.mjs',
  'tests/browser-exam-result-languages.js',
  'tests/browser-drive-backup.mjs',
  'tests/browser-drive-restore.mjs',
  'tests/browser-partial-history.mjs',
  'tests/browser-scenario-conditions.mjs',
  'tests/browser-scenario-filters.js',
  'tests/browser-junction-practice.mjs',
  'tests/browser-winter-junction.js',
  'tests/browser-snowbank-coaching.mjs',
  'tests/browser-free-itinerary.mjs',
  'tests/browser-free-reroute.mjs',
  'tests/browser-free-destination.mjs',
  'tests/browser-free-scenery.mjs',
  'tests/browser-silent-drive.mjs',
  'tests/browser-exam-preparation.mjs',
  'tests/browser-lesson-repeat.mjs',
  'tests/browser-bend-speed.mjs',
  'tests/browser-issue-report.js',
  'tests/browser-issue-finding.mjs',
  'tests/browser-issue-report.js?language=sv',
  'tests/browser-issue-report.js?language=en',
  'tests/browser-lesson-brief.mjs',
  'tests/browser-practice-settings.mjs',
  'tests/browser-progress-layout.mjs',
  'tests/browser-progress-accessibility.mjs',
  'tests/browser-progress-return.mjs',
  'tests/browser-risk-lessons.js',
  'tests/browser-replay-time.mjs',
  'tests/browser-gamepad-replay.mjs',
  'tests/browser-gamepad-checklists.mjs',
  'tests/browser-gamepad-exam.mjs',
  'tests/browser-gamepad-picker.mjs',
  'tests/browser-gamepad-pause.mjs',
  'tests/browser-gamepad-disc.mjs',
  'tests/browser-wheel-buttons.mjs',
  'tests/browser-wheel-guide.mjs',
  'tests/browser-gamepad-guide.mjs',
  'tests/browser-practice-findings.mjs',
  'tests/browser-horn.js',
  'tests/browser-mirrors.js',
  'tests/browser-mouse-look.js',
  'tests/browser-mouse-look.js?layout=compact',
  'tests/browser-departure.js',
  ...[
    'tests/browser-key-settings.js',
    'tests/browser-gear-changes.js',
    'tests/browser-gamepad.js',
    'tests/browser-wheel-calibration.js',
  ].flatMap(file => [file, file+'?language=sv', file+'?language=en']),
  'tests/browser-instructor.js',
  'tests/browser-instructor-voice.js',
  'tests/browser-roundabout-navigation.js',
  'tests/browser-free-driving-voice.js',
  'tests/browser-crossing-comparison.mjs',
  'tests/browser-city-drive.mjs',
]
// The default suite can run in batches. Explicit file lists always run in full.
const args = process.argv.slice(2)
const suite = args.includes('--helsinki') ? readAreas().filter(area => !area.base).map(area => 'tests/browser-helsinki-3d.mjs?area=' + area.id) : smoke
const {engine,requested,batch,resume,label,launch:options} = smokeOptions(args.filter(arg => arg !== '--helsinki'), {
  fallbackToEdge: process.platform === 'win32' && !existsSync(chromium.executablePath()),
})
const files = requested.length ? requested : smokeBatch(suite,batch)
if (batch) console.log('Browser shard',batch)
const outDir = process.env.AJOVUORO_SMOKE_DIST || 'dist'
const server = await preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error',
})
const address = server.httpServer.address()
const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 4173}/`
const launch = engine === 'firefox' ? firefox.launch() : engine === 'webkit' ? webkit.launch() : chromium.launch(options)
const browser = await launch.catch(error => {
  server.httpServer.close()
  throw error
})
console.log(`Testing ${label} ${browser.version()} · ${files.length} script${files.length === 1 ? '' : 's'}`)
/** @type {string[]} */
const failed = []
const suiteStart = Date.now()
let resumed = 0
try {
  let renderer
  if (engine === 'edge' || engine === 'chrome') {
    const probe = await browser.newPage()
    renderer = await probe.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2')
      if (!gl) return 'WebGL 2 unavailable'
      const debug = gl.getExtension('WEBGL_debug_renderer_info')
      return String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    })
    console.log('Renderer:',renderer)
    await probe.close()
  }
  const progress = resume ? smokeProgress(files,{
    engine, label, options, renderer, browser:browser.version(), node:process.version, batch,
    flags:Object.keys(process.env).filter(key=>key.endsWith('SHOTS') || key==='CLEAN_CROSSINGS')
      .sort().map(key=>[key,process.env[key]]),
  },[outDir,'src','scripts','tests','package.json','package-lock.json','vite.config.js',
    ...requested.map(file=>file.split('?')[0])], 'output/smoke-progress') : undefined
  resumed = progress?.resumed ?? 0
  if (progress) console.log('Reusing',resumed,'previous passes for this build and browser.')
  for (const [index,file] of files.entries()) {
    if (progress?.has(index)) continue
    console.log('Running',file,`(${index + 1}/${files.length})`)
    const viewport = { width: 1280, height: 900 }
    // Chromium rejects PWA installation in incognito contexts. Use a fresh
    // temporary profile for the installability probe, including locale runs.
    const installTest = file.split('?')[0] === 'tests/browser-offline.js'
    const context = installTest && options
      ? await chromium.launchPersistentContext('', { ...options, viewport })
      : await browser.newContext({ viewport })
    const page = await context.newPage()
    /** @type {string[]} */
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const started = Date.now()
    let passed = false
    try {
      // Node fixtures own their origin and navigation. Browser-only scripts use the normal preview.
      // Browser-only scripts can select a locale through the preview URL.
      const [path, query] = file.split('?', 2)
      const fixture = path.endsWith('.mjs')
      if (!fixture) await page.goto(query ? base + '?' + query : base)
      const run = fixture ? (await import(pathToFileURL(resolve(path)).href)).default
        : new Function('return (' + (await readFile(path, 'utf8')).trim().replace(/;$/, '') + ')')()
      /** @type {NodeJS.Timeout | undefined} */
      let timer
      const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timed out after 150 s')), 150_000) })
      const result = await Promise.race([run(page, base, new URLSearchParams(query)), limit]).finally(() => clearTimeout(timer))
      if (errors.length) throw new Error('page errors: ' + errors.join(' | '))
      console.log(`ok   ${file} (${((Date.now() - started) / 1000).toFixed(1)} s) ${JSON.stringify(result ?? null)}`)
      passed = true
    } catch (error) {
      failed.push(file)
      console.log(`FAIL ${file} (${((Date.now() - started) / 1000).toFixed(1)} s)\n     ${String(error instanceof Error ? error.message : error).split('\n').slice(0, 4).join('\n     ')}`)
    }
    await context.close()
    if (passed) progress?.record(index)
  }
  progress?.finish()
} finally {
  await browser.close()
  await new Promise(resolve => server.httpServer.close(resolve))
}
const seconds = ((Date.now() - suiteStart) / 1000).toFixed(1)
console.log(`${files.length - failed.length - resumed} of ${files.length - resumed} browser scripts passed in ${seconds} s.`)
if (resumed) console.log(`Including previous passes, ${files.length - failed.length} of ${files.length} passed.`)
if (failed.length) {
  console.log(`${failed.length} of ${files.length} browser scripts failed.`)
  for (const file of failed) console.log('  ' + file)
  process.exitCode = 1
}
